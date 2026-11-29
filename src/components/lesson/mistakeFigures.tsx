import React from 'react';

const mono = "'JetBrains Mono', Menlo, Consolas, monospace";

/**
 * 「错误理解 vs 正确理解」的并排对照图。
 * 用户不必读文字——看两边画出来的东西不一样就懂了。
 * 每个误解都有专属的一对图。
 */

const C = {
  blue: '#1890ff',
  blueBg: '#e6f7ff',
  green: '#52c41a',
  greenBg: '#f6ffed',
  orange: '#fa8c16',
  orangeBg: '#fff7e6',
  purple: '#722ed1',
  purpleBg: '#f9f0ff',
  red: '#ff4d4f',
  redBg: '#fff1f0',
  gray: '#8c8c8c',
  grayBg: '#fafafa',
};

const W = 300;
const H = 126;

const Frame: React.FC<{ children: React.ReactNode; bg: string; border: string }> = ({ children, bg, border }) => (
  <svg
    viewBox={`0 0 ${W} ${H}`}
    style={{ width: '100%', height: 'auto', display: 'block', background: bg, borderRadius: 8, border: `1px solid ${border}` }}
  >
    {children}
  </svg>
);

/** ❌ v0/... 用灰盒 + 红叉 */
const WrongMark = ({ x = W - 22, y = 18 }: { x?: number; y?: number }) => (
  <g>
    <circle cx={x} cy={y} r={10} fill="#fff" stroke={C.red} strokeWidth={1.5} />
    <text x={x} y={y + 4} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.red}>✗</text>
  </g>
);

/** ✅ 绿勾 */
const RightMark = ({ x = W - 22, y = 18 }: { x?: number; y?: number }) => (
  <g>
    <circle cx={x} cy={y} r={10} fill="#fff" stroke={C.green} strokeWidth={1.5} />
    <text x={x} y={y + 4} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.green}>✓</text>
  </g>
);

// ---------- 误解 1：p0 是不是第一个参数 ----------
export const MistakeFigure1 = () => (
  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
    <Frame bg={C.redBg} border="#ffccc7">
      <WrongMark />
      <text x={12} y={20} fontSize={10.5} fill={C.red} fontWeight={600}>以为 p0 = 第一个参数 a</text>
      <rect x={12} y={40} width={196} height={26} rx={5} fill="#fff" stroke={C.red} strokeDasharray="3,2" />
      <text x={20} y={58} fontSize={10} fontFamily={mono} fill={C.red}>.method public f(int a)</text>
      <text x={12} y={74} fontSize={9} fill={C.gray}>↑ 没有 static</text>
      {[['p0', 'a?'], ['p1', 'b?']].map(([p, v], i) => (
        <g key={p}>
          <rect x={24 + i * 92} y={88} width={80} height={24} rx={5} fill="#fff" stroke={C.red} />
          <text x={64 + i * 92} y={104} textAnchor="middle" fontSize={10.5} fontFamily={mono} fill={C.red}>{p} = {v}</text>
        </g>
      ))}
    </Frame>
    <Frame bg={C.greenBg} border="#b7eb8f">
      <RightMark />
      <text x={12} y={20} fontSize={10.5} fill={C.green} fontWeight={600}>实际 p0 = this；参数从 p1 开始</text>
      <rect x={12} y={40} width={196} height={26} rx={5} fill="#fff" stroke={C.green} />
      <text x={20} y={58} fontSize={10} fontFamily={mono} fill={C.green}>.method public f(int a)</text>
      <text x={12} y={74} fontSize={9} fill={C.gray}>↑ 实例方法，p0 被 this 占</text>
      {[['p0', 'this'], ['p1', 'a']].map(([p, v], i) => (
        <g key={p}>
          <rect x={24 + i * 92} y={88} width={80} height={24} rx={5} fill="#fff" stroke={i === 0 ? C.purple : C.green} />
          <text x={64 + i * 92} y={104} textAnchor="middle" fontSize={10.5} fontFamily={mono} fill={i === 0 ? C.purple : C.green}>{p} = {v}</text>
        </g>
      ))}
    </Frame>
  </div>
);

