import React from 'react';
import { Typography, Card, Row, Col, Alert, Table } from 'antd';
import LessonShell from '../../components/lesson/LessonShell';
import { FieldMatrixFigure, ArrayOperandFigure } from '../../components/lesson/figures';
import { PlainTalk, SelfQuiz, TranslateBlock } from '../../components/lesson/explain';
import CodePane from '../../components/smali/CodePane';

const { Paragraph, Text, Title } = Typography;

const fieldSample = `.class public LPerson;
.super Ljava/lang/Object;

.field private name:Ljava/lang/String;
.field private static count:I

.method public getName()Ljava/lang/String;
    .locals 1
    iget-object v0, p0, LPerson;->name:Ljava/lang/String;
    return-object v0
.end method

.method public setName(Ljava/lang/String;)V
    .locals 0
    iput-object p1, p0, LPerson;->name:Ljava/lang/String;
    return-void
.end method

.method public static getCount()I
    .locals 1
    sget v0, LPerson;->count:I
    return v0
.end method`;

const arraySample = `.method public static demo()I
    .locals 4

    const/4 v0, 0x3              # 长度 3
    new-array v1, v0, [I        # v1 = new int[3]
    const/4 v2, 0x0              # 下标 0
    const/4 v0, 0x7              # 值 7
    aput v0, v1, v2             # v1[0] = 7
    const/4 v2, 0x1              # 下标 1
    const/4 v0, 0x8              # 值 8
    aput v0, v1, v2             # v1[1] = 8
    aget v0, v1, v2             # v0 = v1[1]
    array-length v3, v1         # v3 = v1.length
    return v0
.end method`;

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

    <Card title="一个完整类：字段 + 三个方法" styles={{ body: { padding: 0 } }} style={{ marginTop: 12 }}>
      <CodePane source={fieldSample} fontSize={12.5} />
    </Card>

    <Title level={3} style={{ marginTop: 24 }}>
      二、数组：四个基本操作
    </Title>
    <Table
      size="small"
      pagination={false}
      rowKey="op"
      dataSource={[
        { op: 'new-array vA, vB, [I', plain: '分配长度 vB 的数组，引用放 vA', java: 'new int[n]' },
        { op: 'aget vA, vB, vC', plain: 'vA = vB[vC]', java: 'arr[i]' },
        { op: 'aput vA, vB, vC', plain: 'vB[vC] = vA', java: 'arr[i] = x' },
        { op: 'array-length vA, vB', plain: 'vA = vB.length', java: 'arr.length' },
      ]}
      columns={[
        { title: '指令', dataIndex: 'op', render: (v) => <Text code>{v}</Text> },
        { title: '人话', dataIndex: 'plain' },
        { title: 'Java', dataIndex: 'java' },
      ]}
    />
    <ArrayOperandFigure />
    <Alert
      type="warning"
      showIcon
      style={{ marginTop: 10 }}
      title="数组指令的操作数顺序和直觉相反"
      description='aget / aput 的第一个操作数不是"目标"，而是数组或值：aget 是"结果放哪"，aput 是"要写的值"。被修改的永远是数组元素本身。'
    />

    <Card title="数组读写完整例子" styles={{ body: { padding: 0 } }} style={{ marginTop: 12 }}>
      <CodePane source={arraySample} fontSize={12.5} />
    </Card>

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
