import React from 'react';

/**
 * 术语 / 指令的「图形化条目卡」。
 * 每条不再是一段文字，而是一眼能看懂的小示意图 + 一句话。
 * 纯 inline SVG，所有图共享统一的视觉语言（蓝=局部/v，绿=参数/静态，橙=注意，紫=方法/标签，红=危险）。
 */

const mono = "'JetBrains Mono', Menlo, Consolas, monospace";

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
  cyan: '#13c2c2',
  cyanBg: '#e6fffb',
};

/** 图框：统一尺寸，让网格排列整齐 */
export const MiniFig: React.FC<{
  w?: number;
  h?: number;
  children: React.ReactNode;
  /** 'card' 用于网格小卡（固定高度，避免被拉伸变形）；'fit' 用于正文大图（按容器宽度等比缩放） */
  fit?: 'card' | 'fit';
}> = ({ w = 260, h = 72, children, fit = 'card' }) => (
  <svg
    viewBox={`0 0 ${w} ${h}`}
    style={{
      width: '100%',
      height: fit === 'fit' ? 'auto' : h,
      maxWidth: fit === 'fit' ? w : undefined,
      display: 'block',
      margin: fit === 'fit' ? '0 auto' : undefined,
    }}
  >
    {children}
  </svg>
);

/** 带箭头的小线段 */
export const MiniArrow: React.FC<{
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color?: string;
  dashed?: boolean;
}> = ({ id, x1, y1, x2, y2, color = C.gray, dashed }) => (
  <g>
    <defs>
      <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
        <path d="M 0 0 L 10 5 L 0 10 z" fill={color} />
      </marker>
    </defs>
    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={1.8} strokeDasharray={dashed ? '4,3' : undefined} markerEnd={`url(#${id})`} />
  </g>
);

/** 小方块（寄存器 / 值） */
export const MiniBox: React.FC<{
  x: number;
  y: number;
  w?: number;
  h?: number;
  label: string;
  sub?: string;
  tone?: keyof typeof C;
  mono?: boolean;
  dashedBorder?: boolean;
}> = ({ x, y, w = 56, h = 30, label, sub, tone = 'blue', mono: isMono = true, dashedBorder }) => {
  const border = C[tone];
  const bg = C[`${tone}Bg` as keyof typeof C] as string;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={6} fill={bg} stroke={border} strokeWidth={1.5} strokeDasharray={dashedBorder ? '4,3' : undefined} />
      <text x={x + w / 2} y={y + (sub ? h / 2 - 1 : h / 2 + 4)} textAnchor="middle" fontSize={12} fontWeight={700} fill={border} fontFamily={isMono ? mono : undefined}>
        {label}
      </text>
      {sub && (
        <text x={x + w / 2} y={y + h / 2 + 11} textAnchor="middle" fontSize={9.5} fill={C.gray}>
          {sub}
        </text>
      )}
    </g>
  );
};

/** 一行说明文字 */
export const MiniLabel: React.FC<{
  x: number;
  y: number;
  text: string;
  color?: string;
  size?: number;
  anchor?: 'start' | 'middle' | 'end';
  bold?: boolean;
  mono?: boolean;
}> = ({ x, y, text, color = '#595959', size = 11, anchor = 'start', bold, mono: isMono }) => (
  <text x={x} y={y} textAnchor={anchor} fontSize={size} fill={color} fontWeight={bold ? 700 : 400} fontFamily={isMono ? mono : undefined}>
    {text}
  </text>
);

// ============================================================
// 术语专用的 17 个迷你图
// ============================================================

