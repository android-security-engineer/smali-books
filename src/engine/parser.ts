import type { InstructionKind, MethodSignature } from './types';
import { parseMethodSignature, typeRegCount } from './values';

/** 源码行解析后的信息 */
export interface SmaliLineInfo {
  /** 在原始文本中的行号（0 基） */
  index: number;
  raw: string;
  /** 去掉注释、去掉首尾空白后的代码 */
  code: string;
  comment?: string;
  kind: InstructionKind;
  opcode?: string;
  operands?: string;
  /** 如果是标签行，标签名（不含冒号） */
  label?: string;
}

/** 方法参数寄存器的位置信息 */
export interface ParamRegisterInfo {
  /** 寄存器序号（v 编号） */
  vIndex: number;
  /** p 编号 */
  pIndex: number;
  /** 类型描述符 */
  type: string;
  /** 是否为 this */
  isThis: boolean;
  /** 参数名（this / arg0 ...） */
  label: string;
  /** 是否占两个寄存器（long/double） */
  wide: boolean;
}

/** 一个解析后的方法 */
export interface ParsedMethod {
  rawSignature: string;
  signature: MethodSignature;
  isStatic: boolean;
  classDesc: string;
  locals: number;
  /** 参数占用寄存器数（含 this） */
  paramRegisters: number;
  totalRegisters: number;
  params: ParamRegisterInfo[];
  lines: SmaliLineInfo[];
  /** 可执行指令所在的行索引（不含标签、指令、空行） */
  executableLines: number[];
  /** 标签名 -> 下一个可执行指令的行索引 */
  labels: Map<string, number>;
  errors: string[];
}

/** 拆分行内注释：返回 [代码部分, 注释部分] */
export function splitComment(line: string): [string, string | undefined] {
  let inString = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '\\') {
      i++;
      continue;
    }
    if (ch === '"') inString = !inString;
    if (ch === '#' && !inString) {
      return [line.slice(0, i), line.slice(i + 1).trim()];
    }
  }
  return [line, undefined];
}

const LOGIC_PREFIXES = ['and-', 'or-', 'xor-', 'shl-', 'shr-', 'ushr-', 'not-'];

/** 把 opcode 归类，用于配色和展示 */
export function classifyOpcode(op: string): InstructionKind {
  if (op.startsWith('move')) return 'move';
  if (op.startsWith('const')) return 'const';
  if (op.startsWith('cmp')) return 'compare';
  if (op.startsWith('if-')) return 'branch';
  if (op.startsWith('goto')) return 'goto';
  if (op.startsWith('invoke')) return 'invoke';
  if (op.startsWith('return')) return 'return';
  if (op.startsWith('new-array') || op.startsWith('array-length') || op.startsWith('aget') || op.startsWith('aput') || op.startsWith('filled-new-array'))
    return 'array';
  if (op.startsWith('new-instance') || op.startsWith('check-cast') || op.startsWith('instance-of') || op.startsWith('throw') || op.startsWith('monitor-'))
    return 'object';
  if (op.includes('-to-')) return 'conversion';
  if (LOGIC_PREFIXES.some((p) => op.startsWith(p))) return 'logic';
  if (
    op.startsWith('add-') || op.startsWith('sub-') || op.startsWith('rsub-') ||
    op.startsWith('mul-') || op.startsWith('div-') || op.startsWith('rem-') ||
    op.startsWith('neg-')
  )
    return 'arithmetic';
  if (op.startsWith('sget') || op.startsWith('sput') || op.startsWith('iget') || op.startsWith('iput'))
    return 'field';
  if (op.startsWith('packed-switch') || op.startsWith('sparse-switch')) return 'branch';
  return 'unknown';
}

/** 解析一整段源码的每一行 */
export function parseLines(source: string): SmaliLineInfo[] {
  return source.split('\n').map((raw, index) => {
    const [codePart, comment] = splitComment(raw);
    const code = codePart.trim();
    if (code === '') {
      return {
        index,
        raw,
        code,
        comment,
        kind: comment ? 'comment' : 'blank',
      };
    }
    if (code.startsWith(':')) {
      return { index, raw, code, comment, kind: 'label', label: code.slice(1).trim() };
    }
    if (code.startsWith('.')) {
      return { index, raw, code, comment, kind: 'directive' };
    }
    const space = code.search(/\s/);
    const opcode = (space === -1 ? code : code.slice(0, space)).toLowerCase();
    const operands = space === -1 ? '' : code.slice(space + 1).trim();
    return {
      index,
      raw,
      code,
      comment,
      kind: classifyOpcode(opcode),
      opcode,
      operands,
    };
  });
}

/**
 * 解析方法源码。允许源码中包含 .method 头与 .end method 尾。
 * 如果只有方法体（没有 .method 行），可以通过 fallbackSignature 提供签名。
 */
