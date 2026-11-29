import React from 'react';

/**
 * 一套轻量 SVG 图示组件：纯 React + inline SVG，不依赖 D3。
 * 目标：把抽象概念画成「一眼看懂」的图，替代大段文字描述。
 */

const mono = "'JetBrains Mono', Menlo, Consolas, monospace";

/** 图框：统一留白、自适应宽度、可选图注 */
export const Figure: React.FC<{
  width?: number;
  height: number;
  caption?: string;
  children: React.ReactNode;
}> = ({ width = 640, height, caption, children }) => (
  <figure style={{ margin: '16px 0', textAlign: 'center' }}>
    <div style={{ background: '#fbfcfe', border: '1px solid #eef0f4', borderRadius: 10, padding: 8, overflowX: 'auto' }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', maxWidth: width, height: 'auto', display: 'block', margin: '0 auto' }}
      >
        {children}
      </svg>
    </div>
    {caption && <figcaption style={{ marginTop: 6, fontSize: 12.5, color: '#8c8c8c', lineHeight: 1.6 }}>{caption}</figcaption>}
  </figure>
);

/** 箭头 marker 定义 */
const Marker: React.FC<{ id: string; color: string }> = ({ id, color }) => (
  <defs>
    <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M 0 0 L 10 5 L 0 10 z" fill={color} />
    </marker>
  </defs>
);

// ============================================================
// ① 三层演化：Java → class → dex → Smali
// ============================================================
export const PipelineFigure: React.FC = () => {
  const items = [
    { t: 'Java 源码', lines: ['public int add(a, b) {', '  return a + b;', '}'], c: '#1890ff', bg: '#e6f7ff' },
    { t: 'class 字节码', lines: ['iload_1', 'iload_2', 'iadd', 'ireturn'], c: '#52c41a', bg: '#f6ffed' },
    { t: 'dex 二进制', lines: ['00 1A 02 03', '7E 00 0C', '…'], c: '#fa8c16', bg: '#fff7e6' },
    { t: 'Smali 文本', lines: ['add-int v0, p1, p2', 'return v0'], c: '#722ed1', bg: '#f9f0ff' },
  ];
  return (
    <Figure width={700} height={205} caption="越往右越接近「机器」：变量名消失、类型变成符号、表达式被拆成单步指令。Smali 是这几层中最接近人的。">
      <Marker id="pl-ar" color="#bfbfbf" />
      {items.map((it, i) => {
        const x = 8 + i * 174;
        return (
          <g key={it.t}>
            <rect x={x} y={34} width={148} height={120} rx={10} fill={it.bg} stroke={it.c} strokeWidth={2} />
            <text x={x + 74} y={56} textAnchor="middle" fontSize={13} fontWeight={700} fill={it.c}>
              {i + 1}. {it.t}
            </text>
            {it.lines.map((ln, j) => (
              <text key={j} x={x + 74} y={78 + j * 15} textAnchor="middle" fontFamily={mono} fontSize={10} fill="#595959">
                {ln}
              </text>
            ))}
            {i < items.length - 1 && (
              <line x1={x + 150} y1={94} x2={x + 168} y2={94} stroke="#bfbfbf" strokeWidth={2} markerEnd="url(#pl-ar)" />
            )}
          </g>
        );
      })}
      <text x={350} y={186} textAnchor="middle" fontSize={11.5} fill="#8c8c8c">
        编译 → 打包 → 用 apktool 反编译：越往右，人能读懂的信息越少
      </text>
    </Figure>
  );
};

// ============================================================
// ② 寄存器格子图：v / p 别名关系
// ============================================================
export const RegisterGridFigure: React.FC<{
  locals: number;
  params: Array<{ label: string; wide?: boolean }>;
  isStatic: boolean;
  caption?: string;
}> = ({ locals, params, isStatic, caption }) => {
  const cells: Array<{ v: number; kind: 'local' | 'param' | 'high'; label: string; pIndex?: number; color: string }> = [];
  for (let i = 0; i < locals; i++) cells.push({ v: i, kind: 'local', label: `局部 ${i}`, color: '#1890ff' });

  let p = 0;
  if (!isStatic) {
    cells.push({ v: locals + p, kind: 'param', label: 'this', pIndex: p, color: '#52c41a' });
    p += 1;
  }
  params.forEach((pr) => {
    cells.push({ v: locals + p, kind: 'param', label: pr.label, pIndex: p, color: '#52c41a' });
    if (pr.wide) {
      p += 1;
      cells.push({ v: locals + p, kind: 'high', label: '高 32 位', pIndex: p, color: '#d9d9d9' });
    }
    p += 1;
  });

  const boxW = 76;
  const gap = 8;
  const width = Math.max(420, cells.length * (boxW + gap) + 40);

  return (
    <Figure width={width} height={200} caption={caption}>
      <Marker id="rg-ar" color="#fa8c16" />
      <text x={20} y={26} fontSize={11.5} fill="#1890ff">■ 局部变量</text>
      <text x={110} y={26} fontSize={11.5} fill="#52c41a">■ 参数寄存器</text>
      {cells.some((c) => c.kind === 'high') && (
        <text x={250} y={26} fontSize={11.5} fill="#8c8c8c">┅ long/double 的第二格</text>
      )}

      {cells.map((c, i) => {
        const x = 20 + i * (boxW + gap);
        const fill = c.kind === 'high' ? '#fafafa' : c.kind === 'param' ? '#f6ffed' : '#e6f7ff';
        return (
          <g key={i}>
            <rect
              x={x}
              y={58}
              width={boxW}
              height={62}
              rx={8}
              fill={fill}
              stroke={c.color}
              strokeWidth={2}
              strokeDasharray={c.kind === 'high' ? '4,3' : undefined}
            />
            <text x={x + boxW / 2} y={80} textAnchor="middle" fontSize={13} fontWeight={700} fill={c.kind === 'high' ? '#8c8c8c' : c.color}>
              v{c.v}
            </text>
            <text x={x + boxW / 2} y={99} textAnchor="middle" fontSize={10} fill="#595959" fontFamily={mono}>
              {c.label}
            </text>
            {c.pIndex !== undefined && (
              <g>
                <text x={x + boxW / 2} y={152} textAnchor="middle" fontSize={12} fontWeight={700} fill="#fa8c16">
                  p{c.pIndex}
                </text>
                <line
                  x1={x + boxW / 2}
                  y1={122}
                  x2={x + boxW / 2}
                  y2={138}
                  stroke="#fa8c16"
                  strokeWidth={1.5}
                  markerEnd="url(#rg-ar)"
                />
              </g>
            )}
          </g>
        );
      })}
      <text x={20} y={182} fontSize={11} fill="#8c8c8c">
        同一个格子两个名字：pN 就是 v(locals + N)，例如 .locals {locals} 时 p0 = v{locals}
      </text>
    </Figure>
  );
};

// ============================================================
// ③ 指令三步拆解图（用于"三步读法"课）
// ============================================================
export const DecodeFigure: React.FC<{
  instruction: string;
  pieces: Array<{ text: string; kind: 'action' | 'type' | 'operand' | 'label' }>;
  translation: string;
}> = ({ instruction, pieces, translation }) => {
  // 等宽字体下 1 个字符约 9.6px（15px 字号）。逐段累加计算边界，
  // 用「每组一个高亮块」而不是逐字着色，避免斜杠、短横造成视觉重叠。
  const charW = 9.6;
  const startX = 40;
  const boxH = 34;
  const boxY = 44;

  const groups: Array<{ text: string; kind: string; x: number; w: number }> = [];
  let cursor = 0;
  pieces.forEach((p) => {
    const w = p.text.length * charW;
    groups.push({ text: p.text, kind: p.kind, x: startX + cursor * charW, w });
    cursor += p.text.length;
  });

  const colorOf = (k: string) =>
    k === 'action' ? '#1890ff' : k === 'type' ? '#13c2c2' : k === 'label' ? '#722ed1' : '#fa541c';
  const labelOf = (k: string) =>
    k === 'action' ? '动作' : k === 'type' ? '类型 / 变体' : k === 'label' ? '跳转目标' : '操作数';

  return (
    <Figure width={780} height={205} caption="把指令名当单词拆开：动作 + 类型 + 操作数。拆开之后，任何一条陌生指令都能读个大概。">
      <title>{instruction}</title>
      <text x={startX} y={28} fontSize={11} fill="#8c8c8c">原始指令（分段着色的就是下面三个标签对应的部分）</text>

      {/* 指令本体：底色分段块 + 文字；标签直接写在下方，不用框，避免挤压 */}
      {groups.map((g, i) => {
        const c = colorOf(g.kind);
        return (
          <g key={i}>
            <rect x={g.x - 2} y={boxY} width={g.w + 4} height={boxH} rx={5} fill={c} opacity={0.12} />
            <text x={g.x + g.w / 2} y={boxY + 22} textAnchor="middle" fontFamily={mono} fontSize={15} fontWeight={700} fill={c}>
              {g.text}
            </text>
            <line x1={g.x + g.w / 2} y1={boxY + boxH} x2={g.x + g.w / 2} y2={boxY + boxH + 14} stroke={c} strokeWidth={1.5} />
            <text x={g.x + g.w / 2} y={boxY + boxH + 30} textAnchor="middle" fontSize={11.5} fill={c} fontWeight={600}>
              {labelOf(g.kind)}
            </text>
          </g>
        );
      })}

      {/* 翻译结果 */}
      <rect x={startX - 8} y={boxY + boxH + 62} width={760} height={32} rx={6} fill="#f6ffed" stroke="#b7eb8f" />
      <text x={startX + 6} y={boxY + boxH + 83} fontSize={13.5} fill="#389e0d" fontWeight={600}>
        念成：{translation}
      </text>
    </Figure>
  );
};

// ============================================================
// ④ 流程图：invoke → move-result 这个"隐形第二步"
// ============================================================
export const InvokeResultFigure: React.FC = () => {
  return (
    <Figure width={640} height={165} caption="Java 里一行赋值，在字节码里是两步：invoke 只负责调用，返回值必须用 move-result 取回。">
      <Marker id="iv-ar" color="#722ed1" />
      <Marker id="iv-ar2" color="#fa541c" />

      <rect x={16} y={40} width={190} height={56} rx={8} fill="#f9f0ff" stroke="#722ed1" strokeWidth={2} />
      <text x={111} y={65} textAnchor="middle" fontSize={12.5} fontWeight={700} fill="#722ed1">1. invoke-virtual</text>
      <text x={111} y={83} textAnchor="middle" fontSize={11} fill="#595959" fontFamily={mono}>调用方法</text>

      <line x1={208} y1={68} x2={240} y2={68} stroke="#722ed1" strokeWidth={2} markerEnd="url(#iv-ar)" />

      {/* 返回值悬浮在半空 */}
      <rect x={244} y={28} width={120} height={34} rx={17} fill="#fffbe6" stroke="#faad14" strokeDasharray="4,3" />
      <text x={304} y={50} textAnchor="middle" fontSize={11.5} fill="#ad6800">返回值（悬空）</text>

      <line x1={366} y1={68} x2={398} y2={68} stroke="#fa541c" strokeWidth={2} markerEnd="url(#iv-ar2)" />

      <rect x={402} y={40} width={190} height={56} rx={8} fill="#fff1f0" stroke="#ff4d4f" strokeWidth={2} />
      <text x={497} y={65} textAnchor="middle" fontSize={12.5} fontWeight={700} fill="#cf1322">2. move-result</text>
      <text x={497} y={83} textAnchor="middle" fontSize={11} fill="#595959" fontFamily={mono}>把返回值搬进寄存器</text>

      <line x1={304} y1={64} x2={460} y2={40} stroke="#faad14" strokeWidth={1.5} strokeDasharray="3,3" />
      <text x={320} y={124} fontSize={11.5} fill="#8c8c8c">漏掉这一步 → 返回值丢失</text>
      <text x={320} y={146} fontSize={11.5} fill="#cf1322" fontWeight={600}>这是新手第 1 号事故</text>
    </Figure>
  );
};

// ============================================================
// ⑤ if 反向条件图解（if-else 为什么是反的）
// ============================================================
export const ReverseIfFigure: React.FC<{
  javaCondition: string;
  smaliCondition: string;
}> = ({ javaCondition, smaliCondition }) => {
  return (
    <Figure width={660} height={300} caption="Java 写「成立做 A，否则做 B」；编译器排成「不成立就跳去 B」，所以 Smali 里的条件被取反了。">
      <Marker id="ri-ar" color="#52c41a" />
      <Marker id="ri-ar2" color="#ff4d4f" />

      {/* ── 上半：你写的 Java ── */}
      <text x={16} y={22} fontSize={11.5} fill="#8c8c8c" fontWeight={600}>你写的 Java</text>
      <rect x={150} y={30} width={240} height={38} rx={8} fill="#e6f7ff" stroke="#1890ff" strokeWidth={2} />
      <text x={270} y={54} textAnchor="middle" fontFamily={mono} fontSize={13} fontWeight={700} fill="#096dd9">
        {`if (${javaCondition})`}
      </text>
      <line x1={240} y1={68} x2={140} y2={100} stroke="#52c41a" strokeWidth={2} markerEnd="url(#ri-ar)" />
      <line x1={300} y1={68} x2={400} y2={100} stroke="#ff4d4f" strokeWidth={2} markerEnd="url(#ri-ar2)" />
      <rect x={40} y={102} width={170} height={32} rx={6} fill="#f6ffed" stroke="#52c41a" />
      <text x={125} y={123} textAnchor="middle" fontSize={12} fill="#389e0d">成立 → 执行 A</text>
      <rect x={330} y={102} width={170} height={32} rx={6} fill="#fff1f0" stroke="#ff4d4f" />
      <text x={415} y={123} textAnchor="middle" fontSize={12} fill="#cf1322">不成立 → 执行 B</text>

      {/* ── 分隔 ── */}
      <line x1={16} y1={152} x2={644} y2={152} stroke="#f0f0f0" strokeDasharray="5,5" />
      <text x={16} y={176} fontSize={11.5} fill="#8c8c8c" fontWeight={600}>编译器实际排成（条件被取反）</text>

      {/* ── 下半：Smali 的布局 ── */}
      <rect x={16} y={192} width={270} height={40} rx={8} fill="#fff7e6" stroke="#fa8c16" strokeWidth={2} />
      <text x={151} y={216} textAnchor="middle" fontFamily={mono} fontSize={12} fontWeight={700} fill="#d46b08">
        {`if (${smaliCondition}) goto :else`}
      </text>

      <line x1={288} y1={212} x2={330} y2={212} stroke="#52c41a" strokeWidth={2} markerEnd="url(#ri-ar)" />
      <line x1={288} y1={212} x2={330} y2={212} stroke="#ff4d4f" strokeWidth={2} markerEnd="url(#ri-ar2)" />

      <rect x={334} y={186} width={150} height={28} rx={6} fill="#f6ffed" stroke="#52c41a" />
      <text x={409} y={204} textAnchor="middle" fontSize={11.5} fill="#389e0d">条件不成立 → 不跳</text>
      <text x={409} y={228} textAnchor="middle" fontSize={10.5} fill="#8c8c8c">继续往下执行 A</text>

      <rect x={334} y={242} width={150} height={28} rx={6} fill="#fff1f0" stroke="#ff4d4f" />
      <text x={409} y={260} textAnchor="middle" fontSize={11.5} fill="#cf1322">条件成立 → 跳到 :else</text>
      <text x={409} y={284} textAnchor="middle" fontSize={10.5} fill="#8c8c8c">去执行 B</text>

      <text x={516} y={204} fontSize={11.5} fill="#8c8c8c">:else 只是个标签名</text>
      <text x={516} y={220} fontSize={11} fill="#bfbfbf">可以叫 :cond_0、:goto_1…</text>
    </Figure>
  );
};

// ============================================================
// ⑥ 字段：i/s × get/put 四象限
// ============================================================
export const FieldMatrixFigure: React.FC = () => {
  const cells = [
    { op: 'iget', plain: '读实例字段', java: 'obj.field', color: '#1890ff', bg: '#e6f7ff' },
    { op: 'iput', plain: '写实例字段', java: 'obj.field = x', color: '#1890ff', bg: '#e6f7ff' },
    { op: 'sget', plain: '读静态字段', java: 'Cls.field', color: '#52c41a', bg: '#f6ffed' },
    { op: 'sput', plain: '写静态字段', java: 'Cls.field = x', color: '#52c41a', bg: '#f6ffed' },
  ];
  return (
    <Figure width={620} height={230} caption="两个字母就能定位：i/s 决定要不要对象，get/put 决定读还是写。类型后缀（-object/-wide/-boolean）只是补充。">
      {/* 轴标签 */}
      <text x={160} y={24} textAnchor="middle" fontSize={12} fontWeight={700} fill="#1890ff">i = instance（要对象）</text>
      <text x={450} y={24} textAnchor="middle" fontSize={12} fontWeight={700} fill="#52c41a">s = static（不要对象）</text>
      <text x={56} y={96} textAnchor="middle" fontSize={12} fontWeight={700} fill="#595959" transform="rotate(-90, 56, 96)">
        get 读
      </text>
      <text x={56} y={176} textAnchor="middle" fontSize={12} fontWeight={700} fill="#595959" transform="rotate(-90, 56, 176)">
        put 写
      </text>

      {cells.map((c, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const x = 90 + col * 290;
        const y = 40 + row * 82;
        return (
          <g key={c.op}>
            <rect x={x} y={y} width={270} height={66} rx={8} fill={c.bg} stroke={c.color} strokeWidth={2} />
            <text x={x + 18} y={y + 26} fontSize={15} fontWeight={700} fill={c.color} fontFamily={mono}>
              {c.op}
            </text>
            <text x={x + 18} y={y + 47} fontSize={12} fill="#262626">
              {c.plain}
            </text>
            <text x={x + 270 - 14} y={y + 47} textAnchor="end" fontSize={11} fill="#8c8c8c" fontFamily={mono}>
              {c.java}
            </text>
          </g>
        );
      })}
    </Figure>
  );
};

// ============================================================
// ⑦ 数组操作数顺序图（反直觉的地方）
// ============================================================
export const ArrayOperandFigure: React.FC = () => {
  return (
    <Figure width={620} height={190} caption="普通指令「第一个是目标」，数组指令是例外：aput 的第一个是「要写的值」，而不是目标。">
      <Marker id="ao-ar" color="#2f54eb" />
      <text x={16} y={26} fontSize={12.5} fontWeight={700} fill="#2f54eb" fontFamily={mono}>
        aput v0, v1, v2
      </text>
      <text x={150} y={26} fontSize={11.5} fill="#8c8c8c">= 把 v0 写进数组 v1 的下标 v2 处</text>

      {/* v0 值 */}
      <rect x={20} y={44} width={80} height={44} rx={7} fill="#fff7e6" stroke="#fa8c16" strokeWidth={2} />
      <text x={60} y={64} textAnchor="middle" fontSize={13} fontWeight={700} fill="#d46b08">v0</text>
      <text x={60} y={80} textAnchor="middle" fontSize={10} fill="#8c8c8c">要写进去的值</text>

      <line x1={102} y1={66} x2={150} y2={66} stroke="#2f54eb" strokeWidth={2} markerEnd="url(#ao-ar)" />

      {/* 数组 */}
      <rect x={154} y={40} width={240} height={52} rx={8} fill="#f0f5ff" stroke="#2f54eb" strokeWidth={2} />
      <text x={274} y={60} textAnchor="middle" fontSize={13} fontWeight={700} fill="#2f54eb">v1 = 数组</text>
      <text x={274} y={79} textAnchor="middle" fontSize={10} fill="#8c8c8c">被修改的是它的某个格子</text>

      {/* 格子 */}
      {[0, 1, 2].map((k) => (
        <g key={k}>
          <rect x={180 + k * 58} y={104} width={50} height={34} rx={5} fill={k === 1 ? '#fff7e6' : '#ffffff'} stroke={k === 1 ? '#fa8c16' : '#d9d9d9'} strokeWidth={k === 1 ? 2 : 1} />
          <text x={205 + k * 58} y={126} textAnchor="middle" fontSize={11.5} fill={k === 1 ? '#d46b08' : '#8c8c8c'}>
            {k === 1 ? 'v0' : '…'}
          </text>
          <text x={205 + k * 58} y={152} textAnchor="middle" fontSize={10} fill="#bfbfbf">[{k}]</text>
        </g>
      ))}

      {/* v2 下标 */}
      <rect x={430} y={40} width={110} height={44} rx={7} fill="#f6ffed" stroke="#52c41a" strokeWidth={2} />
      <text x={485} y={60} textAnchor="middle" fontSize={13} fontWeight={700} fill="#389e0d">v2</text>
      <text x={485} y={76} textAnchor="middle" fontSize={10} fill="#8c8c8c">下标（这里 = 1）</text>
      <line x1={485} y1={86} x2={236} y2={104} stroke="#52c41a" strokeWidth={1.5} strokeDasharray="4,3" markerEnd="url(#ao-ar)" />

      <text x={20} y={176} fontSize={11} fill="#8c8c8c">
        aget 反过来：vA ← vB[vC]，第一个操作数又变回「结果放哪」
      </text>
    </Figure>
  );
};

// ============================================================
// ⑧ 类型描述符 → Java 类型 对照卡（图形化）
// ============================================================
export const DescriptorFigure: React.FC = () => {
  const rows = [
    { d: 'I', j: 'int', c: '#1890ff' },
    { d: 'Z', j: 'boolean', c: '#13c2c2' },
    { d: 'J', j: 'long', c: '#fa541c', wide: true },
    { d: 'D', j: 'double', c: '#fa541c', wide: true },
    { d: 'V', j: 'void', c: '#8c8c8c' },
    { d: 'L…;', j: '某个类', c: '#722ed1' },
    { d: '[I', j: 'int[]', c: '#2f54eb' },
  ];
  return (
    <Figure width={620} height={230} caption="J 代表 long（不是 Java），V 代表 void；L 开头是类，[ 开头是数组，; 是类的结束符。">
      {rows.map((r, i) => {
        const x = 16 + (i % 4) * 152;
        const y = 26 + Math.floor(i / 4) * 76;
        return (
          <g key={r.d}>
            <rect x={x} y={y} width={140} height={62} rx={8} fill={r.wide ? '#fff2e8' : '#fbfcfe'} stroke={r.c} strokeWidth={2} />
            <text x={x + 70} y={y + 26} textAnchor="middle" fontSize={17} fontWeight={700} fontFamily={mono} fill={r.c}>
              {r.d}
            </text>
            <text x={x + 70} y={y + 48} textAnchor="middle" fontSize={11.5} fill="#595959">
              {r.j}
            </text>
            {r.wide && (
              <text x={x + 128} y={y + 14} textAnchor="end" fontSize={9.5} fill="#fa541c" fontWeight={700}>
                2 格
              </text>
            )}
          </g>
        );
      })}
      <rect x={16} y={186} width={588} height={30} rx={6} fill="#fafafa" stroke="#e8e8e8" />
      <text x={28} y={206} fontSize={11} fill="#595959">
        Lcom/example/Main; → 类全名用 / 分隔、末尾 ; 结束　·　[ 每多一个就多一维数组
      </text>
    </Figure>
  );
};

// ============================================================
// ⑨ 方法骨架图（.method ... .end method 的结构）
// ============================================================
export const MethodSkeletonFigure: React.FC = () => {
  const rows = [
    { t: '.method public static add(II)I', kind: 'head', note: '← 签名 + 访问标志（有没有 static 决定 p0 是不是 this）' },
    { t: '    .locals 1', kind: 'locals', note: '← 局部寄存器数' },
    { t: '', kind: 'blank', note: '' },
    { t: '    add-int v0, p0, p1', kind: 'body', note: '' },
    { t: '    return v0', kind: 'body', note: '' },
    { t: '.end method', kind: 'tail', note: '← 方法结束' },
  ];
  const colorOf = (k: string) => (k === 'head' || k === 'tail' ? '#fa8c16' : k === 'locals' ? '#52c41a' : '#722ed1');

  return (
    <Figure width={820} height={250} caption="一个方法 =「头 + 寄存器声明 + 指令体 + 尾」。头里藏着参数类型和是否静态，这两点决定寄存器怎么算。">
      {/* 左侧括号 */}
      <path d="M 152 24 L 144 24 Q 138 24 138 32 L 138 184 Q 138 192 144 192 L 152 192" fill="none" stroke="#fa8c16" strokeWidth={2} />
      <text x={96} y={112} textAnchor="middle" fontSize={12} fontWeight={700} fill="#fa8c16">方法体</text>

      {rows.map((r, i) => {
        const y = 24 + i * 27;
        const bg =
          r.kind === 'head' || r.kind === 'tail' ? '#fff7e6' : r.kind === 'locals' ? '#f6ffed' : 'transparent';
        return (
          <g key={i}>
            {bg !== 'transparent' && <rect x={160} y={y - 3} width={300} height={24} rx={4} fill={bg} />}
            <text x={168} y={y + 14} fontFamily={mono} fontSize={12} fill={colorOf(r.kind)} fontWeight={r.kind !== 'body' ? 700 : 400}>
              {r.t}
            </text>
            {r.note && (
              <text x={470} y={y + 14} fontSize={10.5} fill={r.kind === 'locals' ? '#389e0d' : '#d46b08'}>
                {r.note}
              </text>
            )}
          </g>
        );
      })}

      <rect x={160} y={198} width={640} height={34} rx={6} fill="#fafafa" stroke="#e8e8e8" />
      <text x={172} y={220} fontSize={11.5} fill="#595959">
        总寄存器 = .locals 1 + 参数 2（II 两个 int）= 3 → v0、v1(=p0)、v2(=p1)
      </text>
    </Figure>
  );
};

// ============================================================
// ⑩ 术语卡：图形化的小图标 + 一行解释
// ============================================================
export const MiniIconFigure: React.FC<{ kind: 'register' | 'invoke' | 'descriptor' | 'branch' }> = ({ kind }) => {
  const w = 150;
  const h = 90;
  switch (kind) {
    case 'register':
      return (
        <svg width={w} height={h} viewBox="0 0 150 90">
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <rect x={10 + i * 44} y={30} width={38} height={30} rx={5} fill="#e6f7ff" stroke="#1890ff" strokeWidth={1.5} />
              <text x={29 + i * 44} y={50} textAnchor="middle" fontSize={11} fill="#096dd9" fontFamily={mono}>v{i}</text>
            </g>
          ))}
          <text x={75} y={18} textAnchor="middle" fontSize={10} fill="#8c8c8c">数据存在「格子」里</text>
        </svg>
      );
    case 'invoke':
      return (
        <svg width={w} height={h} viewBox="0 0 150 90">
          <rect x={10} y={34} width={50} height={26} rx={5} fill="#f9f0ff" stroke="#722ed1" strokeWidth={1.5} />
          <text x={35} y={51} textAnchor="middle" fontSize={9} fill="#722ed1" fontFamily={mono}>invoke</text>
          <line x1={64} y1={47} x2={86} y2={47} stroke="#722ed1" strokeWidth={1.5} markerEnd="url(#mi-ar)" />
          <defs>
            <marker id="mi-ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#722ed1" />
            </marker>
          </defs>
          <rect x={90} y={34} width={50} height={26} rx={5} fill="#fff1f0" stroke="#ff4d4f" strokeWidth={1.5} />
          <text x={115} y={51} textAnchor="middle" fontSize={8} fill="#cf1322" fontFamily={mono}>move-result</text>
          <text x={75} y={18} textAnchor="middle" fontSize={10} fill="#8c8c8c">调用 + 取返回值</text>
        </svg>
      );
    case 'descriptor':
      return (
        <svg width={w} height={h} viewBox="0 0 150 90">
          <text x={75} y={44} textAnchor="middle" fontSize={20} fontWeight={700} fill="#13c2c2" fontFamily={mono}>I</text>
          <text x={75} y={62} textAnchor="middle" fontSize={11} fill="#595959">= int</text>
          <text x={75} y={18} textAnchor="middle" fontSize={10} fill="#8c8c8c">类型写成符号</text>
        </svg>
      );
    case 'branch':
      return (
        <svg width={w} height={h} viewBox="0 0 150 90">
          <rect x={55} y={26} width={40} height={20} rx={4} fill="#fff7e6" stroke="#fa8c16" strokeWidth={1.5} />
          <line x1={75} y1={46} x2={40} y2={68} stroke="#52c41a" strokeWidth={1.5} />
          <line x1={75} y1={46} x2={110} y2={68} stroke="#ff4d4f" strokeWidth={1.5} />
          <text x={75} y={18} textAnchor="middle" fontSize={10} fill="#8c8c8c">条件成立才跳</text>
        </svg>
      );
    default:
      return <svg width={w} height={h} />;
  }
};
