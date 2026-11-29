# 📖 Smali Books — 一图抵千言

> 用动画、可视化，以及一个能真正跑起来的执行引擎，让 Smali 不再难懂。

Smali Books 是 **Smali（Android 逆向领域 Dalvik 字节码汇编语言）可视化教学平台**。
它和其他教程最大的不同是：**不是"又一份文档"，而是一个能动手玩的沙盒**——每个概念都能跑、能改、能看到结果。

## 🎯 教学模块

| 模块 | 说明 |
|------|------|
| 🧮 **寄存器模型** | 可视化 v/p 寄存器映射，外加一个「寄存器计算器」，自己配方法参数立刻看到编号排布 |
| 🧪 **Smali 实验室** | **核心模块**：真的把 Smali 代码跑起来。可编辑源码、改参数、单步执行，实时看到每条指令对寄存器做了什么 |
| 🎬 **指令执行动画** | 精选示例的逐条执行动画，配合寄存器面板、跳转高亮、执行轨迹 |
| 🔀 **控制流图** | D3.js 绘制 CFG，可单步走执行路径，节点实时高亮 |
| 🔄 **Java ↔ Smali 对照** | 并排对比 + 双向点击高亮，每一组对照都解释「为什么编译器要这样写」 |
| 📋 **指令速查表** | 按类别整理的常用指令，附指令格式与记忆点，可搜索 |
| 📐 **语法与文件结构** | .class / .method / .locals 骨架、类型描述符表、访问标志 |

**推荐学习路径**：寄存器模型 → Smali 实验室 → 指令执行动画 → 控制流图 → Java ↔ Smali 对照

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