/** Smali：一堆 .method 文件堆叠 */
export const FigSmali = () => (
  <MiniFig>
    {[0, 1, 2].map((i) => (
      <g key={i}>
        <rect x={30 + i * 10} y={12 + i * 8} width={90} height={44} rx={5} fill="#fff" stroke={C.purple} strokeWidth={1.5} opacity={1 - i * 0.25} />
        {i === 0 && (
          <>
            <text x={75} y={30} textAnchor="middle" fontSize={9} fontFamily={mono} fill={C.purple}>.method</text>
            <text x={75} y={43} textAnchor="middle" fontSize={9} fontFamily={mono} fill={C.purple}>.end method</text>
          </>
        )}
      </g>
    ))}
    <MiniArrow id="t-smali" x1={140} y1={36} x2={196} y2={36} color={C.purple} />
    <MiniLabel x={202} y={34} text="文本" color={C.purple} bold size={12} />
    <MiniLabel x={202} y={48} text="人能读" size={10} color={C.gray} />
  </MiniFig>
);

/** Dalvik/ART：虚拟机 + 寄存器数组 */
export const FigDalvik = () => (
  <MiniFig>
    <rect x={16} y={10} width={110} height={52} rx={8} fill={C.blueBg} stroke={C.blue} strokeWidth={1.5} />
    <MiniLabel x={71} y={30} text="Dalvik 虚拟机" anchor="middle" color={C.blue} bold size={11} />
    {[0, 1, 2, 3].map((i) => (
      <rect key={i} x={26 + i * 24} y={40} width={20} height={14} rx={3} fill="#fff" stroke={C.blue} />
    ))}
    <MiniArrow id="t-dal" x1={132} y1={36} x2={186} y2={36} color={C.blue} />
    <MiniLabel x={192} y={34} text="用寄存器" color={C.blue} bold size={12} />
    <MiniLabel x={192} y={48} text="不是栈" size={10} color={C.gray} />
  </MiniFig>
);

/** DEX：二进制包 */
export const FigDex = () => (
  <MiniFig>
    <rect x={26} y={12} width={100} height={48} rx={6} fill={C.orangeBg} stroke={C.orange} strokeWidth={1.5} />
    <MiniLabel x={76} y={32} text="classes.dex" anchor="middle" color={C.orange} bold mono size={11} />
    <MiniLabel x={76} y={48} text="00 1A 02 03 …" anchor="middle" mono size={9} color={C.gray} />
    <MiniArrow id="t-dex" x1={132} y1={36} x2={186} y2={36} color={C.orange} />
    <MiniLabel x={192} y={34} text="二进制" color={C.orange} bold size={12} />
    <MiniLabel x={192} y={48} text="人看不懂" size={10} color={C.gray} />
  </MiniFig>
);

/** opcode：一条指令高亮第一个词 */
export const FigOpcode = () => (
  <MiniFig>
    <rect x={10} y={28} width={240} height={28} rx={5} fill="#fff" stroke="#e8e8e8" />
    <rect x={12} y={30} width={54} height={24} rx={4} fill={C.blueBg} />
    <MiniLabel x={39} y={46} text="add-int" anchor="middle" color={C.blue} bold mono size={11} />
    <MiniLabel x={72} y={46} text="v0, v1, v2" mono size={11} color={C.gray} />
    <MiniLabel x={10} y={22} text="↑ 第一个单词 = 要做什么" size={10} color={C.gray} />
  </MiniFig>
);

/** 寄存器：一排格子 */
export const FigRegister = () => (
  <MiniFig>
    {[0, 1, 2, 3].map((i) => (
      <MiniBox key={i} x={12 + i * 62} y={18} w={54} label={`v${i}`} tone={i === 0 ? 'blue' : 'gray'} />
    ))}
    <MiniLabel x={12} y={66} text="每个方法有一组格子，值都存在里面" size={10} color={C.gray} />
  </MiniFig>
);

/** v/p 别名：同一格子两个标签 */
export const FigVp = () => (
  <MiniFig>
    <MiniBox x={20} y={14} label="v0" sub="局部" tone="blue" w={64} h={38} />
    <MiniBox x={100} y={14} label="v1" sub="= p0" tone="green" w={64} h={38} />
    <MiniBox x={180} y={14} label="v2" sub="= p1" tone="green" w={64} h={38} />
    <MiniLabel x={10} y={68} text="p 不是新格子，只是参数区的另一个编号" size={10} color={C.gray} />
  </MiniFig>
);