export function parseMethod(source: string, fallbackSignature?: string): ParsedMethod {
  let lines = parseLines(source);
  const errors: string[] = [];

  // 只解析第一个方法：遇到 .end method 就截断，
  // 否则后续方法的 .locals / 标签会污染当前方法（曾导致寄存器数算错）
  const endIdx = lines.findIndex((l) => /^\.end\s+method\b/.test(l.code));
  if (endIdx !== -1) lines = lines.slice(0, endIdx + 1);

  // 1. 找到方法签名
  const methodLine = lines.find((l) => l.kind === 'directive' && /^\.method\b/.test(l.code));
  let rawSignature = '';
  if (methodLine) {
    rawSignature = methodLine.code.replace(/^\.method\s+/, '').trim();
  } else if (fallbackSignature) {
    rawSignature = fallbackSignature;
  } else {
    errors.push('没有找到 .method 声明，请在源码里写 `.method public static foo()V ... .end method`');
  }
  const signature = rawSignature ? parseMethodSignature(rawSignature) : { name: 'unknown', params: [], ret: 'V', isStatic: true };

  // 2. 类描述符
  const classLine = lines.find((l) => l.kind === 'directive' && /^\.class\b/.test(l.code));
  let classDesc = '';
  if (classLine) {
    const m = classLine.code.match(/L[^;]+;/);
    if (m) classDesc = m[0];
  }
  if (!classDesc && !signature.isStatic) classDesc = 'Lcom/example/Main;';

  // 3. 参数寄存器布局
  const paramRegs = (signature.isStatic ? 0 : 1) + signature.params.reduce((s, p) => s + typeRegCount(p), 0);

  // 4. .locals / .registers
  let locals = 0;
  let registerDirective: number | null = null;
  for (const l of lines) {
    const m = l.code.match(/^\.locals\s+(\d+)/);
    if (m) locals = parseInt(m[1], 10);
    const r = l.code.match(/^\.registers\s+(\d+)/);
    if (r) registerDirective = parseInt(r[1], 10);
  }
  if (registerDirective !== null) {
    locals = Math.max(0, registerDirective - paramRegs);
    if (locals === 0 && registerDirective < paramRegs) {
      errors.push(`.registers ${registerDirective} 小于参数寄存器数 ${paramRegs}`);
    }
  } else if (!lines.some((l) => /^\.locals\b/.test(l.code))) {
    errors.push('缺少 .locals 声明，按 0 个局部寄存器处理');
  }

  const totalRegisters = locals + paramRegs;

  // 5. 参数寄存器表
  const params: ParamRegisterInfo[] = [];
  let pIndex = 0;
  if (!signature.isStatic) {
    params.push({ vIndex: locals + pIndex, pIndex, type: classDesc, isThis: true, label: 'this', wide: false });
    pIndex += 1;
  }
  signature.params.forEach((type, i) => {
    params.push({
      vIndex: locals + pIndex,
      pIndex,
      type,
      isThis: false,
      label: `arg${i}`,
      wide: typeRegCount(type) === 2,
    });
    pIndex += typeRegCount(type);
  });

  // 6. 标签与可执行指令
  const labels = new Map<string, number>();
  const executableLines: number[] = [];
  for (const l of lines) {
    if (l.kind === 'label' && l.label) {
      labels.set(l.label, l.index);
    }
  }
  for (const l of lines) {
    if (l.kind === 'label' || l.kind === 'blank' || l.kind === 'comment' || l.kind === 'directive') continue;
    if (/^\.end\b/.test(l.code)) continue;
    executableLines.push(l.index);
  }

  // 标签指向"标签之后第一条可执行指令"
  for (const [name, idx] of labels) {
    let next = idx + 1;
    while (next < lines.length && !executableLines.includes(next)) next++;
    labels.set(name, next);
  }

  return {
    rawSignature,
    signature,
    isStatic: signature.isStatic,
    classDesc,
    locals,
    paramRegisters: paramRegs,
    totalRegisters,
    params,
    lines,
    executableLines,
    labels,
    errors,
  };
}

/** 解析源码中所有方法 */
export function parseMethods(source: string): ParsedMethod[] {
  const lines = source.split('\n');
  const methods: ParsedMethod[] = [];
  let start = -1;
  lines.forEach((line, i) => {
    if (/^\s*\.method\b/.test(line)) start = i;
    if (/^\s*\.end\s+method\b/.test(line) && start >= 0) {
      methods.push(parseMethod(lines.slice(start, i + 1).join('\n')));
      start = -1;
    }
  });
  return methods;
}

/** 顶层按逗号拆分操作数，忽略花括号与字符串内的逗号 */
export function splitOperands(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let inString = false;
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '\\') { cur += ch + (s[i + 1] ?? ''); i++; continue; }
    if (ch === '"') inString = !inString;
    if (!inString) {
      if (ch === '{' || ch === '(' || ch === '[') depth++;
      if (ch === '}' || ch === ')' || ch === ']') depth--;
      if (ch === ',' && depth === 0) {
        out.push(cur.trim());
        cur = '';
        continue;
      }
    }
    cur += ch;
  }
  if (cur.trim() !== '') out.push(cur.trim());
  return out;
}

/** 解析 invoke 指令的 {寄存器列表} 部分 */
export function parseRegisterList(token: string): string[] {
  const inner = token.trim().replace(/^\{/, '').replace(/\}$/, '').trim();
  if (!inner) return [];
  if (inner.includes('..')) {
    const [a, b] = inner.split('..').map((x) => x.trim());
    const start = regNumber(a);
    const end = regNumber(b);
    const out: string[] = [];
    for (let i = start; i <= end; i++) out.push('v' + i);
    return out;
  }
  return inner.split(',').map((x) => x.trim()).filter(Boolean);
}

/** 从寄存器名取编号（v0 -> 0, p1 -> 1） */
export function regNumber(name: string): number {
  return parseInt(name.trim().replace(/^[vp]/, ''), 10) || 0;
}
