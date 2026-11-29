// ============================================================
// Smali 执行引擎的公共类型
// 引擎的目标：把一段 Smali 代码"真的跑起来"，逐步产出可视化的执行快照
// ============================================================

/** 寄存器里存放的值的种类 */
export type ValueKind = 'int' | 'long' | 'float' | 'double' | 'ref' | 'null' | 'string';

/**
 * 一个寄存器里的值。
 * - int: 32 位有符号整数，用 number 存储（JS number 精确覆盖 32 位）
 * - long: 64 位整数，用 number 存储（超出安全整数范围时会有精度损失，教学场景可接受）
 * - float / double: 用 number 存储
 * - ref: 对象引用，用符号名标识（如 "this"、"_obj1"）
 * - null: 空引用
 * - string: 字符串常量
 */
export interface Value {
  kind: ValueKind;
  /** 数值 / 引用符号名 / 字符串内容 */
  v: number | string;
}

/** 简写的构造器 */
export const Int = (v: number): Value => ({ kind: 'int', v: (v & 0xffffffff) | 0 });
export const Long = (v: number): Value => ({ kind: 'long', v });
export const Float = (v: number): Value => ({ kind: 'float', v });
export const Double = (v: number): Value => ({ kind: 'double', v });
export const Ref = (name: string): Value => ({ kind: 'ref', v: name });
export const Str = (s: string): Value => ({ kind: 'string', v: s });
export const Null: Value = { kind: 'null', v: 'null' };

/** 方法签名解析结果 */
export interface MethodSignature {
  name: string;
  params: string[];
  ret: string;
}

/** 一个方法在源码中的位置与上下文 */
export interface MethodContext {
  /** 方法体各行的原始文本（已剥离 .method/.end method 之外的指令行，含标签行） */
  signature: MethodSignature;
  /** 参数寄存器 p0..pN 的初始值 */
  paramValues: Value[];
  /** .locals 声明的局部寄存器个数 */
  locals: number;
  /** 是否为静态方法 */
  isStatic: boolean;
}

/** 执行世界的影响：方法调用、字段读写等"副作用"的记录，用于可视化 */
export interface CallRecord {
  step: number;
  /** 被调用方法的显示名 */
  target: string;
  /** 参数描述（用于展示） */
  args: string[];
  /** 返回值描述 */
  returned?: string;
  /** 简易说明 */
  note: string;
}

/** 每个执行步骤的可视化数据 */
export interface ExecutionStep {
  /** 步骤序号，从 0 开始 */
  index: number;
  /** 源码行号（0 基，指向 Smali 文本数组） */
  line: number;
  /** 当前执行的指令文本 */
  instruction: string;
  /** 执行前的完整寄存器快照 */
  before: RegisterState;
  /** 执行后的完整寄存器快照 */
  after: RegisterState;
  /** 本步修改的寄存器：名字 -> 变化 */
  changes: RegisterChange[];
  /** 本步一句话解释，中文 */
  explanation: string;
  /** 本步的解释细节（可选，长文本） */
  details?: string;
  /** 本步是否是跳转（用于在控制流图上高亮边） */
  jump?: { fromLine: number; toLine: number; taken: boolean; reason: string };
  /** 本步产生的对象/调用副作用 */
  effects: string[];
}

export interface RegisterChange {
  name: string;
  before?: string;
  after?: string;
}

/** 一次完整执行的产物 */
export interface RunResult {
  steps: ExecutionStep[];
  finalRegisters: RegisterState;
  /** 程序打印到控制台的输出 */
  output: string[];
  /** 返回值 */
  returnValue?: string;
  /** 执行中收集到的错误/中断信息 */
  warnings: string[];
}

/** 寄存器快照：寄存器名 -> 值的显示文本 */
export type RegisterState = Record<string, string>;

/** 指令分类（用于着色和分组） */
export type InstructionKind =
  | 'move'
  | 'const'
  | 'arithmetic'
  | 'logic'
  | 'compare'
  | 'branch'
  | 'goto'
  | 'invoke'
  | 'field'
  | 'array'
  | 'object'
  | 'conversion'
  | 'return'
  | 'directive'
  | 'label'
  | 'comment'
  | 'blank'
  | 'unknown';
