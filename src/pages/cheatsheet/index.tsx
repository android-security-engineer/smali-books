import React, { useMemo, useState } from 'react';
import { Typography, Card, Row, Col, Input, Tag, Space, Alert, Empty } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { instructionFamilyFigure } from '../../components/lesson/miniFigures';
import LessonShell from '../../components/lesson/LessonShell';

const { Title, Paragraph, Text } = Typography;

interface Insn {
  op: string;
  format: string;
  desc: string;
  /** 记忆点 */
  note?: string;
}

interface Category {
  key: string;
  title: string;
  icon: string;
  color: string;
  intro: string;
  insns: Insn[];
}

const categories: Category[] = [
  {
    key: 'move',
    title: '移动指令',
    icon: '↔️',
    color: '#1890ff',
    intro: '把值从"源寄存器"复制到"目标寄存器"，源寄存器的值不会改变。',
    insns: [
      { op: 'move vA, vB', format: '12x（8 位寄存器）', desc: 'vA ← vB', note: '最基础的复制' },
      { op: 'move/from16 vAA, vBBBB', format: '22x', desc: 'vAA ← vBBB B（16 位源寄存器）', note: '源寄存器超过 v15 时用' },
      { op: 'move/16 vAAAA, vBBBB', format: '32x', desc: 'vAAAA ← vBBBB（16 位双寄存器）', note: '两个寄存器都超过 v15 时用' },
      { op: 'move-wide vA, vB', format: '12x', desc: '复制 64 位值（long/double）', note: '占两个寄存器，src 是低位' },
      { op: 'move-object vA, vB', format: '12x', desc: '复制对象引用', note: '引用 vs 值，类型不同' },
      { op: 'move-result vAA', format: '11x', desc: '把 invoke 的返回值取到 vAA', note: '必须紧跟 invoke' },
      { op: 'move-result-wide / -object', format: '11x', desc: '取回 64 位 / 对象返回值', note: '看返回类型选后缀' },
      { op: 'move-exception vAA', format: '11x', desc: '把捕获的异常放进 vAA', note: 'catch 块的第一条指令' },
    ],
  },
  {
    key: 'const',
    title: '常量加载',
    icon: '🔢',
    color: '#52c41a',
    intro: '把"立即数常量"或"字符串/类型常量"放到寄存器。后缀决定了立即数的位数——位数越少，指令编码越短、越省空间。',
    insns: [
      { op: 'const/4 vA, #+B', format: '11n', desc: '加载 4 位有符号常量 -8 ~ 7', note: '小整数的最优选择' },
      { op: 'const/16 vAA, #+BBBB', format: '21s', desc: '加载 16 位常量 -32768 ~ 32767', note: '16 位补码' },
      { op: 'const vAA, #+BBBBBBBB', format: '31i', desc: '加载 32 位常量', note: '任意 int' },
      { op: 'const/high16 vAA, #+BBBB0000', format: '21h', desc: '16 位常量放高 16 位，低 16 位补 0', note: 'float/int 常量优化' },
      { op: 'const-wide/16 vAA, #+BBBB', format: '21s', desc: '加载 16 位 long', note: '占 2 个寄存器' },
      { op: 'const-wide/32 vAA, #+BBBBBBBB', format: '31i', desc: '加载 32 位 long' },
      { op: 'const-wide vAA, #+BBBBBBBBBBBBBBBB', format: '51l', desc: '加载 64 位 long' },
      { op: 'const-wide/high16', format: '21h', desc: '16 位 long 放高 48 位' },
      { op: 'const-string vAA, string@BBBB', format: '21c', desc: '加载字符串常量', note: '结果是对象引用' },
      { op: 'const-string/jumbo vAA, string@BBBBBBBB', format: '31c', desc: '字符串池索引超过 65535 时用' },
      { op: 'const-class vAA, type@BBBB', format: '21c', desc: '加载类型引用（类对象）', note: 'Foo.class' },
    ],
  },
  {
    key: 'arithmetic',
    title: '算术运算',
    icon: '➗',
    color: '#13c2c2',
    intro: '加减乘除/取余/位运算。后缀说明类型：-int/-long/-float/-double；变体形式说明操作数来源：三地址 /2addr /lit8 /lit16。',
    insns: [
      { op: 'add-int vA, vB, vC', format: '23x', desc: 'vA ← vB + vC' },
      { op: 'add-int/lit8 vAA, vBB, #+CC', format: '22b', desc: 'vAA ← vBB + 立即数(8位)', note: 'i++ 最常见的编码' },
      { op: 'add-int/lit16 vA, vB, #+CCCC', format: '22s', desc: 'vA ← vB + 立即数(16位)' },
      { op: 'add-int/2addr vA, vB', format: '12x', desc: 'vA ← vA + vB', note: 'vA 既是源又是目的' },
      { op: 'sub-int / mul-int / div-int / rem-int', format: '23x', desc: '减法 / 乘法 / 整数除法 / 取余', note: '都有 lit8 / 2addr 变体' },
      { op: 'rsub-int', format: '22b', desc: '反向减：vAA ← 立即数 − vBB', note: 'Java 里 a = 5 - b 常见' },
      { op: 'neg-int / neg-long / neg-float', format: '12x', desc: '取负 vA ← −vB' },
      { op: 'and-int / or-int / xor-int', format: '23x', desc: '位与 / 位或 / 位异或' },
      { op: 'shl-int / shr-int / ushr-int', format: '23x', desc: '左移 / 算术右移 / 逻辑右移', note: 'ushr 对无符号有用' },
      { op: 'add-long / add-float / add-double', format: '23x', desc: '其他类型的加法', note: '宽类型结果占 2 个寄存器' },
    ],
  },
  {
    key: 'compare',
    title: '比较指令',
    icon: '⚖️',
    color: '#fa8c16',
    intro: '把两边比较的结果压成 -1 / 0 / 1 放进寄存器，再用 if-eq 之类判断。',
    insns: [
      { op: 'cmp-long vAA, vBB, vCC', format: '23x', desc: 'long 比较，结果 -1/0/1' },
      { op: 'cmpl-float / cmpl-double', format: '23x', desc: '若出现 NaN，结果为 -1', note: 'l = low：NaN 当最小' },
      { op: 'cmpg-float / cmpg-double', format: '23x', desc: '若出现 NaN，结果为 1', note: 'g = greater：NaN 当最大' },
    ],
  },
  {
    key: 'branch',
    title: '条件跳转',
    icon: '🔀',
    color: '#fa541c',
    intro: '类似 Java 的 if (a 条件 b) 则跳转。Smali 里条件成立才跳，所以 Java 的 if(a>b){x}else{y} 常被编译成反向条件 if-le（条件不成立就跳过 x）。',
    insns: [
      { op: 'if-eq vA, vB, :label', format: '22t', desc: 'vA == vB 时跳转', note: '相等判断' },
      { op: 'if-ne vA, vB, :label', format: '22t', desc: 'vA != vB 时跳转' },
      { op: 'if-lt vA, vB, :label', format: '22t', desc: 'vA < vB 时跳转' },
      { op: 'if-le vA, vB, :label', format: '22t', desc: 'vA <= vB 时跳转' },
      { op: 'if-gt vA, vB, :label', format: '22t', desc: 'vA > vB 时跳转' },
      { op: 'if-ge vA, vB, :label', format: '22t', desc: 'vA >= vB 时跳转' },
      { op: 'if-eqz / if-nez / if-ltz / if-lez / if-gtz / if-gez', format: '21t', desc: '和 0 比较（z = zero）', note: '对方是常量 0 时用' },
      { op: 'goto :label', format: '10t', desc: '无条件跳转', note: '循环回边、break、continue' },
      { op: 'goto/16 / goto/32', format: '20t/30t', desc: '跳转距离更远时用' },
      { op: 'packed-switch vAA, +BBBBBBBB', format: '31t', desc: '紧凑 switch（case 连续）', note: '本质是跳转表' },
      { op: 'sparse-switch vAA, +BBBBBBBB', format: '31t', desc: '稀疏 switch（case 不连续）', note: '本质是键值对照表' },
    ],
  },
  {
    key: 'invoke',
    title: '方法调用',
    icon: '📞',
    color: '#722ed1',
    intro: '参数放在 {v0, v1, ...} 里，返回值要紧接着用 move-result 取。指令名里的 invoke-xxx 决定了"怎么找方法"——也就是分派方式。',
    insns: [
      { op: 'invoke-direct {vA..}, meth@BBBB', format: '35c/3rc', desc: '直接调用：构造函数 <init> 和 private 方法', note: '静态绑定，不查虚表' },
      { op: 'invoke-virtual {vA..}, meth@BBBB', format: '35c', desc: '虚方法调用：按对象的运行时类型分派', note: '普通方法默认用它' },
      { op: 'invoke-static {vA..}, meth@BBBB', format: '35c', desc: '静态方法调用' },
      { op: 'invoke-super {vA..}, meth@BBBB', format: '35c', desc: '调用父类的实现（super.foo()）' },
      { op: 'invoke-interface {vA..}, meth@BBBB', format: '35c', desc: '接口方法调用', note: '走接口表分派' },
      { op: 'invoke-custom / invoke-polymorphic', format: '35c', desc: 'invokedynamic / MethodHandle 的底层形式', note: '进阶，先知道有这个词' },
    ],
  },
  {
    key: 'field',
    title: '字段访问',
    icon: '📦',
    color: '#eb2f96',
    intro: 'i 前缀 = instance（实例字段，需要对象）；s 前缀 = static（静态字段，用类名）；get 读、put 写。字段引用统一写成 L类;->字段名:类型;。',
    insns: [
      { op: 'iget vA, vB, field@CCCC', format: '22c', desc: '读对象 vB 的实例字段到 vA', note: 'vB 是对象引用' },
      { op: 'iget-object vA, vB, field@CCCC', format: '22c', desc: '读对象类型的实例字段', note: '读出来是引用' },
      { op: 'iput vA, vB, field@CCCC', format: '22c', desc: '把 vA 写入对象 vB 的实例字段' },
      { op: 'sget vA, field@CCCC', format: '21c', desc: '读静态字段', note: '不需要对象' },
      { op: 'sput-object vA, field@CCCC', format: '21c', desc: '写静态对象字段' },
      { op: 'iget-wide / iput-wide / sget-wide', format: '22c/21c', desc: 'long/double 字段', note: '占 2 个寄存器' },
      { op: 'iget-boolean / iput-byte / sget-char ...', format: '22c/21c', desc: '按字段声明的原始类型加后缀', note: '类型必须严格匹配' },
    ],
  },
  {
    key: 'array',
    title: '数组操作',
    icon: '📚',
    color: '#2f54eb',
    intro: 'new-array 分配，aget/aput 读写元素，array-length 取长度。数组也是对象。',
    insns: [
      { op: 'new-array vA, vB, type@CCCC', format: '22c', desc: '分配长度 vB 的数组到 vA', note: 'type 如 [I、[Ljava/lang/String;' },
      { op: 'filled-new-array {vC..}, type@BBBB', format: '35c', desc: '用一组值直接创建数组', note: 'int[]{1,2,3}' },
      { op: 'array-length vA, vB', format: '12x', desc: 'vA ← vB 的长度', note: 'arr.length' },
      { op: 'aget vA, vB, vC', format: '23x', desc: 'vA ← vB[vC]', note: 'vC 是索引' },
      { op: 'aput vA, vB, vC', format: '23x', desc: 'vB[vC] ← vA' },
      { op: 'aget-object / aput-object', format: '23x', desc: '对象数组元素读写' },
      { op: 'aget-wide / aget-boolean / aget-byte ...', format: '23x', desc: '按元素类型加后缀' },
    ],
  },
  {
    key: 'object',
    title: '对象与类型',
    icon: '🧱',
    color: '#2f54eb',
    intro: '创建对象、类型检查、异常抛出。',
    insns: [
      { op: 'new-instance vAA, type@BBBB', format: '21c', desc: '新建对象（字段为默认值）', note: '还要再 invoke-direct <init>' },
      { op: 'instance-of vA, vB, type@CCCC', format: '22c', desc: 'vA ← vB instanceof type', note: '结果为 1/0' },
      { op: 'check-cast vAA, type@BBBB', format: '21c', desc: '强转类型，失败抛异常' },
      { op: 'array-length / fill-array-data', format: '', desc: '数组长度 / 用数据块填充数组', note: 'fill-array-data 适合大数组初始化' },
      { op: 'throw vAA', format: '11x', desc: '抛出异常', note: '方法末尾常见' },
      { op: 'monitor-enter / monitor-exit', format: '11x', desc: 'synchronized 块进入/退出', note: '对应 Java 的 synchronized' },
    ],
  },
  {
    key: 'conversion',
    title: '类型转换',
    icon: '🔁',
    color: '#13c2c2',
    intro: 'Smali 没有自动类型提升，不同类型之间必须显式转换。指令名就是"从-到"：int-to-long 把 int 转 long。',
    insns: [
      { op: 'int-to-long / int-to-float / int-to-double', format: '12x', desc: 'int → 其他数值类型' },
      { op: 'long-to-int / long-to-float / long-to-double', format: '12x', desc: 'long → 其他类型' },
      { op: 'float-to-int / float-to-long / float-to-double', format: '12x', desc: 'float → 其他类型' },
      { op: 'double-to-int / double-to-long / double-to-float', format: '12x', desc: 'double → 其他类型' },
      { op: 'int-to-byte / int-to-char / int-to-short', format: '12x', desc: '窄化转换（会截断）', note: '注意溢出/截断' },
    ],
  },
  {
    key: 'return',
    title: '返回指令',
    icon: '🏁',
    color: '#ff4d4f',
    intro: '按方法返回类型选择：void → return-void；32 位 → return；64 位 → return-wide；对象 → return-object。',
    insns: [
      { op: 'return-void', format: '10x', desc: '无返回值返回', note: '方法最后一条指令' },
      { op: 'return vAA', format: '11x', desc: '返回 32 位值' },
      { op: 'return-wide vAA', format: '11x', desc: '返回 64 位值' },
      { op: 'return-object vAA', format: '11x', desc: '返回对象引用' },
      { op: 'nop', format: '10x', desc: '空操作，对齐用', note: '可以忽略' },
    ],
  },
];