// ---------- 误解 2：.locals 是不是总数 ----------
export const MistakeFigure2 = () => (
  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
    <Frame bg={C.redBg} border="#ffccc7">
      <WrongMark />
      <text x={12} y={20} fontSize={10.5} fill={C.red} fontWeight={600}>以为 .locals 2 = 总共 2 个</text>
      {[0, 1].map((i) => (
        <g key={i}>
          <rect x={12 + i * 60} y={70} width={52} height={28} rx={5} fill="#fff" stroke={C.red} />
          <text x={38 + i * 60} y={89} textAnchor="middle" fontSize={10.5} fontFamily={mono} fill={C.red}>v{i}</text>
        </g>
      ))}
      <text x={12} y={112} fontSize={9.5} fill={C.red}>只数出 2 个 → 后面 p0 找不到</text>
    </Frame>
    <Frame bg={C.greenBg} border="#b7eb8f">
      <RightMark />
      <text x={12} y={20} fontSize={10.5} fill={C.green} fontWeight={600}>其实是 .locals + 参数（共 4 个）</text>
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <rect x={12 + i * 54} y={70} width={46} height={28} rx={5} fill="#fff" stroke={i < 2 ? C.blue : C.green} />
          <text x={35 + i * 54} y={89} textAnchor="middle" fontSize={10.5} fontFamily={mono} fill={i < 2 ? C.blue : C.green}>v{i}</text>
        </g>
      ))}
      <text x={12} y={112} fontSize={9.5} fill={C.gray}>v0 v1 局部，v2 v3 是 p0 p1</text>
    </Frame>
  </div>
);

// ---------- 误解 3：invoke 是否自动保存返回值 ----------
export const MistakeFigure3 = () => (
  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
    <Frame bg={C.redBg} border="#ffccc7">
      <WrongMark />
      <text x={12} y={20} fontSize={10.5} fill={C.red} fontWeight={600}>以为调用完返回值就进寄存器了</text>
      <rect x={12} y={40} width={160} height={24} rx={5} fill="#fff" stroke={C.red} />
      <text x={20} y={57} fontSize={9.5} fontFamily={mono} fill={C.red}>{'invoke-virtual {p0}'}</text>
      <text x={12} y={90} fontSize={22} fill={C.red}>?</text>
      <text x={34} y={90} fontSize={10} fill={C.red}>返回值去哪了？没有任何寄存器记下它</text>
    </Frame>
    <Frame bg={C.greenBg} border="#b7eb8f">
      <RightMark />
      <text x={12} y={20} fontSize={10.5} fill={C.green} fontWeight={600}>其实必须紧跟 move-result</text>
      <rect x={12} y={36} width={160} height={22} rx={5} fill="#fff" stroke={C.purple} />
      <text x={20} y={52} fontSize={9} fontFamily={mono} fill={C.purple}>{'invoke-virtual {p0}'}</text>
      <rect x={12} y={64} width={120} height={22} rx={5} fill="#fff" stroke={C.red} />
      <text x={20} y={80} fontSize={9} fontFamily={mono} fill={C.red}>move-result v0</text>
      <text x={144} y={80} fontSize={13} fill={C.green}>✅</text>
      <text x={12} y={106} fontSize={9.5} fill={C.gray}>两行配对出现才完整</text>
    </Frame>
  </div>
);