/** .locals：局部数 + 参数数 = 总数 */
export const FigLocals = () => (
  <MiniFig>
    <MiniBox x={14} y={12} w={72} h={32} label=".locals 2" tone="blue" mono />
    <MiniLabel x={100} y={32} text="+" color={C.gray} size={14} bold />
    <MiniBox x={118} y={12} w={72} h={32} label="参数 2" tone="green" mono={false} />
    <MiniLabel x={204} y={32} text="=" color={C.gray} size={14} bold />
    <MiniBox x={222} y={12} w={32} h={32} label="4" tone="purple" mono />
    <MiniLabel x={14} y={66} text="总数 = 局部 + 参数（实例方法参数里还有 this）" size={10} color={C.gray} />
  </MiniFig>
);

/** 类型描述符：I → int */
export const FigDescriptor = () => (
  <MiniFig>
    <MiniBox x={26} y={14} w={48} h={38} label="I" tone="cyan" />
    <MiniArrow id="t-desc" x1={80} y1={33} x2={132} y2={33} color={C.cyan} />
    <MiniBox x={138} y={14} w={62} h={38} label="int" tone="blue" mono={false} />
    <MiniLabel x={26} y={68} text="J=long  D=double  L…;=类  [ =数组" size={9.5} color={C.gray} />
  </MiniFig>
);

/** .method：方法包裹 */
export const FigMethod = () => (
  <MiniFig>
    <rect x={10} y={10} width={240} height={52} rx={6} fill="#fff" stroke={C.orange} strokeWidth={1.5} />
    <MiniLabel x={22} y={28} text=".method …" mono color={C.orange} bold size={11} />
    <MiniLabel x={22} y={42} text="  指令体" mono size={10} color={C.purple} />
    <MiniLabel x={22} y={56} text=".end method" mono color={C.orange} bold size={11} />
  </MiniFig>
);

/** 标签：冒号 + 跳转汇入 */
export const FigLabel = () => (
  <MiniFig>
    <MiniLabel x={12} y={30} text="if-le …, :cond_0" mono size={11} color={C.green} />
    <MiniLabel x={12} y={52} text=":cond_0" mono bold size={12} color={C.purple} />
    <MiniArrow id="t-lab" x1={120} y1={34} x2={60} y2={44} color={C.green} dashed />
    <MiniLabel x={130} y={40} text="跳到这里" size={10} color={C.gray} />
  </MiniFig>
);

/** invoke：参数列表 */
export const FigInvoke = () => (
  <MiniFig>
    <MiniLabel x={10} y={22} text="invoke-virtual {v0, v1}" mono size={11} color={C.purple} />
    <MiniLabel x={10} y={40} text="第 0 个 = 接收者对象" size={10} color={C.blue} />
    <MiniLabel x={10} y={56} text="后面 = 真正的参数" size={10} color={C.green} />
  </MiniFig>
);

/** move-result：必须紧跟 */
export const FigMoveResult = () => (
  <MiniFig>
    <MiniBox x={8} y={16} w={92} h={30} label="invoke" tone="purple" />
    <MiniBox x={108} y={16} w={104} h={30} label="move-result" tone="red" />
    <MiniArrow id="t-mr" x1={60} y1={48} x2={160} y2={48} color={C.red} />
    <MiniLabel x={110} y={62} text="返回值靠它取回" size={10} color={C.red} bold />
  </MiniFig>
);

/** 字段引用：L类;->字段:类型 */
export const FigField = () => (
  <MiniFig>
    <MiniLabel x={10} y={24} text="LPerson;->name:Ljava/lang/String;" mono size={10} color={C.orange} />
    <rect x={10} y={30} width={74} height={20} rx={3} fill={C.orangeBg} />
    <MiniLabel x={47} y={44} text="类" anchor="middle" size={9.5} color={C.orange} />
    <MiniLabel x={88} y={44} text="字段名" size={9.5} color={C.blue} />
    <MiniLabel x={140} y={44} text="字段类型" size={9.5} color={C.cyan} />
    <MiniLabel x={10} y={66} text="写法和读法一样：L类;->字段:类型" size={9.5} color={C.gray} />
  </MiniFig>
);

