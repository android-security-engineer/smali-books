import React, { useState } from 'react';
import { Typography, Card, Row, Col, Space, Tag, Alert, Button } from 'antd';
import { ExperimentOutlined, RightOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import LessonShell from '../../components/lesson/LessonShell';
import { PlainTalk, SelfQuiz } from '../../components/lesson/explain';
import { DecodeFigure } from '../../components/lesson/figures';
import CodePane from '../../components/smali/CodePane';

const { Paragraph, Text, Title } = Typography;


interface DecodeExample {
  id: string;
  opcode: string;
  whole: string;
  step1: { suffix: string; meaning: string };
  step2: { operands: string; meaning: string };
  step3: { result: string; meaning: string };
  /** 人在读的时候，心里应该念什么 */
  humanRead: string;
}

const examples: DecodeExample[] = [
  {
    id: 'add',
    opcode: 'add-int',
    whole: 'add-int v0, v1, v2',
    step1: { suffix: '-int', meaning: 'int 类型（没有后缀的默认就是 int）' },
    step2: { operands: 'v0, v1, v2', meaning: '三个寄存器：第一个是"结果放哪"，后两个是"要加的两个数"' },
    step3: { result: 'v0 = v1 + v2', meaning: '把 v1 和 v2 相加，结果放进 v0' },
    humanRead: '“v0 等于 v1 加 v2”',
  },
  {
    id: 'addlit',
    opcode: 'add-int/lit8',
    whole: 'add-int/lit8 v0, v0, 0x1',
    step1: { suffix: '/lit8', meaning: 'lit = literal（立即数），用一个 8 位小常数而不是寄存器' },
    step2: { operands: 'v0, v0, 0x1', meaning: '结果放 v0；第一个数读 v0；第二个数是常数 0x1（=1）' },
    step3: { result: 'v0 = v0 + 1', meaning: '在 v0 自己身上加 1（就是 i++）' },
    humanRead: '“v0 自增 1”',
  },
  {
    id: 'moveobj',
    opcode: 'move-object',
    whole: 'move-object v1, p0',
    step1: { suffix: '-object', meaning: '操作的是对象引用（不是普通数值）' },
    step2: { operands: 'v1, p0', meaning: '只有两个寄存器：目标 v1，源 p0' },
    step3: { result: 'v1 = p0', meaning: '把 p0 里的对象引用复制给 v1（是复制，不是交换）' },
    humanRead: '“把 p0 里的对象复制到 v1”',
  },
  {
    id: 'iget',
    opcode: 'iget-object',
    whole: 'iget-object v0, p0, LPerson;->name:Ljava/lang/String;',
    step1: { suffix: 'i-get-object', meaning: 'i = instance（实例），get = 读取，object = 读出来是对象' },
    step2: { operands: 'v0, p0, LPerson;->name:...', meaning: '结果放 v0；从对象 p0 里读；读的字段叫 name' },
    step3: { result: 'v0 = p0.name', meaning: '读取 p0 对象的 name 字段，放进 v0' },
    humanRead: '“v0 = p0 的 name 字段”',
  },
  {
    id: 'if',
    opcode: 'if-le',
    whole: 'if-le p1, p2, :cond_0',
    step1: { suffix: '-le', meaning: 'less or equal（小于等于）' },
    step2: { operands: 'p1, p2, :cond_0', meaning: '比较两个寄存器；第三个操作数是"跳到哪"' },
    step3: { result: 'if (p1 <= p2) goto :cond_0', meaning: '如果 p1 <= p2 成立，就跳到标签 :cond_0' },
    humanRead: '“如果 p1 小于等于 p2，就跳到 cond_0”',
  },
  {
    id: 'invoke',
    opcode: 'invoke-virtual',
    whole: 'invoke-virtual {v0, v1}, Ljava/io/PrintStream;->println(Ljava/lang/String;)V',
    step1: { suffix: '-virtual', meaning: '虚方法调用（按对象实际类型找方法）' },
    step2: { operands: '{v0, v1}, ...println(...)V', meaning: '参数寄存器列表；调用 println 方法；V 表示返回 void' },
    step3: { result: 'v0.println(v1)', meaning: '调用 v0 对象的 println 方法，参数是 v1' },
    humanRead: '“让 v0 这个对象执行 println(v1)”',
  },
];

const ReadingPage: React.FC = () => {
  const [activeId, setActiveId] = useState('add');
  const navigate = useNavigate();
  const ex = examples.find((e) => e.id === activeId)!;

  return (
    <LessonShell
      lessonId="reading"
      goals={[
        '拿到任意一条陌生 Smali 指令，三步就能读懂它在做什么',
        '不用背指令表——学会"拆词"的方法，遇到没见过的也能猜个八九不离十',
        '知道哪些指令有"隐藏的坑"（比如 invoke 之后要 move-result）',
      ]}
      quiz={
        <SelfQuiz
          items={[
            {
              question: 'add-int/lit8 v0, v0, 0x1 里的 /lit8 是什么意思？',
              options: ['第 8 种加法', '第二个操作数是 8 位小常数而不是寄存器', '结果是 8 位数'],
              answer: 1,
              explanation: 'lit = literal（字面值/立即数）。/lit8 表示第二个操作数直接用一个小常数（8 位），节省一条"先加载常数"的指令。',
            },
            {
              question: 'move-object v1, p0 会改变 p0 的值吗？',
              options: ['会，两者互换', '不会，只是把 p0 的值复制一份给 v1', '取决于 p0 的类型'],
              answer: 1,
              explanation: 'move 系列都是"复制"。源寄存器完全不受影响。这也是新手最容易理解的错误之一。',
            },
            {
              question: 'iget-object 里的 i 代表什么？',
              options: ['integer 整数', 'instance 实例（需要从某个对象里读）', 'immediate 立即数'],
              answer: 1,
              explanation: 'i = instance，表示这是"实例字段"，操作数里必然要有一个对象寄存器。对应的 s = static，读静态字段不需要对象。',
            },
            {
              question: 'invoke-virtual {v0, v1}, ...println(...)V 里的 V 表示？',
              options: ['返回 void（没有返回值）', '参数是 void', '返回 object'],
              answer: 0,
              explanation: '方法签名最后那个字母是返回类型描述符。V = void，I = int，Z = boolean，Lxxx; = 对象。返回 void 就不需要 move-result。',
            },
          ]}
        />
      }
    >
      <PlainTalk>
        你不用背指令。Smali 的指令名都是"拼出来的"：<Text strong>动作 + 类型 + 变体</Text>。
        学会拆开看，任何一条陌生指令都能读个大概。这三步用熟了，读指令就和读英文单词差不多。
      </PlainTalk>

      <Title level={3}>三步读法：一条指令怎么拆</Title>
      <DecodeFigure
        instruction="add-int/lit8 v0, v0, 0x1"
        pieces={[
          { text: 'add', kind: 'action' },
          { text: '-int/lit8', kind: 'type' },
          { text: ' v0, v0, 0x1', kind: 'operand' },
        ]}
        translation="v0 = v0 + 1（就是 i++）"
      />
      <Space wrap size={[16, 8]} style={{ marginBottom: 8 }}>
        <Tag color="blue">动作：add 加法</Tag>
        <Tag color="green">类型：-int 整数</Tag>
        <Tag color="cyan">变体：/lit8 第二个数是小常数</Tag>
        <Tag color="orange">操作数：结果放 v0，源是 v0 和常数 1</Tag>
      </Space>

      <Title level={3}>动手：一起读六条指令</Title>
      <Paragraph type="secondary">点任意一个，看它怎么被三步拆开。建议先自己心里读一遍，再看。</Paragraph>

      <Space wrap style={{ marginBottom: 16 }}>
        {examples.map((e) => (
          <Button
            key={e.id}
            type={activeId === e.id ? 'primary' : 'default'}
            size="small"
            onClick={() => setActiveId(e.id)}
          >
            {e.opcode}
          </Button>
        ))}
      </Space>

      <Card
        title={<Text code style={{ fontSize: 14 }}>{ex.whole}</Text>}
        style={{ marginBottom: 16 }}
      >
        <Row gutter={[16, 16]}>
          <Col xs={24} md={8}>
            <Card size="small" type="inner" title={<Space><Tag color="blue">第 1 步</Tag>拆名字</Space>}>
              <Text code>{ex.step1.suffix}</Text>
              <Paragraph style={{ marginTop: 6, marginBottom: 0, fontSize: 13 }}>{ex.step1.meaning}</Paragraph>
            </Card>
          </Col>
          <Col xs={24} md={8}>
            <Card size="small" type="inner" title={<Space><Tag color="orange">第 2 步</Tag>数操作数</Space>}>
              <Text code>{ex.step2.operands}</Text>
              <Paragraph style={{ marginTop: 6, marginBottom: 0, fontSize: 13 }}>{ex.step2.meaning}</Paragraph>
            </Card>
          </Col>
          <Col xs={24} md={8}>
            <Card size="small" type="inner" title={<Space><Tag color="green">第 3 步</Tag>翻译成句</Space>}>
              <Text code>{ex.step3.result}</Text>
              <Paragraph style={{ marginTop: 6, marginBottom: 0, fontSize: 13 }}>{ex.step3.meaning}</Paragraph>
            </Card>
          </Col>
        </Row>

        <Alert
          type="success"
          showIcon
          style={{ marginTop: 16 }}
          title={
            <>
              <Text strong>心里念：</Text>
              {ex.humanRead}
            </>
          }
        />
      </Card>

      <Title level={3}>指令名的"词根表"</Title>
      <Paragraph type="secondary">记不住具体指令没关系，记住这些词根，遇到新指令也能拆：</Paragraph>
      <figure style={{ margin: '0 0 16px' }}>
        <svg viewBox="0 0 760 210" style={{ width: '100%', height: 'auto', display: 'block', background: '#fbfcfe', borderRadius: 10, border: '1px solid #eef0f4', padding: 6, boxSizing: 'border-box' }}>
          {/* 四行词根，每行一个色带 */}
          {[
            { label: '动作', c: '#1890ff', items: ['move 搬', 'const 装常数', 'add/sub 加减', 'mul/div 乘除', 'cmp 比较', 'if 条件跳', 'goto 跳转', 'invoke 调用', 'get/put 读写', 'new 创建'] },
            { label: '类型', c: '#52c41a', items: ['-int', '-long', '-float', '-double', '-object', '-wide'] },
            { label: '前缀', c: '#fa8c16', items: ['i = instance 要对象', 's = static 不要对象'] },
            { label: '变体', c: '#722ed1', items: ['/2addr 兼作源', '/lit8 小常数', '/lit16 小常数', '/16 宽编号'] },
          ].map((row, ri) => (
            <g key={row.label}>
              <rect x={6} y={10 + ri * 48} width={62} height={40} rx={6} fill={row.c} opacity={0.14} />
              <text x={37} y={34 + ri * 48} textAnchor="middle" fontSize={12} fontWeight={700} fill={row.c}>{row.label}</text>
              {row.items.slice(0, 7).map((it, i) => {
                const isWide = row.label === '前缀';
                const w = isWide ? 210 : 90;
                const gapX = isWide ? 218 : 96;
                return (
                  <g key={it}>
                    <rect x={76 + i * gapX} y={18 + ri * 48} width={w} height={24} rx={4} fill="#fff" stroke={row.c} strokeWidth={1} />
                    <text x={76 + i * gapX + w / 2} y={34 + ri * 48} textAnchor="middle" fontSize={isWide ? 10 : 9} fill={row.c}>{it}</text>
                  </g>
                );
              })}
            </g>
          ))}
          <text x={6} y={200} fontSize={10} fill="#8c8c8c">遇到陌生指令：按 - 和 / 切开，左边是动作、右边是类型或变体</text>
        </svg>
      </figure>

      <Title level={3} style={{ marginTop: 24 }}>
        三条"看起来简单、其实有坑"的指令
      </Title>
      {/* 三个坑：用图说，不用文字说 */}
      <figure style={{ margin: '0 0 16px' }}>
        <svg viewBox="0 0 760 150" style={{ width: '100%', height: 'auto', display: 'block', background: '#fbfcfe', borderRadius: 10, border: '1px solid #eef0f4', padding: 6, boxSizing: 'border-box' }}>
          {/* 坑1：invoke */}
          <rect x={6} y={8} width={240} height={134} rx={8} fill="#fff1f0" stroke="#ff4d4f" strokeWidth={1.2} />
          <text x={20} y={28} fontSize={12} fontWeight={700} fill="#cf1322">① invoke</text>
          <text x={20} y={48} fontSize={9.5} fontFamily="monospace" fill="#722ed1">{'invoke-virtual {v0}'}</text>
          <text x={20} y={64} fontSize={9.5} fontFamily="monospace" fill="#ff4d4f">move-result v1  ← 必须紧跟</text>
          <text x={20} y={86} fontSize={9} fill="#cf1322">✗ 漏掉 → 返回值丢失（悬空）</text>

          {/* 坑2：move */}
          <rect x={258} y={8} width={240} height={134} rx={8} fill="#e6f7ff" stroke="#1890ff" strokeWidth={1.2} />
          <text x={272} y={28} fontSize={12} fontWeight={700} fill="#096dd9">② move</text>
          <rect x={272} y={40} width={56} height={22} rx={4} fill="#fff" stroke="#1890ff" />
          <text x={300} y={56} textAnchor="middle" fontSize={9} fontFamily="monospace" fill="#096dd9">v1=3</text>
          <text x={334} y={56} fontSize={10} fill="#52c41a">← 复制</text>
          <rect x={272} y={70} width={56} height={22} rx={4} fill="#fff" stroke="#1890ff" />
          <text x={300} y={86} textAnchor="middle" fontSize={9} fontFamily="monospace" fill="#096dd9">p0=3</text>
          <text x={334} y={86} fontSize={9} fill="#52c41a">源不变</text>
          <text x={272} y={112} fontSize={9} fill="#cf1322">✗ 不是交换</text>

          {/* 坑3：if */}
          <rect x={510} y={8} width={240} height={134} rx={8} fill="#fff7e6" stroke="#fa8c16" strokeWidth={1.2} />
          <text x={524} y={28} fontSize={12} fontWeight={700} fill="#d46b08">③ if-xx</text>
          <text x={524} y={48} fontSize={9.5} fontFamily="monospace" fill="#d46b08">if-le → goto :else</text>
          <text x={524} y={70} fontSize={9} fill="#8c8c8c">Java: if (a &gt; b)</text>
          <text x={524} y={84} fontSize={9} fill="#52c41a">↓ 条件取反</text>
          <text x={524} y={98} fontSize={9.5} fontFamily="monospace" fill="#d46b08">if (a &lt;= b)</text>
          <text x={524} y={124} fontSize={9} fill="#cf1322">✗ 看到 if 先取反</text>
        </svg>
        <figcaption style={{ marginTop: 6, fontSize: 12, color: '#8c8c8c' }}>
          三张图分别对应"返回值悬空""复制不是交换""条件取反"，都是读真实代码时最容易踩的地方。
        </figcaption>
      </figure>

      <Card style={{ marginTop: 24, background: '#fafafa' }}>
        <Space>
          <ExperimentOutlined style={{ color: '#fa541c' }} />
          <Text strong>下一步：用实验室自己验证</Text>
        </Space>
        <Paragraph style={{ margin: '8px 0 0' }}>
          把上面任意一条指令扔进实验室，改一改寄存器，跑一遍，看寄存器面板怎么变。
          亲眼看到"指令 → 寄存器变化"，比看十遍解释都管用。
        </Paragraph>
        <Button type="primary" icon={<RightOutlined />} onClick={() => navigate('/playground')}>
          去实验室试
        </Button>
      </Card>

      <div style={{ marginTop: 16 }}>
        <CodePane
          source={`# 一段典型的 Smali，试着用三步法逐行读
.method public static demo(I)I
    .locals 1

    const/4 v0, 0x0       # v0 = 0
    add-int v0, v0, p0    # v0 = v0 + p0
    return v0             # 返回 v0
.end method`}
          fontSize={13}
        />
      </div>
    </LessonShell>
  );
};

export default ReadingPage;