/** 指令编码说明 */
const formats: Array<{ name: string; explain: string; example: string }> = [
  { name: '10x', explain: '1 字节操作码 + 0 个操作数', example: 'nop / return-void' },
  { name: '11n', explain: '1 字节 + 4 位寄存器 vA + 4 位立即数 B', example: 'const/4 v0, 0x5' },
  { name: '11x', explain: '1 字节 + 8 位寄存器 vAA', example: 'move-result v0' },
  { name: '12x', explain: '1 字节 + 4 位 vA + 4 位 vB', example: 'move v0, v1' },
  { name: '21c', explain: '8 位寄存器 + 16 位常量池索引', example: 'const-string v0, "hi"' },
  { name: '21s', explain: '8 位寄存器 + 16 位有符号立即数', example: 'const/16 v0, 1000' },
  { name: '21t', explain: '8 位寄存器 + 16 位跳转偏移', example: 'if-eqz v0, :label' },
  { name: '22b', explain: '8 位 vAA + 8 位 vBB + 8 位立即数', example: 'add-int/lit8 v0, v1, 1' },
  { name: '22c', explain: '4 位 vA + 4 位 vB + 16 位常量池索引', example: 'iget v0, v1, Lx;->f:I' },
  { name: '22s', explain: '4 位 vA + 4 位 vB + 16 位立即数', example: 'add-int/lit16 v0, v1, 1000' },
  { name: '23x', explain: '3 个 8 位寄存器', example: 'add-int v0, v1, v2' },
  { name: '31i', explain: '8 位寄存器 + 32 位立即数', example: 'const v0, 0x12345678' },
  { name: '35c', explain: '最多 5 个寄存器 + 16 位方法/类型索引', example: 'invoke-virtual {v0, v1}, ...' },
  { name: '3rc', explain: '一段连续寄存器范围 + 16 位索引', example: 'invoke-virtual {v0 .. v5}, ...' },
  { name: '51l', explain: '8 位寄存器 + 64 位立即数', example: 'const-wide v0, 0x123456789L' },
];


