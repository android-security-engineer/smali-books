// 全站共享的数据结构（教学模块注册表 + 控制流图）。
// 注意：Smali 执行引擎自己的类型（Value / ExecutionStep / RunResult 等）在 src/engine/types.ts，
// 这里只保留「用在组件 props 和静态数据里」的那部分。

// 控制流图节点
export interface CFGNode {
  id: string;
  label: string;
  instructions: string[];
  type: 'entry' | 'exit' | 'basic_block' | 'condition' | 'loop_header';
}

// 控制流图边
export interface CFGEdge {
  from: string;
  to: string;
  label?: string; // true/false 等条件标签
  type: 'normal' | 'true' | 'false' | 'loop';
}

// 控制流图
export interface ControlFlowGraph {
  nodes: CFGNode[];
  edges: CFGEdge[];
}

// 教学模块信息
export interface TeachingModule {
  id: string;
  title: string;
  description: string;
  icon: string;
  path: string;
  color: string;
}
