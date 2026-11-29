import React, { useState } from 'react';
import { Typography, Card, Row, Col, Table, Alert, Segmented } from 'antd';
import LessonShell from '../../components/lesson/LessonShell';
import { PlainTalk, SelfQuiz, TranslateBlock } from '../../components/lesson/explain';
import InvokeFlowAnim from '../../components/lesson/InvokeFlowAnim';
import CodePane from '../../components/smali/CodePane';
import RegisterBoard from '../../components/smali/RegisterBoard';
import { parseMethod } from '../../engine/parser';

const { Paragraph, Text, Title } = Typography;

const invokeKinds: Array<{ kind: string; plain: string; when: string; java: string; color: string }> = [
  {
    kind: 'invoke-virtual',
    plain: '调用普通实例方法。虚拟机按"对象的真实类型"去找方法（多态就靠它）。',
    when: '最常用。看到 obj.method() 基本都是它。',
    java: 'sb.append("x")',
    color: '#722ed1',
  },
  {
    kind: 'invoke-direct',
    plain: '直接调用，不做"按对象类型查找"。',
    when: '构造函数 <init> 和 private 方法。',
    java: 'new Foo()',
    color: '#eb2f96',
  },
  {
    kind: 'invoke-static',
    plain: '调用静态方法。不需要对象。',
    when: '签名里有 static 的方法。',
    java: 'Math.max(1, 2)',
    color: '#1890ff',
  },
  {
    kind: 'invoke-super',
    plain: '调用父类的实现。',
    when: 'super.foo() 这种写法。',
    java: 'super.foo()',
    color: '#13c2c2',
  },
  {
    kind: 'invoke-interface',
    plain: '调用接口里声明的方法。',
    when: '对象变量的类型是接口时。',
    java: 'list.add(x)',
    color: '#fa8c16',
  },
];

const sampleSmali = `.method public static main()V
    .locals 3

    const-string v0, "Smali"
    const-string v1, " Books"
    new-instance v2, Ljava/lang/StringBuilder;
    invoke-direct {v2}, Ljava/lang/StringBuilder;-><init>()V
    invoke-virtual {v2, v0}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;
    move-result-object v2
    invoke-virtual {v2, v1}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;
    invoke-virtual {v2}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;
    move-result-object v2
    sget-object v0, Ljava/lang/System;->out:Ljava/io/PrintStream;
    invoke-virtual {v0, v2}, Ljava/io/PrintStream;->println(Ljava/lang/String;)V
    return-void
.end method`;