/** 访问标志：static 决定 p0 */
export const FigAccessFlags = () => (
  <MiniFig>
    <MiniBox x={8} y={10} w={112} h={26} label="static" tone="green" mono />
    <MiniLabel x={8} y={48} text="p0 = 第一个参数" size={10} color={C.green} />
    <MiniBox x={138} y={10} w={112} h={26} label="无 static" tone="blue" mono={false} />
    <MiniLabel x={138} y={48} text="p0 = this" size={10} color={C.blue} />
  </MiniFig>
);

/** 指令后缀：/4 vs /wide */
export const FigSuffix = () => (
  <MiniFig>
    <MiniBox x={8} y={12} w={90} h={30} label="const/4" tone="green" mono />
    <MiniLabel x={8} y={58} text="小常数 -8..7" size={9.5} color={C.gray} />
    <MiniBox x={110} y={12} w={104} h={30} label="const-wide" tone="purple" mono />
    <MiniLabel x={110} y={58} text="64 位，占两格" size={9.5} color={C.purple} />
  </MiniFig>
);

/** 宽类型：long 占两格 */
export const FigWide = () => (
  <MiniFig>
    <MiniBox x={10} y={14} w={50} h={30} label="v0" sub="低" tone="orange" />
    <MiniBox x={64} y={14} w={50} h={30} label="v1" sub="高" tone="orange" dashedBorder />
    <MiniLabel x={126} y={26} text="long a" size={11} color={C.orange} bold />
    <MiniLabel x={126} y={40} text="= 两个格子" size={10} color={C.gray} />
    <MiniLabel x={10} y={62} text="所以后面的参数编号会跳一位" size={10} color={C.gray} />
  </MiniFig>
);

/** throw：方法中断 */
export const FigThrow = () => (
  <MiniFig>
    <MiniLabel x={10} y={26} text="throw v0" mono bold size={13} color={C.red} />
    <MiniArrow id="t-throw" x1={90} y1={22} x2={150} y2={22} color={C.red} />
    <MiniLabel x={156} y={26} text="方法立刻结束" size={10} color={C.red} />
    <MiniLabel x={10} y={54} text="不会继续执行后面的指令" size={10} color={C.gray} />
  </MiniFig>
);

/** 按 key 取图 */
export const termFigure = (key: string): React.ReactNode => {
  const map: Record<string, React.ReactNode> = {
    smali: <FigSmali />,
    dalvik: <FigDalvik />,
    dex: <FigDex />,
    opcode: <FigOpcode />,
    register: <FigRegister />,
    'v-p': <FigVp />,
    locals: <FigLocals />,
    descriptor: <FigDescriptor />,
    'method-directive': <FigMethod />,
    label: <FigLabel />,
    invoke: <FigInvoke />,
    'move-result': <FigMoveResult />,
    field: <FigField />,
    'access-flags': <FigAccessFlags />,
    suffix: <FigSuffix />,
    wide: <FigWide />,
    throw: <FigThrow />,
  };
  return map[key] ?? null;
};

