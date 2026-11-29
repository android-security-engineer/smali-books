import { parseMethod, splitOperands, parseRegisterList, regNumber } from './parser';
import type { ParsedMethod } from './parser';
import type { ExecutionStep, RegisterChange, RegisterState, RunResult, Value } from './types';
import { Int, Long, Float, Double, Str, Ref } from './types';
import { formatValue, parseLiteral, prettyType, defaultValueFor } from './values';

export interface HeapObject {
  id: string;
  type: string;
  length?: number;
  elements?: Value[];
  fields?: Record<string, Value>;
}

export interface RunOptions {
  source: string;
  /** 调用时的实参取值（按 Java 参数顺序，this 自动填充） */
  args?: Value[];
  maxSteps?: number;
}

interface ExecContext {
  method: ParsedMethod;
  registers: Map<number, Value>;
  written: Set<number>;
  heap: Map<string, HeapObject>;
  nextObjectId: number;
  lastResult: Value | undefined;
  lastInvoke: string;
  steps: ExecutionStep[];
  output: string[];
  warnings: string[];
  pc: number;
  maxSteps: number;
}

interface OpResult {
  nextPc: number;
  changes: RegisterChange[];
  explanation: string;
  details?: string;
  effects: string[];
  jump?: { fromLine: number; toLine: number; taken: boolean; reason: string };
  stop?: boolean;
  returnValue?: Value;
}

/** 寄存器名 -> v 编号 */
function vIndex(method: ParsedMethod, name: string): number {
  const n = regNumber(name);
  if (name.trim().startsWith('p')) return method.locals + n;
  return n;
}

function snapshot(ctx: ExecContext): RegisterState {
  const out: RegisterState = {};
  for (let i = 0; i < ctx.method.totalRegisters; i++) {
    const val = ctx.registers.get(i);
    out['v' + i] = val ? formatValue(val) : '';
  }
  return out;
}

function displayValue(v: Value | undefined, ctx: ExecContext): string {
  if (!v) return '';
  if (v.kind === 'ref') {
    const obj = ctx.heap.get(String(v.v));
    if (obj?.elements) {
      return `${prettyType(obj.type)}@${v.v}{${obj.elements.map(formatValue).join(', ')}}`;
    }
  }
  return formatValue(v);
}

/** 取数值（用于算术），遇到引用返回 0 */
function num(v: Value | undefined): number {
  if (!v) return 0;
  return typeof v.v === 'number' ? v.v : 0;
}

function makeResult(kind: Value['kind'], n: number): Value {
  if (kind === 'long' || kind === 'float' || kind === 'double') return { kind, v: n };
  return { kind, v: (n & 0xffffffff) | 0 };
}

function valuesEqual(a: Value | undefined, b: Value | undefined): boolean {
  if (!a || !b) return false;
  if (a.kind === 'ref' || b.kind === 'ref' || a.kind === 'null' || b.kind === 'null') {
    if (a.kind === 'null' && b.kind === 'null') return true;
    return a.kind === b.kind && a.v === b.v;
  }
  return num(a) === num(b);
}

function cmp(a: Value | undefined, b: Value | undefined): number {
  const x = num(a);
  const y = num(b);
  if (Number.isNaN(x) || Number.isNaN(y)) return -1;
  return x < y ? -1 : x > y ? 1 : 0;
}

/** 新增一个对象到堆上，返回引用 */
function alloc(ctx: ExecContext, type: string, extra: Partial<HeapObject> = {}): Value {
  const id = String(ctx.nextObjectId++);
  ctx.heap.set(id, { id, type, ...extra });
  return Ref(id);
}