const InvokePage: React.FC = () => {
  const [kind, setKind] = useState('invoke-virtual');
    const method = parseMethod(sampleSmali);

  return (
    <LessonShell
      lessonId="invoke"
      goals={[
        '看懂 invoke 指令的每一部分：参数列表、目标方法、返回值类型',
        '分清五种 invoke 分派方式，知道什么时候用哪个',
        '记住 move-result 这个"隐形的第二步"，从此不再漏看返回值',
      ]}
      quiz={
        <SelfQuiz
          items={[
            {
              question: 'invoke-virtual {v0, v1}, ...println(...)V 中，v0 是什么？',
              options: ['第一个参数', '接收者对象（"谁"在执行这个方法）', '返回值放哪'],
              answer: 1,
              explanation: '实例方法调用的寄存器列表里，第 0 个永远是接收者对象（即 obj.method() 里的 obj），真正的参数从第 1 个开始。',
            },
            {
              question: '一个返回 int 的方法调用之后，必须紧跟什么？',
              options: ['move-result', 'move-result-object', '什么都不用'],
              answer: 0,
              explanation: '返回 int 用 move-result；返回对象才用 move-result-object；返回 void（签名结尾 V）则不需要。',
            },
            {
              question: '调用构造函数 <init> 用哪种分派？',
              options: ['invoke-virtual', 'invoke-direct', 'invoke-static'],
              answer: 1,
              explanation: '构造函数和 private 方法都用 invoke-direct，因为目标在编译期就确定了，不需要动态查找。',
            },
          ]}
        />
      }
    >
      <PlainTalk>
        方法调用在 Smali 里就是一句话：<Text strong>「让第 0 个寄存器里的对象，执行某方法，参数是后面的寄存器」</Text>。
        难点只有两个：一是返回值要另外一步取回，二是五种分派方式什么时候用哪种。
      </PlainTalk>

      <Title level={3}>一、invoke 的三个部分</Title>
      <CodePane
        source="invoke-virtual {v0, v1}, Ljava/io/PrintStream;->println(Ljava/lang/String;)V
#   ↑分派方式      ↑参数寄存器     ↑  类     ↑方法名    ↑参数类型 ↑返回类型"
        fontSize={13}
        showLineNumbers={false}
      />
      <Row gutter={[10, 10]} style={{ marginTop: 12 }}>
        {[
          ['{...}', '寄存器列表：第 0 个是"谁"（接收者），后面才是真正的参数'],
          ['->', '类名和方法名分开的符号'],
          ['(...)', '方法的参数类型（描述符写法）'],
          ['末尾字母', '返回类型：V=void，I=int，Z=boolean，Lxxx;=对象'],
        ].map(([k, v]) => (
          <Col xs={24} md={12} key={k}>
            <div style={{ border: '1px solid #f0f0f0', borderRadius: 8, padding: '8px 12px' }}>
              <Text code>{k}</Text>
              <div style={{ fontSize: 13, marginTop: 4 }}>{v}</div>
            </div>
          </Col>
        ))}
      </Row>

      <Title level={3} style={{ marginTop: 24 }}>
        二、五种分派方式：什么时候用哪个
      </Title>
      <Paragraph type="secondary">
        你不需要背全，但要认识它们。名字里的后半部分就是"怎么找这个方法"。
      </Paragraph>
      <Segmented
        options={invokeKinds.map((k) => k.kind.replace('invoke-', ''))}
        value={kind.replace('invoke-', '')}
        onChange={(v) => setKind('invoke-' + v)}
        style={{ marginBottom: 12 }}
      />
      {invokeKinds
        .filter((k) => k.kind === kind)
        .map((k) => (
          <Card key={k.kind} style={{ borderLeft: `4px solid ${k.color}` }} title={<Text code>{k.kind}</Text>}>
            <Paragraph>{k.plain}</Paragraph>
            <Row gutter={12}>
              <Col xs={24} md={12}>
                <Alert type="info" showIcon title="什么时候出现" description={k.when} />
              </Col>
              <Col xs={24} md={12}>
                <Alert type="success" showIcon title="Java 里大概长这样" description={<Text code>{k.java}</Text>} />
              </Col>
            </Row>
          </Card>
        ))}

      <Title level={3} style={{ marginTop: 24 }}>
        三、最容易漏的一步：move-result
      </Title>
      <InvokeFlowAnim />
      <Alert
        type="error"
        showIcon
        title="invoke 本身不接收返回值"
        description="方法调用的返回值必须用紧邻的 move-result 取出。返回对象用 move-result-object，返回 64 位用 move-result-wide，返回 void 则不需要。"
        style={{ marginBottom: 12 }}
      />
      <TranslateBlock
        title="Java 一行 → Smali 两行"
        java={'int len = str.length();'}
        smali={'.locals 1\ninvoke-virtual {p0}, Ljava/lang/String;->length()I\nmove-result v0        # ← 必须紧跟\n'}
        note="Java 里赋值和方法调用是一行，字节码里是两步：invoke 做调用，move-result 才把结果搬进寄存器。"
      />

      <Title level={3} style={{ marginTop: 24 }}>
        四、完整例子：一段字符串拼接
      </Title>
      <Row gutter={12}>
        <Col xs={24} lg={13}>
          <Card size="small" title="Smali 源码（逐行看 invoke / move-result 配对）" styles={{ body: { padding: 0 } }}>
            <CodePane source={sampleSmali} fontSize={11.5} />
          </Card>
        </Col>
        <Col xs={24} lg={11}>
          <Card size="small" title="寄存器在怎么变" style={{ height: '100%' }}>
            <RegisterBoard
              values={{ v0: '@PrintStream', v1: '" Books"', v2: '@StringBuilder(已拼好)' }}
              totalRegisters={method.totalRegisters}
              locals={method.locals}
              params={[]}
              compact
            />
            <div style={{ marginTop: 10, fontSize: 12, color: '#595959', lineHeight: 1.7 }}>
              <div>· <Text strong>v0</Text> 先装 PrintStream，最后被复用为字符串</div>
              <div>· <Text strong>v1</Text> 装每个字符串常量</div>
              <div>· <Text strong>v2</Text> 每次 append 都返回自己，所以能一路链式调用</div>
            </div>
          </Card>
        </Col>
      </Row>

      <div style={{ marginTop: 16 }}>
        <Table
          size="small"
          pagination={false}
          rowKey={(r) => JSON.stringify(r)}
          dataSource={[
            { k: '返回 void（...V）', v: '不需要 move-result' },
            { k: '返回 32 位数值/引用（...I / ...Z）', v: 'move-result' },
            { k: '返回对象（...Lxxx;）', v: 'move-result-object' },
            { k: '返回 64 位（...J / ...D）', v: 'move-result-wide' },
          ]}
          columns={[
            { title: '方法返回类型', dataIndex: 'k' },
            { title: '调用后要做什么', dataIndex: 'v' },
          ]}
        />
      </div>
    </LessonShell>
  );
};

export default InvokePage;