/** 指令名 = 前缀 + 动作 + 类型/变体：一张图讲清所有指令的命名规则 */
const NamingFigure: React.FC = () => (
  <figure style={{ margin: '0 0 16px' }}>
    <svg viewBox="0 0 760 200" style={{ width: '100%', maxWidth: 760, height: 'auto', display: 'block' }}>
      <defs>
        <marker id="nf-ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#bfbfbf" />
        </marker>
      </defs>
      {/* 顶部：一个完整指令的分段 */}
      <text x={16} y={24} fontSize={11} fill="#8c8c8c">任意一条指令都能拆成四段</text>
      <rect x={16} y={34} width={150} height={34} rx={5} fill="#ebf6ff" opacity={0.8} />
      <rect x={168} y={34} width={130} height={34} rx={5} fill="#fffbef" opacity={0.9} />
      <rect x={300} y={34} width={150} height={34} rx={5} fill="#f3fff0" opacity={0.9} />
      <rect x={452} y={34} width={120} height={34} rx={5} fill="#faf0ff" opacity={0.9} />
      <text x={90} y={57} textAnchor="middle" fontFamily="monospace" fontSize={15} fontWeight={700} fill="#1890ff">i / s / 无</text>
      <text x={233} y={57} textAnchor="middle" fontFamily="monospace" fontSize={15} fontWeight={700} fill="#fa8c16">动作</text>
      <text x={375} y={57} textAnchor="middle" fontFamily="monospace" fontSize={15} fontWeight={700} fill="#52c41a">类型 / 变体</text>
      <text x={512} y={57} textAnchor="middle" fontFamily="monospace" fontSize={15} fontWeight={700} fill="#722ed1">操作数</text>

      {/* 竖线 */}
      {[90, 233, 375, 512].map((x) => (
        <line key={x} x1={x} y1={70} x2={x} y2={92} stroke="#bfbfbf" />
      ))} 

      {/* 下方四张卡 */}
      {[
        { x: 8, w: 170, c: '#1890ff', bg: '#f2f9ff', t: '前缀：要不要对象', items: ['i = instance 要对象', 's = static 不要对象', '无前缀 = 其他'] },
        { x: 186, w: 170, c: '#fa8c16', bg: '#fffbf0', t: '动作：干什么', items: ['move 搬运', 'get / put 读 / 写', 'invoke 调方法', 'if / goto 跳转'] },
        { x: 364, w: 170, c: '#52c41a', bg: '#f5fff2', t: '类型：操作什么', items: ['-int / -long / -object', '/4 / /16 寄存器位宽', '/lit8 小常数', '-wide 64 位'] },
        { x: 542, w: 170, c: '#722ed1', bg: '#fbf5ff', t: '操作数：从哪到哪', items: ['第 1 个 = 结果放哪', '后面 = 数据从哪来', '{...} = 方法参数'] },
      ].map((card) => (
        <g key={card.t}>
          <rect x={card.x} y={96} width={card.w} height={96} rx={8} fill={card.bg} stroke={card.c} strokeWidth={1.5} />
          <text x={card.x + card.w / 2} y={116} textAnchor="middle" fontSize={12} fontWeight={700} fill={card.c}>{card.t}</text>
          {card.items.map((it, j) => (
            <text key={j} x={card.x + 10} y={136 + j * 15} fontSize={10.5} fill="#595959" fontFamily="monospace">{it}</text>
          ))}
        </g>
      ))}
    </svg>
  </figure>
);