/** 精简 invoke 目标，方便显示 */
function prettyMethodRef(ref: string): string {
  const m = ref.match(/L([^;]+);->([^(]+)(\(.*)/);
  if (!m) return ref;
  const cls = m[1].replace(/\//g, '.').split('.').pop() ?? m[1];
  const params = m[3].slice(1, m[3].indexOf(')'));
  const retIdx = m[3].indexOf(')') + 1;
  const ret = m[3].slice(retIdx);
  return `${cls}.${m[2]}(${prettyType(params)})${prettyType(ret)}`;
}

/** 计算指令的操作数（jt/E 之类的 16 位偏移不需要处理，因为 Smali 里就写标签） */
function execInstruction(ctx: ExecContext, lineIdx: number): OpResult {
  const info = ctx.method.lines[lineIdx];
  const op = (info.opcode ?? '').toLowerCase();
  const ops = splitOperands(info.operands ?? '');
  const effects: string[] = [];
  const changes: RegisterChange[] = [];
  const nextSeq = () => nextExecutable(ctx, lineIdx);

  const read = (name: string) => ctx.registers.get(vIndex(ctx.method, name));
  const write = (name: string, value: Value) => {
    const idx = vIndex(ctx.method, name);
    if (idx >= ctx.method.totalRegisters) {
      ctx.warnings.push(
        ctx.method.totalRegisters === 0
          ? `第 ${lineIdx + 1} 行：寄存器 ${name} 越界（方法声明了 0 个寄存器，请检查 .locals / .registers）`
          : `第 ${lineIdx + 1} 行：寄存器 ${name} 越界（方法只有 ${ctx.method.totalRegisters} 个寄存器：v0~v${ctx.method.totalRegisters - 1}），请检查 .locals 或参数个数`,
      );
    }
    const before = ctx.registers.get(idx);
    ctx.registers.set(idx, value);
    ctx.written.add(idx);
    changes.push({
      name,
      before: before ? displayValue(before, ctx) : '',
      after: displayValue(value, ctx),
    });
    return value;
  };

  let baseOp = op.replace(/\/.*$/, '');
  const variant = op.includes('/') ? op.slice(op.indexOf('/') + 1) : '';

  // ---------- 常量 ----------
  if (baseOp === 'const' || baseOp === 'const-wide' || baseOp === 'const-string' || baseOp === 'const-class') {
    const dest = ops[0];
    const literal = ops.slice(1).join(', ');
    if (baseOp === 'const-string') {
      const s = literal.trim().replace(/^"(.*)"$/, '$1').replace(/\\n/g, '\n');
      write(dest, Str(s));
      return { nextPc: nextSeq(), changes, effects, explanation: `加载字符串常量 "${s}" 到 ${dest}`, details: `const-string {{v}}, string@BBBB：把字符串池里的内容放进寄存器。字符串在 Dalvik 里也是对象引用。` };
    }
    if (baseOp === 'const-class') {
      write(dest, Ref('class:' + literal.trim()));
      return { nextPc: nextSeq(), changes, effects, explanation: `加载类型引用 ${literal} 到 ${dest}` };
    }
    let value: Value;
    if (variant === 'high16') {
      const lit = parseLiteral(literal);
      const n = num(lit) << 16;
      value = baseOp === 'const-wide' ? Long(n) : Int(n);
    } else {
      value = parseLiteral(literal);
      if (baseOp === 'const-wide') value = Long(num(value));
      else value = Int(num(value));
    }
    write(dest, value);
    const note =
      variant === '4' ? '4 位常量，只能表示 -8 ~ 7' :
      variant === '16' ? '16 位常量，能表示 -32768 ~ 32767' :
      variant === 'high16' ? '把 16 位常量放在高 16 位，低 16 位补 0' :
      '完整 32 位常量';
    return {
      nextPc: nextSeq(),
      changes,
      effects,
      explanation: `把常量 ${formatValue(value)} 装入 ${dest}`,
      details: `const 系列指令的立即数编码越短、指令越省空间。${note}。`,
    };
  }

  // ---------- 移动 ----------
  if (baseOp === 'move' || baseOp === 'move-result' || baseOp === 'move-exception') {
    if (baseOp === 'move-result') {
      if (ctx.lastResult === undefined) {
        ctx.warnings.push(`第 ${lineIdx + 1} 行：move-result 前面没有 invoke，取到的值是默认 0`);
      }
      const val = ctx.lastResult ?? Int(0);
      write(ops[0], val);
      return {
        nextPc: nextSeq(),
        changes,
        effects,
        explanation: `把上一步 ${ctx.lastInvoke ? prettyMethodRef(ctx.lastInvoke) : '调用'} 的返回值 ${displayValue(val, ctx)} 取到 ${ops[0]}`,
        details: 'invoke 的返回值不会自动落到寄存器，必须紧跟一条 move-result* 取回来。返回值是对象时要用 move-result-object。',
      };
    }
    if (baseOp === 'move-exception') {
      write(ops[0], Ref('exception'));
      return { nextPc: nextSeq(), changes, effects, explanation: `把当前捕获的异常引用存入 ${ops[0]}` };
    }
    const src = read(ops[1]);
    write(ops[0], src ?? Int(0));
    return {
      nextPc: nextSeq(),
      changes,
      effects,
      explanation: `把 ${ops[1]} 的值 ${src ? displayValue(src, ctx) : '(空)'} 复制到 ${ops[0]}`,
      details: `move 系列只是"复制"，源寄存器的值不会改变。宽类型用 move-wide，对象用 move-object。`,
    };
  }

  // ---------- 算术 ----------
  const arithBase = baseOp.replace(/-(int|long|float|double)$/, '');
  const arithType = baseOp.match(/-(int|long|float|double)$/)?.[1] ?? 'int';
  if (['add', 'sub', 'rsub', 'mul', 'div', 'rem', 'and', 'or', 'xor', 'shl', 'shr', 'ushr'].includes(arithBase)) {
    baseOp = arithBase;
    const dest = ops[0];
    let a: Value | undefined;
    let b: Value | undefined;
    let bIsLiteral = false;
    if (variant === '2addr') {
      a = read(ops[0]);
      b = read(ops[1]);
    } else if (variant === 'lit8' || variant === 'lit16') {
      a = read(ops[1]);
      b = parseLiteral(ops[2]);
      bIsLiteral = true;
    } else {
      a = read(ops[1]);
      b = read(ops[2]);
    }
    const x = num(a);
    const y = num(b);
    let result: number;
    let sym = '';
    switch (baseOp) {
      case 'add': result = x + y; sym = '+'; break;
      case 'sub': result = x - y; sym = '−'; break;
      case 'rsub': result = y - x; sym = '−'; break;
      case 'mul': result = x * y; sym = '×'; break;
      case 'div': result = y === 0 ? 0 : Math.trunc(x / y); sym = '/'; break;
      case 'rem': result = y === 0 ? 0 : x % y; sym = '%'; break;
      case 'and': result = x & y; sym = '&'; break;
      case 'or': result = x | y; sym = '|'; break;
      case 'xor': result = x ^ y; sym = '^'; break;
      case 'shl': result = x << y; sym = '<<'; break;
      case 'shr': result = x >> y; sym = '>>'; break;
      case 'ushr': result = x >>> y; sym = '>>>'; break;
      default: result = 0;
    }
    const value = makeResult(arithType as Value['kind'], result);
    // 注意 2addr 形式是 vA = vA op vB（源 1 就是目的寄存器）
    write(dest, value);
    const aText = bIsLiteral ? `${x}` : `${ops[1]}=${x}`;
    return {
      nextPc: nextSeq(),
      changes,
      effects,
      explanation: `${aText} ${sym} ${y} = ${displayValue(value, ctx)}，结果写入 ${ops[0]}`,
      details: `三地址形式 add-int vA, vB, vC = vA ← vB + vC。${variant === '2addr' ? '2addr 形式省略了源寄存器 1，直接读目的寄存器原值。' : ''}${bIsLiteral ? ' lit8/lit16 把第二个操作数换成 8/16 位立即数。' : ''}`,
    };
  }

  if (baseOp.replace(/-(int|long|float|double)$/, '') === 'neg') {
    const kind = (baseOp.match(/-(int|long|float|double)$/)?.[1] ?? 'int') as Value['kind'];
    const value = makeResult(kind, -num(read(ops[1])));
    write(ops[0], value);
    return { nextPc: nextSeq(), changes, effects, explanation: `取负：${ops[1]} → ${displayValue(value, ctx)}` };
  }

  // ---------- 类型转换 ----------
  if (op.includes('-to-')) {
    const from = op.slice(0, op.indexOf('-to-'));
    const to = op.slice(op.indexOf('-to-') + 4);
    const src = read(ops[1]);
    const n = num(src);
    let value: Value;
    if (to.startsWith('long')) value = Long(n);
    else if (to.startsWith('float')) value = Float(n);
    else if (to.startsWith('double')) value = Double(n);
    else if (to === 'byte') value = makeResult('int', (n << 24) >> 24);
    else if (to === 'char') value = makeResult('int', n & 0xffff);
    else if (to === 'short') value = makeResult('int', (n << 16) >> 16);
    else value = makeResult('int', n);
    write(ops[0], value);
    return {
      nextPc: nextSeq(),
      changes,
      effects,
      explanation: `${ops[1]} (${from}) → ${to}，结果 ${displayValue(value, ctx)} 存入 ${ops[0]}`,
      details: `Smali 的类型转换用 int-to-long / int-to-float / long-to-int 这类指令，目标类型写在指令名后半段。`,
    };
  }

  // ---------- 比较 ----------
  if (op.startsWith('cmp')) {
    const a = read(ops[1]);
    const b = read(ops[2]);
    let r: number;
    if (op === 'cmp-long') r = cmp(a, b) === 0 ? 0 : cmp(a, b);
    else if (op.startsWith('cmpl')) {
      const x = num(a);
      const y = num(b);
      r = Number.isNaN(x) || Number.isNaN(y) ? -1 : x < y ? -1 : x > y ? 1 : 0;
    } else {
      const x = num(a);
      const y = num(b);
      r = Number.isNaN(x) || Number.isNaN(y) ? 1 : x < y ? -1 : x > y ? 1 : 0;
    }
    const value = Int(r);
    write(ops[0], value);
    return {
      nextPc: nextSeq(),
      changes,
      effects,
      explanation: `比较 ${ops[1]} 与 ${ops[2]}，结果 ${r} 写入 ${ops[0]}`,
      details: 'cmp 系列把比较结果变成 -1 / 0 / 1 放进寄存器，随后再用 if-eq/if-lt 判断。cmpl 在有 NaN 时给 -1，cmpg 给 1。',
    };
  }

  // ---------- 条件跳转 ----------
  if (op.startsWith('if-')) {
    const isZ = op.endsWith('z');
    const cond = op.slice(3, op.length - (isZ ? 1 : 0));
    const a = read(ops[0]);
    const b = isZ ? Int(0) : read(ops[1]);
    const label = (isZ ? ops[1] : ops[2]).trim().replace(/^:/, '');
    const target = ctx.method.labels.get(label);
    const c = cmp(a, b);
    let taken = false;
    switch (cond) {
      case 'eq': taken = valuesEqual(a, b); break;
      case 'ne': taken = !valuesEqual(a, b); break;
      case 'lt': taken = c < 0; break;
      case 'le': taken = c <= 0; break;
      case 'gt': taken = c > 0; break;
      case 'ge': taken = c >= 0; break;
    }
    const av = a ? displayValue(a, ctx) : '空';
    const bv = b ? displayValue(b, ctx) : '空';
    const opText = { eq: '==', ne: '!=', lt: '<', le: '<=', gt: '>', ge: '>=' }[cond] ?? cond;
    const branchText = taken ? '条件成立 → 跳转到' : '条件不成立 → 顺序执行下一条';
    return {
      nextPc: taken && target !== undefined ? target : nextSeq(),
      changes,
      effects,
      jump: { fromLine: lineIdx, toLine: taken && target !== undefined ? target : nextSeq(), taken, reason: `${av} ${opText} ${bv} 为 ${taken ? '真' : '假'}` },
      explanation: `${av} ${opText} ${bv} → ${taken ? 'true' : 'false'}，${branchText}${taken ? ' :' + label : ''}`,
      details: 'if-xx 只在条件成立时跳转；Java 的 if(a>b) 编译成 Smali 时通常会被"取反"成 if-le（不成立就走 else）。',
    };
  }

  // ---------- 无条件跳转 ----------
  if (op.startsWith('goto')) {
    const label = ops[0].trim().replace(/^:/, '');
    const target = ctx.method.labels.get(label);
    if (target === undefined) {
      ctx.warnings.push(`第 ${lineIdx + 1} 行：goto 的目标标签 :${label} 不存在，执行已中断`);
      return { nextPc: -1, changes, effects, explanation: `跳转目标 :${label} 不存在，执行中断`, stop: true };
    }
    const to = target;
    return {
      nextPc: to,
      changes,
      effects,
      jump: { fromLine: lineIdx, toLine: to, taken: true, reason: '无条件跳转' },
      explanation: `无条件跳转到 :${label}`,
      details: 'goto 就是 Java 里的循环回边、break、continue 的底层实现。',
    };
  }

  // ---------- 返回 ----------
  if (op.startsWith('return')) {
    if (op === 'return-void') {
      return { nextPc: -1, changes, effects, explanation: '方法返回，没有返回值', stop: true };
    }
    const v = read(ops[0]);
    return {
      nextPc: -1,
      changes,
      effects,
      explanation: `把 ${ops[0]} 的值 ${v ? displayValue(v, ctx) : '空'} 作为返回值，方法结束`,
      details: 'return 只能返回 32 位值，long/double 用 return-wide，对象用 return-object，void 用 return-void。',
      stop: true,
      returnValue: v,
    };
  }

  // ---------- 字段 ----------
  if (/^[is](get|put)/.test(op)) {
    const kindText = op.slice(2).split('-')[0];
    const isStatic = op.startsWith('s');
    let fieldVal: Value | undefined;

    let newVal: Value | undefined;
    let ownerText = '';
    if (isStatic) {
      const ref = ops[1];
      const cls = (ref.match(/^(L[^;]+;)/) ?? [])[1] ?? 'L?;';
      const fname = (ref.match(/->([^:]+):/) ?? [])[1] ?? ref;
      ownerText = prettyType(cls);
      const fake = ensureStaticField(ctx, cls, fname, ref);
      fieldVal = fake;
      if (op.includes('put')) {
        newVal = read(ops[0]);
        ctx.heap.get('static:' + ref)!.fields![''] = newVal ?? Int(0);
      }
    } else {
      const obj = read(ops[1]);
      const ref = ops[2];
      const fname = (ref.match(/->([^:]+):/) ?? [])[1] ?? ref;
      const typeDesc = (ref.match(/:([^;]+);?$/) ?? [])[1] ?? '';
      ownerText = obj ? displayValue(obj, ctx) : '空';
      const key = fname;
      if (obj?.kind === 'ref') {
        const o = ctx.heap.get(String(obj.v));
        if (o) {
          if (!o.fields) o.fields = {};
          if ((o.type === 'Ljava/lang/Object;' || !o.type || o.type === '?') && typeDesc) o.type = typeDesc;
          if (op.includes('put')) {
            newVal = read(ops[0]);
            o.fields[key] = newVal ?? Int(0);
          }
          fieldVal = o.fields[key];
        }
      }
    }
    const fname = ops[isStatic ? 1 : 2]?.replace(/^.*->/, '').replace(/:.*$/, '') ?? 'field';
    if (op.includes('get')) {
      write(ops[0], fieldVal ?? defaultValueFor((ops[isStatic ? 1 : 2]?.match(/:([^;]+);?$/) ?? [])[1] ?? 'I'));
      return {
        nextPc: nextSeq(),
        changes,
        effects,
        explanation: `读取 ${ownerText} 的字段 ${fname}，值 ${fieldVal ? displayValue(fieldVal, ctx) : '(未设置)'} → ${ops[0]}`,
        details: `iget 读实例字段，sget 读静态字段。字段引用格式：L类;->字段名:类型。${kindText === 'object' ? '对象字段用 -object 后缀。' : ''}`,
      };
    }
    effects.push(`写入 ${ownerText}.${fname} = ${newVal ? displayValue(newVal, ctx) : '?'}`);
    return {
      nextPc: nextSeq(),
      changes,
      effects,
      explanation: `把 ${ops[0]} 的值写入 ${ownerText} 的字段 ${fname}`,
      details: 'iput 写实例字段，sput 写静态字段。',
    };
  }

  // ---------- 方法调用 ----------
  if (op.startsWith('invoke')) {
    const regList = parseRegisterList(ops[0]);
    const target = ops.slice(1).join(', ');
    const argValues = regList.map((r) => read(r) ?? Int(0));
    const argText = argValues.map((v) => (v ? displayValue(v, ctx) : '空')).join(', ');
    const retDesc = (target.match(/\)(\[?[^)]*)$/) ?? [])[1] ?? 'V';

    const effect = simulateInvoke(ctx, target, argValues);
    ctx.lastInvoke = target;

    const ret = effect.ret;
    const retText = ret ? displayValue(ret, ctx) : '无返回值';
    if (effect.print !== undefined) effects.push(`🖨 输出：${effect.print}`);
    if (effect.note) effects.push(effect.note);

    // 对于常见"有返回值"的方法，把返回值当作 move-result 的数据来源
    ctx.lastResult = ret;

    const retDescText = prettyType(retDesc);
    return {
      nextPc: nextSeq(),
      changes,
      effects,
      explanation: `调用 ${prettyMethodRef(target)}(${argText})${effect.print !== undefined ? `，输出「${effect.print}」` : retText !== '无返回值' ? `，返回 ${retText}` : ''}`,
      details: `invoke 系列的区别在分派方式：invoke-virtual 按对象实际类型找重写后的方法（虚分派）；invoke-direct 用于构造函数和 private 方法；invoke-static 调用静态方法；invoke-super 调用父类实现；invoke-interface 走接口分派。参数放在 {寄存器列表} 里，返回值要靠紧随其后的 move-result 取回。${retDescText === 'void' ? '' : `本方法返回类型是 ${retDescText}，所以后面通常跟 move-result 或 move-result-object。`}`,
    };
  }

  // ---------- 数组 ----------
  if (op === 'new-array') {
    const typeDesc = ops[1];
    const len = num(read(ops[2]));
    const ref = alloc(ctx, typeDesc, { length: len, elements: Array.from({ length: len }, () => Int(0)) });
    write(ops[0], ref);
    return {
      nextPc: nextSeq(),
      changes,
      effects,
      explanation: `分配长度为 ${len} 的 ${prettyType(typeDesc)} 数组 → ${ops[0]}`,
      details: 'new-array vA, vB, type@CCCC：vB 是长度，vA 得到数组引用，元素默认是 0/null。',
    };
  }
  if (op === 'array-length') {
    const arr = read(ops[1]);
    const obj = arr?.kind === 'ref' ? ctx.heap.get(String(arr.v)) : undefined;
    const len = obj?.length ?? 0;
    write(ops[0], Int(len));
    return { nextPc: nextSeq(), changes, effects, explanation: `取数组长度 ${len} → ${ops[0]}`, details: 'array-length 对应 Java 的 arr.length。' };
  }
  if (op.startsWith('aget') || op.startsWith('aput')) {
    const arr = read(ops[1]);
    const idx = num(read(ops[2]));
    const obj = arr?.kind === 'ref' ? ctx.heap.get(String(arr.v)) : undefined;
    if (obj) obj.elements ??= [];
    if (op.startsWith('aget')) {
      const v = obj?.elements?.[idx] ?? Int(0);
      write(ops[0], v);
      return {
        nextPc: nextSeq(),
        changes,
        effects,
        explanation: `读取数组元素 ${ops[1]}[${idx}] = ${displayValue(v, ctx)} → ${ops[0]}`,
        details: 'aget 取元素，aput 存元素；对象数组用 aget-object / aput-object。',
      };
    }
    const val = read(ops[0]);
    if (obj) {
      obj.elements = obj.elements ?? [];
      obj.elements[idx] = val ?? Int(0);
    }
    effects.push(`${ops[1]}[${idx}] = ${val ? displayValue(val, ctx) : '?'}`);
    return {
      nextPc: nextSeq(),
      changes,
      effects,
      explanation: `把 ${ops[0]} 的值写入 ${ops[1]}[${idx}]`,
      details: 'aput 不会改变索引和数组引用本身。',
    };
  }

  // ---------- 对象 ----------
  if (op === 'new-instance') {
    const ref = alloc(ctx, ops[1]);
    write(ops[0], ref);
    return {
      nextPc: nextSeq(),
      changes,
      effects,
      explanation: `创建 ${prettyType(ops[1])} 的实例 → ${ops[0]}`,
      details: 'new-instance 只分配对象（字段为默认值），构造函数还要再 invoke-direct 调用 <init>。',
    };
  }
  if (op === 'check-cast' || op === 'instance-of') {
    if (op === 'instance-of') {
      const src = read(ops[1]);
      write(ops[0], Int(src?.kind === 'ref' || src?.kind === 'string' ? 1 : 0));
      return { nextPc: nextSeq(), changes, effects, explanation: `判断 ${ops[1]} 是否为 ${prettyType(ops[2])} 类型`, details: 'instance-of vA, vB, type@CCCC：对应 Java 的 obj instanceof T，结果 1/0 存入 vA。' };
    }
    // check-cast vAA, type@BBBB：原地断言，不产生新值
    const v = ops[0];
    const type = ops[1] ?? '';
    return {
      nextPc: nextSeq(),
      changes,
      effects,
      explanation: `断言 ${v} 里的引用是 ${prettyType(type)} 类型（不成功会抛 ClassCastException）`,
      details: 'check-cast 只做类型断言：寄存器内容不变，但后续按新类型使用。对应 Java 的强制转换 (T) obj。',
    };
  }
  if (op === 'throw') {
    return { nextPc: -1, changes, effects, explanation: `抛出异常 ${ops[0]}，方法终止`, stop: true };
  }

  if (op === 'nop') {
    return { nextPc: nextSeq(), changes, effects, explanation: '空操作（占位，什么都不做）', details: 'nop 通常用于对齐或占位。' };
  }

  // 未知指令：跳过
  ctx.warnings.push(`第 ${lineIdx + 1} 行：暂不支持指令 ${info.code}，已跳过`);
  return {
    nextPc: nextSeq(),
    changes,
    effects,
    explanation: `（演示暂未模拟 ${info.opcode} 指令，直接跳过）`,
  };
}

function nextExecutable(ctx: ExecContext, lineIdx: number): number {
  const exec = ctx.method.executableLines;
  const pos = exec.findIndex((l) => l > lineIdx);
  return pos === -1 ? -1 : exec[pos];
}

/** 静态字段的存储：复用 heap，key = static:字段引用 */
function ensureStaticField(ctx: ExecContext, cls: string, fname: string, ref: string): Value | undefined {
  const key = 'static:' + ref;
  let obj = ctx.heap.get(key);
  if (!obj) {
    obj = { id: key, type: cls, fields: {} };
    ctx.heap.set(key, obj);
  }
  if (ref.includes('java/lang/System;->out:')) return Ref('System.out');
  if (ref.includes('java/lang/System;->err:')) return Ref('System.err');
  if (obj.fields![fname] === undefined && /String/.test(ref)) obj.fields![fname] = Str('');
  return obj.fields![fname];
}

/** 模拟常见库方法的副作用与返回值 */
function simulateInvoke(
  ctx: ExecContext,
  target: string,
  args: Value[],
): { ret?: Value; print?: string; note?: string } {
  const m = target.match(/L([^;]+);->([^(]+)(.*)/);
  if (!m) return { ret: undefined };
  const cls = m[1];
  const name = m[2];
  const sig = m[3];
  const retDesc = sig.slice(sig.indexOf(')') + 1);

  // System.out.println / print
  if (cls === 'java/io/PrintStream' && (name === 'println' || name === 'print')) {
    // println 是实例方法：{, ,} 里第 0 个是 this（PrintStream 自身），真正的参数在 args[1]
    const valueArg = args.length > 1 ? args[1] : args.find((a) => a && a.kind !== 'ref');
    const text = valueArg ? formatValue(valueArg).replace(/^"|"$/g, '') : '';
    ctx.output.push(name === 'println' ? text : text);
    return { ret: undefined, print: text };
  }
  // StringBuilder.append
  if (cls === 'java/lang/StringBuilder' && name === 'append') {
    return { ret: args[0], note: 'StringBuilder.append 返回 this，方便链式调用' };
  }
  // String.length / equals
  if (cls === 'java/lang/String') {
    if (name === 'length') return { ret: Int(String(args[0]?.v ?? '').length), note: 'String.length() 返回字符串长度' };
    if (name === 'equals') return { ret: Int(args[0]?.v === args[1]?.v ? 1 : 0) };
    if (name === 'isEmpty') return { ret: Int(String(args[0]?.v ?? '').length === 0 ? 1 : 0) };
    if (name === 'charAt') return { ret: Str(String(args[0]?.v ?? '')[num(args[1])] ?? ''), note: 'charAt 在真实的 Dalvik 里返回 char（int），这里简化成单字符' };
  }
  // Integer / Long 静态工具
  if (cls === 'java/lang/Integer' || cls === 'java/lang/Long') {
    if (name === 'parseInt' || name === 'valueOf') {
      const s = String(args[0]?.v ?? '0');
      const n = parseInt(s, 10);
      return { ret: Int(Number.isNaN(n) ? 0 : n), note: `Integer.parseInt("${s}") = ${n}` };
    }
    if (name === 'toString') return { ret: Str(String(num(args[0]))), note: 'Integer.toString(int) 返回字符串' };
    if (name === 'intValue') return { ret: Int(num(args[0])) };
    if (name === 'MAX_VALUE') return { ret: Int(0x7fffffff) };
    if (name === 'MIN_VALUE') return { ret: Int(-0x80000000) };
  }
  // Math
  if (cls === 'java/lang/Math') {
    const a = num(args[0]);
    const b = num(args[1]);
    if (name === 'max') return { ret: Int(Math.max(a, b)), note: `Math.max(${a}, ${b}) = ${Math.max(a, b)}` };
    if (name === 'min') return { ret: Int(Math.min(a, b)), note: `Math.min(${a}, ${b}) = ${Math.min(a, b)}` };
    if (name === 'abs') return { ret: Int(Math.abs(a)), note: `Math.abs(${a}) = ${Math.abs(a)}` };
    if (name === 'sqrt') return { ret: Double(Math.sqrt(a)) };
    if (name === 'random') return { ret: Double(Math.random()) };
  }
  // Object.toString 之类
  const retVal = defaultValueFor(retDesc);
  if (retDesc !== 'V') {
    const refText = args.find((a) => a?.kind === 'ref');
    if (retDesc.startsWith('Ljava/lang/String;')) {
      return { ret: Str(`@${refText?.v ?? ''}`), note: '字符串拼接/输出在真实 Dalvik 里是 String.valueOf 或 StringBuilder，这里做了简化' };
    }
    return {
      ret: retVal,
      note: `演示用模拟返回值（${prettyType(retDesc)}）：真实 Dalvik 会真的调用方法，这里为了让演示能继续往下走，按返回类型给出默认值`,
    };
  }
  return { ret: undefined };
}

/** 执行入口：跑一段 Smali 源码，返回逐步快照 */
export function runSmali(options: RunOptions): RunResult {
  const method = parseMethod(options.source);
  const maxSteps = options.maxSteps ?? 2000;
  const ctx: ExecContext = {
    method,
    registers: new Map(),
    written: new Set(),
    heap: new Map(),
    nextObjectId: 1,
    lastResult: undefined,
    lastInvoke: '',
    steps: [],
    output: [],
    warnings: [...method.errors],
    pc: method.executableLines[0] ?? -1,
    maxSteps,
  };

  // 初始化参数寄存器
  const providedArgs = options.args ?? [];
  let argIdx = 0;
  for (const p of method.params) {
    let value: Value;
    if (p.isThis) {
      value = Ref('this');
      const obj = ctx.heap.get('this');
      if (!obj) ctx.heap.set('this', { id: 'this', type: method.classDesc || 'Ljava/lang/Object;', fields: {} });
    } else {
      value = providedArgs[argIdx++] ?? defaultValueFor(p.type);
      if (p.wide) {
        ctx.registers.set(p.vIndex + 1, Int(0));
      }
    }
    ctx.registers.set(p.vIndex, value);
    ctx.written.add(p.vIndex);
  }

  // 初始快照
  if (!method.rawSignature) {
    return {
      steps: [],
      finalRegisters: {},
      output: [],
      warnings: ctx.warnings,
    };
  }

  const startState = snapshot(ctx);
  ctx.steps.push({
    index: 0,
    line: method.executableLines[0] ?? 0,
    instruction: '（方法开始）',
    before: startState,
    after: startState,
    changes: method.params.map((p) => ({
      name: p.isThis ? `v${p.vIndex}` : `v${p.vIndex}`,
      before: '',
      after: displayValue(ctx.registers.get(p.vIndex), ctx),
    })),
    explanation: `进入方法 ${method.signature.name}。局部寄存器 ${method.locals} 个，参数占用 ${method.paramRegisters} 个，共 ${method.totalRegisters} 个寄存器。`,
    details: method.params.length
      ? `参数已经预先放在寄存器里：${method.params.map((p) => `p${p.pIndex}(${prettyType(p.type)})`).join('、')}。注意 p 寄存器只是 v 寄存器的别名：p${method.params[0]?.pIndex ?? 0} 就是 v${method.locals + (method.params[0]?.pIndex ?? 0)}。`
      : undefined,
    effects: [],
  });

  let pc = ctx.pc;
  let guard = 0;
  while (pc >= 0 && pc < method.lines.length) {
    if (guard++ > maxSteps) {
      ctx.warnings.push(`执行步数超过 ${maxSteps} 步，可能死循环，已中断`);
      break;
    }
    const before = snapshot(ctx);
    const result = execInstruction(ctx, pc);
    const after = snapshot(ctx);
    ctx.steps.push({
      index: ctx.steps.length,
      line: pc,
      instruction: method.lines[pc].code,
      before,
      after,
      changes: result.changes,
      explanation: result.explanation,
      details: result.details,
      jump: result.jump,
      effects: result.effects,
    });
    if (result.stop) {
      return {
        steps: ctx.steps,
        finalRegisters: after,
        output: ctx.output,
        returnValue: result.returnValue ? displayValue(result.returnValue, ctx) : undefined,
        warnings: ctx.warnings,
      };
    }
    pc = result.nextPc;
  }

  return {
    steps: ctx.steps,
    finalRegisters: snapshot(ctx),
    output: ctx.output,
    warnings: ctx.warnings,
  };
}

/** 从源码里提取所有可运行的方法名，供示例选择器使用 */
export { parseMethod };