// ============================================================
// 指令速查表专用：按指令类别给一个迷你图
// ============================================================
export const instructionFamilyFigure = (opcode: string, category: string): React.ReactNode => {
  const op = opcode.split(' ')[0].toLowerCase();

  // 移动
  if (category === 'move') {
    return (
      <MiniFig w={200} h={48}>
        <MiniBox x={6} y={9} w={52} h={28} label="vB" tone="blue" />
        <MiniArrow id={`mv-${op}`} x1={62} y1={23} x2={102} y2={23} color={C.blue} />
        <MiniBox x={108} y={9} w={52} h={28} label="vA" tone="blue" />
        <MiniLabel x={6} y={46} text="复制（源不变）" size={9} color={C.gray} />
      </MiniFig>
    );
  }
  // 常量
  if (category === 'const') {
    const isString = op.includes('string');
    const isClass = op.includes('class');
    return (
      <MiniFig w={200} h={48}>
        <MiniBox x={6} y={9} w={76} h={28} label={isString ? '"常量"' : isClass ? 'type@' : '0x1F'} tone="green" />
        <MiniArrow id={`cst-${op}`} x1={86} y1={23} x2={118} y2={23} color={C.green} />
        <MiniBox x={124} y={9} w={44} h={28} label="vA" tone="green" />
      </MiniFig>
    );
  }
  // 算术
  if (category === 'arithmetic' || category === 'logic') {
    const symbol = op.includes('add') ? '+' : op.includes('sub') ? '−' : op.includes('mul') ? '×' : op.includes('div') ? '÷' : op.includes('and') ? '&' : op.includes('or') ? '|' : op.includes('xor') ? '^' : op.includes('shl') ? '«' : op.includes('shr') ? '»' : 'op';
    return (
      <MiniFig w={200} h={48}>
        <MiniBox x={4} y={10} w={38} h={26} label="vB" tone="cyan" />
        <MiniLabel x={48} y={28} text={symbol} anchor="middle" size={15} color={C.cyan} bold />
        <MiniBox x={56} y={10} w={38} h={26} label="vC" tone="cyan" />
        <MiniArrow id={`ar-${op}`} x1={98} y1={23} x2={126} y2={23} color={C.cyan} />
        <MiniBox x={132} y={10} w={38} h={26} label="vA" tone="cyan" />
      </MiniFig>
    );
  }
  // 比较
  if (category === 'compare') {
    return (
      <MiniFig w={200} h={48}>
        <MiniBox x={4} y={10} w={38} h={26} label="vB" tone="orange" />
        <MiniLabel x={48} y={28} text="vs" anchor="middle" size={11} color={C.orange} />
        <MiniBox x={56} y={10} w={38} h={26} label="vC" tone="orange" />
        <MiniArrow id={`cmp-${op}`} x1={98} y1={23} x2={126} y2={23} color={C.orange} />
        <MiniBox x={132} y={10} w={56} h={26} label="-1/0/1" tone="orange" />
      </MiniFig>
    );
  }
  // 分支
  if (category === 'branch') {
    return (
      <MiniFig w={200} h={48}>
        <MiniLabel x={6} y={22} text="条件成立？" size={10} color={C.orange} />
        <MiniArrow id={`br-${op}`} x1={74} y1={18} x2={104} y2={18} color={C.green} />
        <MiniLabel x={110} y={21} text="yes → :标签" size={9.5} color={C.green} />
        <MiniArrow id={`br2-${op}`} x1={74} y1={34} x2={104} y2={34} color={C.red} dashed />
        <MiniLabel x={110} y={37} text="no → 下一条" size={9.5} color={C.red} />
      </MiniFig>
    );
  }
  // 跳转
  if (category === 'goto') {
    return (
      <MiniFig w={200} h={48}>
        <MiniLabel x={6} y={16} text="当前" size={9.5} color={C.gray} />
        <path d="M 40 22 Q 100 -2 160 22" fill="none" stroke={C.purple} strokeWidth={1.8} />
        <MiniArrow id={`gt-${op}`} x1={150} y1={16} x2={162} y2={22} color={C.purple} />
        <MiniLabel x={6} y={44} text="无条件跳回 :标签" size={9.5} color={C.purple} />
      </MiniFig>
    );
  }
  // 调用
  if (category === 'invoke') {
    return (
      <MiniFig w={200} h={48}>
        <MiniBox x={4} y={9} w={40} h={26} label="obj" tone="purple" />
        <MiniLabel x={48} y={26} text=".方法(参数)" size={9.5} color={C.purple} />
        <MiniArrow id={`iv-${op}`} x1={112} y1={22} x2={142} y2={22} color={C.red} />
        <MiniLabel x={146} y={25} text="+move-result" size={9} color={C.red} />
      </MiniFig>
    );
  }
  // 字段
  if (category === 'field') {
    const isStatic = op.startsWith('s');
    return (
      <MiniFig w={200} h={48}>
        {!isStatic && <MiniBox x={4} y={11} w={44} h={26} label="obj" tone="orange" />}
        <MiniLabel x={isStatic ? 6 : 54} y={19} text="L类;->字段" size={9.5} color={C.orange} mono />
        <MiniLabel x={isStatic ? 6 : 54} y={33} text={op.includes('get') ? '读出来 → 寄存器' : '寄存器 → 写进去'} size={9} color={C.gray} />
      </MiniFig>
    );
  }
  // 数组
  if (category === 'array') {
    const isPut = op.includes('aput') || op.includes('fill');
    return (
      <MiniFig w={200} h={48}>
        {[0, 1, 2].map((i) => (
          <rect key={i} x={8 + i * 30} y={14} width={26} height={20} rx={3} fill={i === 1 ? C.blueBg : '#fff'} stroke={i === 1 ? C.blue : '#d9d9d9'} />
        ))}
        <MiniLabel x={100} y={26} text={isPut ? 'vA 写进 [vC]' : 'vA ← [vC]'} size={9.5} color={C.blue} />
      </MiniFig>
    );
  }
  // 对象
  if (category === 'object') {
    return (
      <MiniFig w={200} h={48}>
        <rect x={8} y={12} width={60} height={24} rx={5} fill={C.blueBg} stroke={C.blue} />
        <MiniLabel x={38} y={28} text="new" anchor="middle" size={10} color={C.blue} bold />
        <MiniArrow id={`ob-${op}`} x1={72} y1={24} x2={100} y2={24} color={C.blue} />
        <MiniLabel x={104} y={21} text="<init> 初始化" size={9} color={C.gray} />
        <MiniLabel x={104} y={34} text="两步才能用" size={9} color={C.gray} />
      </MiniFig>
    );
  }
  // 类型转换
  if (category === 'conversion') {
    return (
      <MiniFig w={200} h={48}>
        <MiniBox x={6} y={11} w={50} h={26} label="源类型" tone="cyan" mono={false} />
        <MiniArrow id={`cv-${op}`} x1={60} y1={24} x2={100} y2={24} color={C.cyan} />
        <MiniBox x={106} y={11} w={56} h={26} label="目标类型" tone="cyan" mono={false} />
      </MiniFig>
    );
  }
  // 返回
  if (category === 'return') {
    return (
      <MiniFig w={200} h={48}>
        <MiniBox x={6} y={11} w={62} h={26} label="返回值" tone="red" mono={false} />
        <MiniArrow id={`rt-${op}`} x1={72} y1={24} x2={108} y2={24} color={C.red} />
        <MiniLabel x={114} y={27} text="方法结束" size={10} color={C.red} />
      </MiniFig>
    );
  }
  return null;
};

