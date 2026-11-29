# 📖 Smali Books — 一图抵千言

> 用动画、可视化，以及一个能真正跑起来的执行引擎，让 Smali 不再难懂。

Smali Books 是 **Smali（Android 逆向领域 Dalvik 字节码汇编语言）可视化教学平台**。
它和其他教程最大的不同是：**不是"又一份文档"，而是一个能动手玩的沙盒**——每个概念都能跑、能改、能看到结果。

## 🎯 课程体系（4 章 · 13 课）

本项目是一套**按顺序学习的课程**，不是一堆功能页面的集合。每课都有：
学习目标清单 → 白话讲解 → 动手示例 → 课末自测 → 上一课/下一课导航。

### 第 0 章 · 入门准备
| 课时 | 内容 |
|------|------|
| 0.1 什么是 Smali | Smali 从哪来、和 Java 的关系、三层概念的对照 |
| 0.2 术语表 | v/p 寄存器、描述符、opcode、invoke…… 一次认全（可搜索） |
| 0.3 新手最常见的 7 个误解 | 先避坑：p0 不等于第一个参数、invoke 不自动取返回值…… |

### 第 1 章 · 看懂一个文件
| 课时 | 内容 |
|------|------|
| 1.1 文件骨架与类型描述符 | .class/.method/.locals、L...; 翻译、访问标志 |
| 1.2 寄存器模型 | 寄存器计算器：自己配参数立刻看到编号排布 |

### 第 2 章 · 读懂每条指令
| 课时 | 内容 |
|------|------|
| 2.1 指令的三步读法 | **方法论核心**：拆名字 → 数操作数 → 翻译成句子，不背指令也能读 |
| 2.2 方法调用 | invoke 五种分派、move-result 这个隐形第二步 |
| 2.3 字段与数组 | iget/iput/sget/sput、aget/aput 操作数顺序的反直觉之处 |
| 2.4 分支与循环 | if 为什么是反的、循环靠 goto 回边 |

### 第 3 章 · 融会贯通
| 课时 | 内容 |
|------|------|
| 3.1 Java ↔ Smali 对照 | 从 Java 出发看它怎么变成 Smali，每段都讲「为什么编译器这样写」 |
| 3.2 实验室 | 真的把代码跑起来：改源码、改参数、单步执行 |
| 3.3 执行动画 | 用动画强化「指令 → 寄存器变化」的直觉 |
| 3.4 指令速查表 | 读真实代码时的对照手册 |

学习进度保存在浏览器 localStorage，首页会显示「继续学习」和当前做到哪一课。

## 🛠 技术栈

- **TypeScript** + **React**
- **Ant Design** — UI 组件库
- **D3.js** — 控制流图绘制
- **Vite** — 构建工具

## 🧠 执行引擎（本项目的核心）

`src/engine/` 是一个手写的 Dalvik 指令解释器，不依赖任何外部库：

```
src/engine/
├── types.ts        # Value / ExecutionStep / RunResult 等类型
├── values.ts       # 字面量解析、类型描述符、方法签名解析
├── parser.ts       # Smali 源码解析（.locals + 参数 → 寄存器布局、标签、可执行行）
├── executor.ts     # 指令解释执行，逐条产出寄存器快照
├── engine.test.ts  # 引擎单元测试
└── validate.test.ts # 全仓库示例数据合法性校验
```

**已支持的指令**：move 系列、const 系列（含 const-string/const-class）、算术/位运算（含 lit8/lit16/2addr 变体）、
类型转换、cmp 比较、if-xx / goto / switch、invoke 五种分派、字段 iget/iput/sget/sput、数组 new-array/aget/aput、
对象 new-instance/instance-of/check-cast/throw、return 系列、nop。

引擎还会**模拟常见库方法**（System.out.println、StringBuilder.append/toString、String.length 等），
所以示例能真的打印出字符串、真的返回计算结果。

### 跑测试

```bash
npm test            # 引擎单测 + 全部示例数据校验
npm run test:engine # 只跑引擎单测
npm run test:data   # 只跑示例数据校验
```

`validate.test.ts` 会自动检查全仓库的 Smali 示例：invoke 必须有分派后缀、寄存器不能越界、
每条指令引擎都能执行、对照锚点引用的片段确实存在于源码里。**新增示例后请务必跑一遍。**

## 🚀 快速开始

```bash
npm install
npm run dev      # 开发
npm run build    # 构建
npm run preview  # 预览生产构建
```

> 站点部署在 GitHub Pages 的子路径 `/smali-books/`（见 `vite.config.ts` 的 `base`）。
> `BrowserRouter` 的 `basename` 由 `import.meta.env.BASE_URL` 自动推导，改 base 时无需手动同步。

## 📁 项目结构

```
src/
├── pages/              # 页面组件
│   ├── home/           # 首页（学习路径）
│   ├── register/       # 寄存器模型 + 计算器
│   ├── playground/     # Smali 实验室（可执行为主）
│   ├── instruction/    # 指令执行动画
│   ├── controlflow/    # 控制流图
│   ├── compare/        # Java-Smali 对照
│   ├── cheatsheet/     # 指令速查表
│   └── syntax/         # 语法与文件结构
├── components/
│   ├── layout/         # 自适应布局（窄屏使用抽屉菜单）
│   └── smali/          # CodePane / JavaPane / RegisterBoard
├── engine/             # Dalvik 执行引擎 + 测试
├── data/               # 静态教学数据
│   ├── modules.ts      # 教学模块注册表
│   └── java-examples/  # 对照示例（锚点用片段文本定位，不手写行号）
├── hooks/              # useAnimation（播放/暂停/步进）
└── types/              # 共享类型
```

## ✅ 内容质量约定

1. **示例数据必须可执行**：新增 Smali 示例后跑 `npm run test:data`。
2. **对照锚点用片段文本定位**：在 `src/data/java-examples/` 里写 `java: ['片段']` / `smali: ['片段']`，
   行号由程序自动计算，避免手写行号错位。
3. **解释要讲"为什么"**：不只说"这条指令做了什么"，要说"编译器为什么这么编译"。
4. **移动端可用**：所有页面在 390px 宽度下必须可读（窄屏自动切抽屉菜单）。

## 📄 License

MIT