const CheatsheetPage: React.FC = () => {
  const [query, setQuery] = useState('');
  const [activeCat, setActiveCat] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    return categories
      .filter((c) => !activeCat || c.key === activeCat)
      .map((c) => ({
        ...c,
        insns: c.insns.filter(
          (i) =>
            !q ||
            i.op.toLowerCase().includes(q) ||
            i.desc.toLowerCase().includes(q) ||
            (i.note ?? '').toLowerCase().includes(q)
        ),
      }))
      .filter((c) => c.insns.length > 0);
  }, [q, activeCat]);

  return (
      <LessonShell
        lessonId="cheatsheet"
        headerMode="breadcrumb"
        goals={[
          '读真实代码遇到不认识的指令时，能快速查到',
          '理解指令后缀（/4、/16、lit8、-object）到底在说什么',
        ]}
      >
      <div>
        <Title level={2}>📋 指令速查表</Title>
        <Paragraph>
          按功能分类的常用 Smali 指令。每条都标了<Text strong>格式</Text>（寄存器位数编码）和<Text strong>记忆点</Text>，
          你可以直接搜索 opcode 或功能描述。
        </Paragraph>

        <NamingFigure />
      <Card size="small" style={{ marginBottom: 16 }}>
          <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder="搜索指令，例如：invoke / 字段 / const / 数组"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ marginBottom: 12 }}
          />
          <Space wrap size={[8, 8]}>
            <Tag
              color={activeCat === null ? 'blue' : undefined}
              style={{ cursor: 'pointer' }}
              onClick={() => setActiveCat(null)}
            >
              全部
            </Tag>
            {categories.map((c) => (
              <Tag
                key={c.key}
                color={activeCat === c.key ? c.color : undefined}
                style={{ cursor: 'pointer' }}
                onClick={() => setActiveCat(activeCat === c.key ? null : c.key)}
              >
                {c.icon} {c.title}
              </Tag>
            ))}
          </Space>
        </Card>

        {filtered.length === 0 && <Empty description="没有匹配的指令" />}

        {filtered.map((cat) => (
          <Card
            key={cat.key}
            title={
              <Space>
                <span style={{ fontSize: 20 }}>{cat.icon}</span>
                <Text strong style={{ color: cat.color }}>{cat.title}</Text>
                <Tag color={cat.color}>{cat.insns.length} 条</Tag>
              </Space>
            }
            style={{ marginBottom: 20, borderTop: `3px solid ${cat.color}` }}
          >
            <Alert type="info" message={cat.intro} style={{ marginBottom: 12 }} banner />
            <Row gutter={[12, 12]}>
              {cat.insns.map((insn) => (
                <Col xs={24} md={12} xl={8} key={insn.op}>
                  <div
                    style={{
                      border: '1px solid #f0f0f0',
                      borderRadius: 8,
                      padding: '10px 12px',
                      height: '100%',
                      background: '#fff',
                    }}
                  >
                    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                      {/* 左：迷你示意图 */}
                      <div style={{ width: 118, flexShrink: 0 }}>
                        {instructionFamilyFigure(insn.op, cat.key)}
                      </div>
                      {/* 右：指令名 + 说明 */}
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div
                          style={{
                            fontFamily: 'Menlo, Consolas, monospace',
                            fontSize: 12.5,
                            fontWeight: 600,
                            color: cat.color,
                            wordBreak: 'break-all',
                          }}
                        >
                          {insn.op}
                        </div>
                      </div>
                    </div>
                    {insn.format && (
                      <Tag style={{ marginTop: 6, fontFamily: 'monospace' }} color="default">
                        {insn.format}
                      </Tag>
                    )}
                    <div style={{ marginTop: 6, fontSize: 13, color: '#333' }}>{insn.desc}</div>
                    {insn.note && (
                      <div style={{ marginTop: 4, fontSize: 12, color: '#999' }}>💡 {insn.note}</div>
                    )}
                  </div>
                </Col>
              ))}
            </Row>
          </Card>
        ))}

        <Card title="📏 指令格式（opcode 后缀的意义）" style={{ marginBottom: 20 }}>
          <Paragraph>
            每类指令都有不同"变体"，变体的后缀（<Text code>/4</Text>、<Text code>/16</Text>、<Text code>/jumbo</Text> 等）
            对应不同的<Text strong>寄存器位宽</Text>和<Text strong>指令编码长度</Text>。数字越大能表示的寄存器/常量越多，但指令占的空间也越大。
          </Paragraph>
          <Row gutter={[12, 12]}>
            {formats.map((f) => (
              <Col xs={24} sm={12} lg={8} key={f.name}>
                <div style={{ border: '1px solid #f0f0f0', borderRadius: 8, padding: 10 }}>
                  <Tag color="purple" style={{ fontFamily: 'monospace', fontWeight: 700 }}>{f.name}</Tag>
                  <div style={{ fontSize: 12, color: '#333', marginTop: 4 }}>{f.explain}</div>
                  <div
                    style={{
                      fontFamily: 'Menlo, Consolas, monospace',
                      fontSize: 11,
                      color: '#888',
                      marginTop: 4,
                      wordBreak: 'break-all',
                    }}
                  >
                    例：{f.example}
                  </div>
                </div>
              </Col>
            ))}
          </Row>
        </Card>

        <Card title="🧠 记不住怎么办">
          <Paragraph style={{ marginBottom: 0 }}>
            不用背。看到不认识的 opcode 时，按三步拆：<Text strong>① 去掉前缀</Text>（i/s = 实例/静态，move/const/add = 动作），
            <Text strong>② 看后缀</Text>（/4 /16 /wide /object = 位宽或类型），
            <Text strong>③ 数寄存器</Text>（后面的操作数就是从哪来、到哪去）。
            然后去 <Text strong>Smali 实验室</Text> 把这条指令亲手跑一遍，比看十遍都管用。
          </Paragraph>
        </Card>
      </div>
  
      </LessonShell>
    );
};

export default CheatsheetPage;