// ---------- 误解 4：if 条件是否和 Java 一致 ----------
export const MistakeFigure4 = () => (
  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
    <Frame bg={C.redBg} border="#ffccc7">
      <WrongMark />
      <text x={12} y={20} fontSize={10.5} fill={C.red} fontWeight={600}>以为 if-le 就是 if (a ≤ b)</text>
      <text x={12} y={44} fontSize={10} fontFamily={mono} fill={C.red}>if-le p1, p2, :else</text>
      <text x={12} y={70} fontSize={12} fill={C.red}>a ≤ b → 走 then 分支？</text>
      <text x={12} y={98} fontSize={9.5} fill={C.red}>✗ 读起来跟 Java 完全对不上</text>
    </Frame>
    <Frame bg={C.greenBg} border="#b7eb8f">
      <RightMark />
      <text x={12} y={20} fontSize={10.5} fill={C.green} fontWeight={600}>其实条件是反的：a ≤ b 时「跳走」</text>
      <text x={12} y={44} fontSize={10} fontFamily={mono} fill={C.green}>if-le p1, p2, :else</text>
      <text x={12} y={70} fontSize={12} fill={C.orange}>原作者想要的是 a &gt; b</text>
      <text x={12} y={98} fontSize={9.5} fill={C.gray}>看到 if 时心里先取反一次</text>
    </Frame>
  </div>
);

// ---------- 误解 5：long 占几个寄存器 ----------
export const MistakeFigure5 = () => (
  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
    <Frame bg={C.redBg} border="#ffccc7">
      <WrongMark />
      <text x={12} y={20} fontSize={10.5} fill={C.red} fontWeight={600}>以为一个参数 = 一个寄存器</text>
      {[['p0', 'a'], ['p1', 'b']].map(([p, v], i) => (
        <g key={p}>
          <rect x={12 + i * 78} y={70} width={68} height={26} rx={5} fill="#fff" stroke={C.red} />
          <text x={46 + i * 78} y={88} textAnchor="middle" fontSize={10} fontFamily={mono} fill={C.red}>{p}={v}</text>
        </g>
      ))}
      <text x={12} y={112} fontSize={9.5} fill={C.red}>long 是 64 位，装不进一个格子</text>
    </Frame>
    <Frame bg={C.greenBg} border="#b7eb8f">
      <RightMark />
      <text x={12} y={20} fontSize={10.5} fill={C.green} fontWeight={600}>long 占两格：p0+p1、p2+p3</text>
      {[['p0', 'a 低'], ['p1', 'a 高'], ['p2', 'b 低'], ['p3', 'b 高']].map(([p, v], i) => (
        <g key={p}>
          <rect x={12 + i * 54} y={70} width={46} height={26} rx={5} fill="#fff" stroke={i < 2 ? C.purple : C.orange} />
          <text x={35 + i * 54} y={82} textAnchor="middle" fontSize={8.5} fontFamily={mono} fill={i < 2 ? C.purple : C.orange}>{p}</text>
          <text x={35 + i * 54} y={93} textAnchor="middle" fontSize={7.5} fill={C.gray}>{v}</text>
        </g>
      ))}
      <text x={12} y={112} fontSize={9.5} fill={C.gray}>编号因此整体后移一位</text>
    </Frame>
  </div>
);

// ---------- 误解 6：有没有大括号 ----------
export const MistakeFigure6 = () => (
  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
    <Frame bg={C.redBg} border="#ffccc7">
      <WrongMark />
      <text x={12} y={20} fontSize={10.5} fill={C.red} fontWeight={600}>以为靠 { } 划分代码块</text>
      <text x={12} y={44} fontSize={13} fontFamily={mono} fill={C.red}>{'{'}</text>
      <text x={28} y={56} fontSize={10} fontFamily={mono} fill={C.red}>  if (...) ...</text>
      <text x={12} y={74} fontSize={13} fontFamily={mono} fill={C.red}>{'}'}</text>
      <text x={12} y={104} fontSize={9.5} fill={C.red}>Smali 里根本没有大括号</text>
    </Frame>
    <Frame bg={C.greenBg} border="#b7eb8f">
      <RightMark />
      <text x={12} y={20} fontSize={10.5} fill={C.green} fontWeight={600}>其实靠「标签 + 跳转」</text>
      <text x={12} y={44} fontSize={9.5} fontFamily={mono} fill={C.green}>if-le p0, p1, :else</text>
      <text x={12} y={62} fontSize={9.5} fontFamily={mono} fill={C.gray}>  ...then 分支...</text>
      <text x={12} y={80} fontSize={9.5} fontFamily={mono} fill={C.purple}>:else</text>
      <text x={12} y={98} fontSize={9.5} fontFamily={mono} fill={C.gray}>  ...else 分支...</text>
    </Frame>
  </div>
);