export { C as FIG_COLORS, mono as FIG_MONO };

// ============================================================
// 自测题解析配图
// ============================================================

/** 寄存器总数：显示格子 + 参数标注 */
export const QuizRegisterLayout: React.FC<{ locals: number; params: string[]; isStatic: boolean }> = ({ locals, params, isStatic }) => {
  const cells: Array<{ name: string; sub: string; tone: 'blue' | 'green' }> = [];
  for (let i = 0; i < locals; i++) cells.push({ name: `v${i}`, sub: '局部', tone: 'blue' });
  let pIdx = 0;
  if (!isStatic) {
    cells.push({ name: `v${locals}`, sub: 'this(p0)', tone: 'green' });
    pIdx = 1;
  }
  params.forEach((p, i) => {
    cells.push({ name: `v${locals + pIdx}`, sub: `${p}(p${pIdx})`, tone: 'green' });
    pIdx += 1;
    void i;
  });
  return (
    <MiniFig w={Math.max(280, cells.length * 74 + 20)} h={74}>
      {cells.map((c, i) => (
        <MiniBox key={i} x={8 + i * 72} y={6} w={66} h={46} label={c.name} sub={c.sub} tone={c.tone} />
      ))}
      <MiniLabel x={8} y={68} text={`共 ${cells.length} 个寄存器`} size={9.5} color={C.gray} />
    </MiniFig>
  );
};

