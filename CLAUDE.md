# Smali Books 项目指南

## 项目定位
这是一个 **Smali 教学可视化仓库**，不是工具仓库。核心宗旨是"一图抵千言"，用动画和可视化来教授 Android 逆向中的 Smali 知识。

特色是 **可交互**：项目内含一个手写的 Dalvik 指令解释器，用户能编辑 Smali 源码、改参数、单步执行，
真实看到每条指令对寄存器的影响。教学内容的正确性由自动化测试保障。

## 技术栈
- TypeScript + React + Ant Design + D3.js + Vite

## 项目结构
- `src/engine/` — **Dalvik 执行引擎**（类型、解析器、解释器）+ 两个测试文件
- `src/pages/` — 七个教学模块页面（寄存器模型、Smali 实验室、指令执行动画、控制流图、Java-Smali 对照、指令速查表、语法结构）
- `src/components/smali/` — CodePane（Smali 代码高亮）、JavaPane（Java 高亮）、RegisterBoard（寄存器面板）
- `src/data/modules.ts` — 教学模块注册表
- `src/data/java-examples/` — Java↔Smali 对照示例（锚点用片段文本定位）
- `src/hooks/useAnimation.ts` — 动画控制 Hook（播放/暂停/步进）
- `src/types/index.ts` — 组件 props 与静态数据用的共享类型（引擎自己的类型在 `src/engine/types.ts`）

## 开发规范
- 所有面向用户的文本使用简体中文
- 新增教学模块时，在 `src/data/modules.ts` 注册，在 `src/pages/` 下创建页面，在 `src/App.tsx` 和 `src/components/layout/AppLayout.tsx` 的菜单里注册路由
- 示例代码数据放在 `src/data/` 下，保持页面组件与数据分离
- **新增或修改任何 Smali 示例后，必须跑 `npm run test:data`**：它会校验 invoke 是否有分派后缀、寄存器是否越界、引擎能否执行、对照锚点引用的片段是否存在
- 对照示例不要手写行号，用 `java: [...片段]` / `smali: [...片段]` 锚点，行号由程序计算
- 布局必须兼容移动端（390px 宽度），窄屏自动切换抽屉菜单
- D3 只用于控制流图；采用「静态层只画一次 + 高亮层单独更新」的模式，避免每次单步重绘导致闪烁
- `BrowserRouter` 的 basename 从 `import.meta.env.BASE_URL` 推导，与 `vite.config.ts` 的 `base` 保持自动同步
