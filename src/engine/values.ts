import type { Value } from './types';

/** 值的显示文本 */
export function formatValue(v: Value | undefined): string {
  if (!v) return '';
  switch (v.kind) {
    case 'int':
      return String(v.v);
    case 'long':
      return `${v.v}L`;
    case 'float':
      return `${v.v}f`;
    case 'double':
      return `${v.v}d`;
    case 'ref':
      return `@${v.v}`;
    case 'string':
      return `"${v.v}"`;
    case 'null':
      return 'null';
    default:
      return String(v.v);
  }
}

/** 解析 Smali 字面量：0x1f、-0x1、123、0、1.5f、2.5d、10L */
export function parseLiteral(token: string): Value {
  const raw = token.trim();
  let t = raw;
  let sign = 1;
  if (t.startsWith('-')) {
    sign = -1;
    t = t.slice(1);
  } else if (t.startsWith('+')) {
    t = t.slice(1);
  }
  if (t.endsWith('f') || t.endsWith('F')) {
    return { kind: 'float', v: sign * parseFloat(t.slice(0, -1)) };
  }
  if (t.endsWith('d') || t.endsWith('D')) {
    return { kind: 'double', v: sign * parseFloat(t.slice(0, -1)) };
  }
  if (t.endsWith('l') || t.endsWith('L')) {
    return { kind: 'long', v: sign * parseInt(t.slice(0, -1), t.startsWith('0x') ? 16 : 10) };
  }
  if (/^0x[0-9a-fA-F]+$/.test(t)) {
    return { kind: 'int', v: sign * parseInt(t.slice(2), 16) };
  }
  if (/^\d+(\.\d+)?$/.test(t)) {
    return { kind: 'int', v: sign * parseFloat(t) };
  }
  return { kind: 'int', v: 0 };
}

/** 把 int 限制为 32 位有符号 */
export function toInt32(n: number): number {
  return n | 0;
}

/** 类型描述符占用的寄存器数（long/double 占 2） */
export function typeRegCount(desc: string): number {
  if (desc === 'J' || desc === 'D') return 2;
  return 1;
}

/** 根据返回类型描述符给出默认返回值 */
export function defaultValueFor(desc: string): Value {
  switch (desc) {
    case 'V':
      return { kind: 'null', v: 'void' };
    case 'J':
      return { kind: 'long', v: 0 };
    case 'F':
      return { kind: 'float', v: 0 };
    case 'D':
      return { kind: 'double', v: 0 };
    case 'Z':
      return { kind: 'int', v: 0 };
    case 'I':
    case 'B':
    case 'S':
    case 'C':
      return { kind: 'int', v: 0 };
    default:
      return { kind: 'null', v: 'null' };
  }
}

/** 解析方法签名，例如 public static main([Ljava/lang/String;)V */
export function parseMethodSignature(sig: string): {
  name: string;
  params: string[];
  ret: string;
  isStatic: boolean;
} {
  const isStatic = /\bstatic\b/.test(sig);
  const open = sig.indexOf('(');
  const close = sig.lastIndexOf(')');
  const before = sig.slice(0, open).trim();
  const name = before.split(/\s+/).pop() || 'unknown';
  const paramText = sig.slice(open + 1, close);
  const params: string[] = [];
  let i = 0;
  while (i < paramText.length) {
    let j = i;
    while (j < paramText.length && paramText[j] === '[') j++;
    if (paramText[j] === 'L') {
      j = paramText.indexOf(';', j);
      if (j === -1) j = paramText.length - 1;
    }
    params.push(paramText.slice(i, j + 1));
    i = j + 1;
  }
  return { name, params, ret: sig.slice(close + 1).trim(), isStatic };
}

/** 把类型描述符转成人类可读的名字，用于界面展示 */
export function prettyType(desc: string): string {
  if (desc.startsWith('[')) return prettyType(desc.slice(1)) + '[]';
  if (desc.startsWith('L') && desc.endsWith(';')) {
    const name = desc.slice(1, -1).replace(/\//g, '.');
    return name;
  }
  const map: Record<string, string> = {
    V: 'void',
    Z: 'boolean',
    B: 'byte',
    S: 'short',
    C: 'char',
    I: 'int',
    J: 'long',
    F: 'float',
    D: 'double',
  };
  return map[desc] || desc;
}