/** invoke 之后必须 move-result */
export const QuizInvokeFlow: React.FC = () => (
  <MiniFig w={330} h={72}>
    <MiniBox x={4} y={8} w={90} h={28} label="invoke" tone="purple" />
    <MiniLabel x={98} y={26} text="→" size={12} color={C.gray} />
    <MiniBox x={116} y={8} w={110} h={28} label="move-result" tone="red" />
    <MiniLabel x={4} y={54} text="漏掉 → 返回值悬空丢失" size={10} color={C.red} bold />
    <MiniLabel x={4} y={68} text="返回对象用 -object 后缀" size={9.5} color={C.gray} />
  </MiniFig>
);

/** if 条件取反 */
export const QuizReverseIf: React.FC = () => (
  <MiniFig w={300} h={62}>
    <MiniLabel x={4} y={14} text="Java:  if (a > b)" size={10} color={C.blue} mono />
    <MiniLabel x={4} y={32} text="Smali: if-le (a <= b) → 跳 else" size={10} color={C.orange} mono />
    <MiniLabel x={4} y={52} text="看到 if，心里先取反一次" size={9.5} color={C.red} bold />
  </MiniFig>
);

/** long 占两格 */
export const QuizLongTwo: React.FC = () => (
  <MiniFig w={300} h={56}>
    <MiniBox x={4} y={6} w={46} h={24} label="p0" sub="低" tone="orange" />
    <MiniBox x={54} y={6} w={46} h={24} label="p1" sub="高" tone="orange" dashedBorder />
    <MiniLabel x={106} y={22} text="= long a" size={9.5} color={C.orange} />
    <MiniBox x={170} y={6} w={46} h={24} label="p2" sub="低" tone="orange" />
    <MiniBox x={220} y={6} w={46} h={24} label="p3" sub="高" tone="orange" dashedBorder />
    <MiniLabel x={106} y={46} text="= long b（第二个参数从 p2 开始）" size={9} color={C.gray} />
  </MiniFig>
);

/** 类型描述符 */
export const QuizDescriptor: React.FC = () => (
  <MiniFig w={300} h={42}>
    {[['I', 'int', C.cyan], ['Z', 'boolean', C.cyan], ['J', 'long', C.orange], ['V', 'void', C.gray]].map(([d, j, c], i) => (
      <g key={d as string}>
        <rect x={4 + i * 74} y={6} width={68} height={30} rx={5} fill="#fff" stroke={c as string} />
        <text x={38 + i * 74} y={27} textAnchor="middle" fontSize={10} fill={c as string} fontWeight={700}>{d} = {j}</text>
      </g>
    ))}
  </MiniFig>
);

export const mapQuizFigure = { QuizRegisterLayout, QuizInvokeFlow, QuizReverseIf, QuizLongTwo, QuizDescriptor };

/** 返回类型 → 该用哪个 move-result 变体（一张对照图替代表格） */
export const ReturnTypeFigure: React.FC = () => {
  const rows = [
    { ret: 'V (void)', suffix: '不需要 move-result', c: C.gray, bg: C.grayBg },
    { ret: 'I / Z / B / S / C', suffix: 'move-result', c: C.blue, bg: C.blueBg },
    { ret: 'L…; （对象）', suffix: 'move-result-object', c: C.purple, bg: C.purpleBg },
    { ret: 'J / D （64 位）', suffix: 'move-result-wide', c: C.orange, bg: C.orangeBg },
  ];
  return (
    <MiniFig w={420} h={132} fit="fit">
      {rows.map((r, i) => {
        const y = 6 + i * 31;
        return (
          <g key={r.ret}>
            <rect x={4} y={y} width={140} height={26} rx={5} fill={r.bg} stroke={r.c} strokeWidth={1.2} />
            <text x={74} y={y + 17} textAnchor="middle" fontSize={10} fontFamily={mono} fill={r.c}>{r.ret}</text>
            <line x1={148} y1={y + 13} x2={172} y2={y + 13} stroke={r.c} strokeWidth={1.5} />
            <polygon points={`176,${y + 8} 184,${y + 13} 176,${y + 18}`} fill={r.c} />
            <text x={190} y={y + 17} fontSize={10.5} fontFamily={mono} fill={r.c} fontWeight={600}>{r.suffix}</text>
          </g>
        );
      })}
    </MiniFig>
  );
};