// ---------- 误解 7：变量名还在吗 ----------
export const MistakeFigure7 = () => (
  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
    <Frame bg={C.redBg} border="#ffccc7">
      <WrongMark />
      <text x={12} y={20} fontSize={10.5} fill={C.red} fontWeight={600}>以为能看到 name、count</text>
      <rect x={12} y={42} width={130} height={24} rx={4} fill="#fff" stroke={C.red} />
      <text x={20} y={59} fontSize={10} fontFamily={mono} fill={C.red}>name, count, total</text>
      <text x={12} y={94} fontSize={12} fill={C.red}>名字被擦掉了 → 只剩编号</text>
    </Frame>
    <Frame bg={C.greenBg} border="#b7eb8f">
      <RightMark />
      <text x={12} y={20} fontSize={10.5} fill={C.green} fontWeight={600}>实际只剩寄存器编号</text>
      <rect x={12} y={42} width={130} height={24} rx={4} fill="#fff" stroke={C.green} />
      <text x={20} y={59} fontSize={10} fontFamily={mono} fill={C.green}>v0, v1, v2</text>
      <text x={12} y={94} fontSize={12} fill={C.gray}>编译时名字信息就已丢失</text>
    </Frame>
  </div>
);

// ---------- 误解 8：move 是不是交换 ----------
export const MistakeFigure8 = () => (
  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
    <Frame bg={C.redBg} border="#ffccc7">
      <WrongMark />
      <text x={12} y={20} fontSize={10.5} fill={C.red} fontWeight={600}>以为 move 是「交换」</text>
      <rect x={14} y={44} width={70} height={26} rx={5} fill="#fff" stroke={C.red} />
      <text x={49} y={62} textAnchor="middle" fontSize={10} fontFamily={mono} fill={C.red}>v1 = 7</text>
      <rect x={118} y={44} width={70} height={26} rx={5} fill="#fff" stroke={C.red} />
      <text x={153} y={62} textAnchor="middle" fontSize={10} fontFamily={mono} fill={C.red}>p0 = 3</text>
      <text x={76} y={95} fontSize={12} fill={C.red}>⇄ 互相换？</text>
    </Frame>
    <Frame bg={C.greenBg} border="#b7eb8f">
      <RightMark />
      <text x={12} y={20} fontSize={10.5} fill={C.green} fontWeight={600}>其实只是「复制」：源不变</text>
      <rect x={14} y={44} width={70} height={26} rx={5} fill="#fff" stroke={C.blue} />
      <text x={49} y={62} textAnchor="middle" fontSize={10} fontFamily={mono} fill={C.blue}>v1 = 3</text>
      <rect x={118} y={44} width={70} height={26} rx={5} fill="#fff" stroke={C.blue} />
      <text x={153} y={62} textAnchor="middle" fontSize={10} fontFamily={mono} fill={C.blue}>p0 = 3</text>
      <text x={76} y={95} fontSize={12} fill={C.green}>→ 复制</text>
    </Frame>
  </div>
);

const map: Record<string, React.ReactNode> = {
  m1: <MistakeFigure1 />,
  m2: <MistakeFigure2 />,
  m3: <MistakeFigure3 />,
  m4: <MistakeFigure4 />,
  m5: <MistakeFigure5 />,
  m6: <MistakeFigure6 />,
  m7: <MistakeFigure7 />,
  m8: <MistakeFigure8 />,
};

export const mistakeFigure = (id: string): React.ReactNode => map[id] ?? null;
