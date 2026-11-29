// 全仓库示例代码的合法性校验：
//   1. 所有 invoke 必须带分派后缀（invoke-virtual / invoke-direct / ...）
//   2. 每个示例方法都能被引擎跑通，不产生「暂不支持指令」类警告
//   3. 寄存器编号不越界
import { runSmali } from '../src/engine/executor';
import { parseMethod, parseLines, parseMethods } from '../src/engine/parser';
import { compareEntries } from '../src/data/java-examples/index';

declare const process: { exitCode: number };
let failures = 0;

function fail(msg: string) {
  failures++;
  console.log('❌ ' + msg);
}

function ok(msg: string) {
  console.log('✅ ' + msg);
}

/** 检查源码结构合法性 */
function checkSource(name: string, source: string) {
  const lines = parseLines(source);
  const problems: string[] = [];

  for (const line of lines) {
    if (line.kind === 'blank' || line.kind === 'comment' || line.kind === 'label' || line.kind === 'directive') continue;
    const op = line.opcode ?? '';

    // invoke 必须带分派后缀
    if (/^invoke$/i.test(op)) {
      problems.push(`第 ${line.index + 1} 行：invoke 缺少分派后缀，应为 invoke-virtual / invoke-direct / invoke-static / invoke-super / invoke-interface → ${line.code}`);
    }
    const invokeSuffix = op.match(/^invoke-(virtual|direct|static|super|interface|polymorphic|custom)(\/\w+)?$/);
    if (op.startsWith('invoke-') && !invokeSuffix) {
      problems.push(`第 ${line.index + 1} 行：invoke 分派方式不认识 → ${line.code}`);
    }
    // 宽度后缀必须匹配类型
    if (op.startsWith('move/') && !/^move\/(from16|16|wide|wide\/from16|wide\/16|object|object\/from16|object\/16)$/.test(op)) {
      problems.push(`第 ${line.index + 1} 行：move 变体不认识 → ${line.code}`);
    }
  }

  if (problems.length === 0) ok(`${name}：结构合法`);
  else problems.forEach((p) => fail(`${name}：${p}`));
}

/** 把源码真正跑一遍，检查引擎是否报警 */
function checkRunnable(name: string, source: string, args?: Parameters<typeof runSmali>[0]['args']) {
  const result = runSmali({ source, args });
  const bad = result.warnings.filter((w) => w.includes('暂不支持') || w.includes('没有找到') || w.includes('缺少'));
  if (bad.length > 0) {
    bad.forEach((b) => fail(`${name}：${b}`));
  } else if (result.steps.length <= 1) {
    fail(`${name}：执行步骤过少（${result.steps.length}），可能没有可执行指令`);
  } else {
    ok(`${name}：可执行 ${result.steps.length} 步${result.returnValue ? `，返回 ${result.returnValue}` : ''}`);
  }
}

// ---------- 遍历 data 里的全部对照示例 ----------
for (const entry of compareEntries) {
  const methods = parseMethods(entry.smaliCode);
  methods.forEach((m, i) => {
    const name = `对照/${entry.title}#${m.signature.name || i + 1}`;
    checkMethodRegisters(name, entry.smaliCode, m);
  });
  checkSource(`对照/${entry.title}`, entry.smaliCode);
  // 有构造函数的示例要补 this 和参数
  const method = parseMethod(entry.smaliCode);
  const args = method.params
    .filter((p) => !p.isThis)
    .map((p) => (p.type === 'I' ? { kind: 'int' as const, v: 5 } : { kind: 'string' as const, v: 'x' }));
  if (method.params.some((p) => p.isThis) && method.signature.name !== '<init>') {
    // 实例方法需要 this；引擎自动注入
  }
  checkRunnable(`对照/${entry.title}`, entry.smaliCode, args);
}

// 每个方法的寄存器越界检查（复用方法自己的 locals）
function checkMethodRegisters(label: string, _source: string, method: ReturnType<typeof parseMethod>) {
  const problems: string[] = [];
  for (const line of method.lines) {
    if (!line.operands) continue;
    const regRefs = line.operands.match(/[vp]\d+/g) ?? [];
    for (const ref of regRefs) {
      const n = parseInt(ref.slice(1), 10);
      const vIdx = ref.startsWith('p') ? method.locals + n : n;
      if (vIdx >= method.totalRegisters) {
        problems.push(`第 ${line.index + 1} 行：寄存器 ${ref} 越界（该方法共 ${method.totalRegisters} 个寄存器）→ ${line.code}`);
      }
    }
  }
  if (problems.length > 0) problems.forEach((p) => fail(`${label}：${p}`));
}

// ---------- 对照锚点里的 smali 片段必须真的存在于源码里 ----------
for (const entry of compareEntries) {
  const smaliLines = entry.smaliCode.split('\n');
  for (const a of entry.anchors) {
    for (const frag of a.smali) {
      // 去掉花括号引用后匹配
      const needle = frag.replace(/,\s*$/,'').trim();
      if (!smaliLines.some((l) => l.includes(needle))) {
        fail(`对照/${entry.title}：锚点 "「${a.title}」的 Smali 片段「${frag}」在源码中找不到`);
      }
    }
    for (const frag of a.java) {
      if (!entry.javaCode.includes(frag)) {
        fail(`对照/${entry.title}：锚点「${a.title}」的 Java 片段「${frag}」在源码中找不到`);
      }
    }
  }
}
ok('对照锚点片段存在性检查完成');

console.log(failures === 0 ? '\n全部通过 ✅' : `\n${failures} 项失败 ❌`);
process.exitCode = failures === 0 ? 0 : 1;