/** 五种 invoke 分派方式：一张矩阵图，不用逐个点 */
export const InvokeKindsFigure: React.FC = () => {
  const kinds = [
    { k: 'invoke-virtual', how: '按对象真实类型找方法', when: 'obj.method()', java: 'sb.append(x)', c: '#722ed1', bg: '#f9f0ff' },
    { k: 'invoke-direct', how: '编译期确定目标，不查表', when: '构造函数 / private', java: 'new Foo()', c: '#eb2f96', bg: '#fff0f6' },
    { k: 'invoke-static', how: '不需要对象', when: '签名带 static', java: 'Math.max()', c: '#1890ff', bg: '#e6f7ff' },
    { k: 'invoke-super', how: '调父类实现', when: 'super.foo()', java: 'super.foo()', c: '#13c2c2', bg: '#e6fffb' },
    { k: 'invoke-interface', how: '按接口分派', when: '变量类型是接口', java: 'list.add(x)', c: '#fa8c16', bg: '#fff7e6' },
  ];
  return (
    <MiniFig w={460} h={168} fit="fit">
      <MiniLabel x={4} y={12} text="名字后半部分 = 「怎么找到这个方法」" size={10} color={C.gray} />
      {kinds.map((k, i) => {
        const y = 20 + i * 29;
        return (
          <g key={k.k}>
            <rect x={4} y={y} width={452} height={25} rx={5} fill={k.bg} stroke={k.c} strokeWidth={1.1} />
            <text x={12} y={y + 16} fontSize={9.5} fontFamily={mono} fill={k.c} fontWeight={700}>{k.k}</text>
            <text x={118} y={y + 16} fontSize={9.5} fill="#262626">{k.how}</text>
            <text x={270} y={y + 16} fontSize={9} fill={C.gray}>{k.when}</text>
            <text x={372} y={y + 16} fontSize={9} fontFamily={mono} fill={k.c}>{k.java}</text>
          </g>
        );
      })}
      <MiniLabel x={4} y={166} text="颜色最深的 invoke-virtual 用得最多" size={9} color={C.gray} />
    </MiniFig>
  );
};

/** 常用 directive 速览图：按"作用层"分组，替代 13 行文字表格 */
export const DirectivesFigure: React.FC = () => {
  const groups = [
    {
      title: '声明类 / 文件',
      c: '#8c8c8c',
      items: ['.class 类名', '.super 父类', '.source 文件名', '.implements 接口'],
    },
    {
      title: '成员声明',
      c: '#eb2f96',
      items: ['.field 字段', '.method 开始', '.end method 结束', '.annotation 注解'],
    },
    {
      title: '寄存器 / 调试',
      c: '#52c41a',
      items: ['.locals 局部数', '.registers 总数', '.param 参数名', '.line 行号'],
    },
    {
      title: '异常处理',
      c: '#fa8c16',
      items: ['.catch 捕获区', '.prologue 序言'],
    },
  ];
  return (
    <MiniFig w={500} h={150} fit="fit">
      {groups.map((g, i) => {
        const y = 4 + i * 37;
        return (
          <g key={g.title}>
            <rect x={2} y={y} width={104} height={30} rx={5} fill={g.c} opacity={0.12} />
            <text x={54} y={y + 19} textAnchor="middle" fontSize={9} fontWeight={700} fill={g.c}>{g.title}</text>
            {g.items.map((it, j) => {
              const col = j < 2 ? 0 : 1;
              const row = j < 2 ? j : j - 2;
              const x = 114 + col * 192;
              const yy = y + row * 15;
              return (
                <text key={it} x={x} y={yy + 10} fontSize={8.5} fontFamily={mono} fill="#595959">{it}</text>
              );
            })}
          </g>
        );
      })}
    </MiniFig>
  );
};
