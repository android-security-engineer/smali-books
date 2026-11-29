import React from 'react';
import { Typography, Row, Col, Alert } from 'antd';
import LessonShell from '../../components/lesson/LessonShell';
import { FieldMatrixFigure, ArrayOperandFigure } from '../../components/lesson/figures';
import FieldAccessAnimCard from '../../components/lesson/FieldAccessAnim';
import { PlainTalk, SelfQuiz, TranslateBlock } from '../../components/lesson/explain';

const { Paragraph, Text, Title } = Typography;

const FieldPage: React.FC = () => (
  <LessonShell
    lessonId="field"
    goals={[
      '看到 iget/iput/sget/sput 一眼知道是"读/写、实例/静态"',
      '看懂字段引用 L类;->字段名:类型 的写法',
      '掌握数组的四个基本操作：new-array / aget / aput / array-length',
    ]}
    quiz={
      <SelfQuiz
        items={[
          {
            question: 'sget 和 iget 的区别是什么？',
            options: ['sget 读静态字段（不用对象），iget 读实例字段（需要对象）', 'sget 是"慢的 get"，iget 是"快的 get"', '两者完全一样，只是编译器喜好'],
            answer: 0,
            explanation: 's = static（静态），不需要对象；i = instance（实例），操作数里必须有对象寄存器。"sget"这个首字母对应 static，很好记。',
          },
          {
            question: 'aput v0, v1, v2 是哪一边被修改？',
            options: ['v0', 'v1', 'v2'],
            answer: 1,
            explanation: 'aput 是"把 v0 写进数组 v1 的下标 v2 处"，所以被修改的是数组 v1 的元素。不像普通"第一个操作数是目标"的规则——数组指令是例外。',
          },
          {
            question: 'Ljava/lang/String; 在字段引用 LPerson;->name:Ljava/lang/String; 里表示什么？',
            options: ['name 字段的类型是 String', 'name 字段属于 String 类', 'name 是静态字段'],
            answer: 0,
            explanation: '字段引用的格式是 L类;->字段名:类型。冒号后面那个是字段的类型，这里是 String 对象类型。',
          },
        ]}
        />
      }
    >
    <PlainTalk>
      字段和数组都是"从一个地方取值 / 往一个地方放值"。记住两个字母就够了：
      <Text strong>i = 实例（要对象）</Text>，<Text strong>s = 静态（不要对象）</Text>；
      <Text strong>get = 读</Text>，<Text strong>put = 写</Text>。剩下的只是类型后缀。
    </PlainTalk>

    <FieldMatrixFigure />
    <FieldAccessAnimCard />
    <Title level={3}>一、字段：4 个字母拼出来的</Title>
    <Row gutter={[10, 10]}>
      {[
        ['iget', '读实例字段', 'iget v0, p0, LPerson;->name:...', '#1890ff'],
        ['iput', '写实例字段', 'iput v0, p0, LPerson;->name:...', '#1890ff'],
        ['sget', '读静态字段', 'sget v0, LPerson;->count:I', '#52c41a'],
        ['sput', '写静态字段', 'sput v0, LPerson;->count:I', '#52c41a'],
      ].map(([op, plain, example, color]) => (
        <Col xs={24} sm={12} md={6} key={op}>
          <div style={{ border: `1px solid #f0f0f0`, borderTop: `3px solid ${color}`, borderRadius: 8, padding: 10, height: '100%' }}>
            <Text code>{op}</Text>
            <div style={{ fontWeight: 600, marginTop: 4 }}>{plain}</div>
            <div style={{ fontFamily: 'monospace', fontSize: 11, color: '#8c8c8c', marginTop: 4, wordBreak: 'break-all' }}>
              {example}
            </div>
          </div>
        </Col>
      ))}
    </Row>

    <Paragraph style={{ marginTop: 12 }}>
      还有类型后缀：<Text code>-object</Text> 表示字段是对象、<Text code>-wide</Text> 表示 64 位、
      <Text code>-boolean / -byte / -char / -short</Text> 表示原始类型。不写后缀默认是 int。
    </Paragraph>

    <TranslateBlock
      title="读字段 vs 写字段"
      java={'// 读\nString n = this.name;\n\n// 写\nthis.name = n;'}
      smali={'.method getName()Ljava/lang/String;\n    iget-object v0, p0, LPerson;->name:Ljava/lang/String;\n\n.method setName(Ljava/lang/String;)V\n    iput-object p1, p0, LPerson;->name:Ljava/lang/String;'}
      note="p0 = this（实例方法）；p1 = 参数 name。iget 把字段读到寄存器，iput 把寄存器写回字段。"
    />


    <Title level={3} style={{ marginTop: 24 }}>
      二、数组：四个基本操作
    </Title>
    <ArrayOperandFigure />

    {/* 数组完整流程：四步一张图，替代一整段示例代码 */}
    <figure style={{ margin: '8px 0 14px' }}>
      <svg viewBox="0 0 760 118" style={{ width: '100%', height: 'auto', display: 'block', background: '#fbfcfe', borderRadius: 8, border: '1px solid #eef0f4', padding: 4, boxSizing: 'border-box' }}>
        <defs>
          <marker id="af-ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#bfbfbf" />
          </marker>
        </defs>
        {[
          { t: '① 分配', smali: 'new-array v1, v0, [I', java: 'new int[3]', c: '#2f54eb' },
          { t: '② 写元素', smali: 'aput v0, v1, v2', java: 'arr[i] = 7', c: '#fa8c16' },
          { t: '③ 读元素', smali: 'aget v0, v1, v2', java: 'x = arr[i]', c: '#52c41a' },
          { t: '④ 取长度', smali: 'array-length v3, v1', java: 'arr.length', c: '#722ed1' },
        ].map((step, i) => {
          const x = 6 + i * 186;
          return (
            <g key={step.t}>
              <rect x={x} y={22} width={166} height={78} rx={8} fill="#fff" stroke={step.c} strokeWidth={1.8} />
              <rect x={x} y={22} width={166} height={22} rx={8} fill={step.c} opacity={0.12} />
              <text x={x + 83} y={38} textAnchor="middle" fontSize={11} fontWeight={700} fill={step.c}>{step.t}</text>
              <text x={x + 83} y={62} textAnchor="middle" fontSize={9.5} fontFamily="monospace" fill="#333">{step.smali}</text>
              <text x={x + 83} y={82} textAnchor="middle" fontSize={9} fill="#8c8c8c" fontFamily="monospace">{step.java}</text>
              {i < 3 && <line x1={x + 168} y1={60} x2={x + 180} y2={60} stroke="#bfbfbf" strokeWidth={1.5} markerEnd="url(#af-ar)" />}
            </g>
          );
        })}
        <text x={6} y={112} fontSize={10} fill="#8c8c8c">四个动作覆盖了读写数组的全部需求；数组本身也是对象（引用占一个寄存器）</text>
      </svg>
    </figure>
    <Alert
      type="warning"
      showIcon
      style={{ marginTop: 10 }}
      title="数组指令的操作数顺序和直觉相反"
      description='aget / aput 的第一个操作数不是"目标"，而是数组或值：aget 是"结果放哪"，aput 是"要写的值"。被修改的永远是数组元素本身。'
    />


    <div style={{ marginTop: 16 }}>
      <Title level={5}>💡 记忆口诀</Title>
      <Paragraph type="secondary" style={{ marginBottom: 0 }}>
        <Text strong>i 有对象，s 没对象</Text>；<Text strong>get 往寄存器拿，put 往别处放</Text>；
        <Text strong>a 是 array，先记"数组"再记操作数顺序</Text>。
      </Paragraph>
    </div>
  </LessonShell>
);

export default FieldPage;
