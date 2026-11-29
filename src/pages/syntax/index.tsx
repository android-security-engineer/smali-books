import React from 'react';
import { Typography, Card, Row, Col, Table, Tag, Space, Alert, Collapse } from 'antd';
import CodePane from '../../components/smali/CodePane';
import LessonShell from '../../components/lesson/LessonShell';
import { DescriptorFigure, MethodSkeletonFigure } from '../../components/lesson/figures';
import { SelfQuiz } from '../../components/lesson/explain';

const { Title, Paragraph, Text } = Typography;

const descriptorTable = [
  { desc: 'V', java: 'void', regs: '0', note: '只能作为返回类型' },
  { desc: 'Z', java: 'boolean', regs: '1', note: '0 = false，非 0 = true' },
  { desc: 'B', java: 'byte', regs: '1' },
  { desc: 'S', java: 'short', regs: '1' },
  { desc: 'C', java: 'char', regs: '1', note: 'UTF-16 字符，存为 int' },
  { desc: 'I', java: 'int', regs: '1', note: '最常用的类型' },
  { desc: 'J', java: 'long', regs: '2', note: '占两个寄存器！' },
  { desc: 'F', java: 'float', regs: '1' },
  { desc: 'D', java: 'double', regs: '2', note: '占两个寄存器！' },
  { desc: 'Lcom/example/Foo;', java: 'Foo（对象）', regs: '1', note: '对象引用' },
  { desc: '[I', java: 'int[]', regs: '1', note: '数组也是对象引用' },
  { desc: '[Ljava/lang/String;', java: 'String[]', regs: '1' },
];

const registerSample = `.method public static foo(II)I
    .locals 1
    # locals=1, 参数 I+I 占 2 个寄存器
    # 总共 3 个寄存器：v0(局部) v1(=p0) v2(=p1)
    add-int v0, p0, p1
    return v0
.end method`;

const mainWorkflow = `# 一个典型的 Smali 文件（简化版）
.class public Lcom/example/Main;
.super Ljava/lang/Object;
.source "Main.java"

# 字段
.field private static count:I

# 方法
.method public static main([Ljava/lang/String;)V
    .locals 2
    sget-object v0, Ljava/lang/System;->out:Ljava/io/PrintStream;
    const-string v1, "hello"
    invoke-virtual {v0, v1}, Ljava/io/PrintStream;->println(Ljava/lang/String;)V
    return-void
.end method`;

const directives: Array<{ d: string; meaning: string; example: string }> = [
  { d: '.class', meaning: '声明类的访问标志与类名', example: '.class public Lcom/example/Main;' },
  { d: '.super', meaning: '声明父类', example: '.super Ljava/lang/Object;' },
  { d: '.source', meaning: '原始源码文件名（调试信息）', example: '.source "Main.java"' },
  { d: '.implements', meaning: '声明实现的接口', example: '.implements Ljava/lang/Runnable;' },
  { d: '.field', meaning: '声明字段', example: '.field private name:Ljava/lang/String;' },
  { d: '.method', meaning: '方法开始，后接访问标志+签名', example: '.method public static main([Ljava/lang/String;)V' },
  { d: '.end method', meaning: '方法结束', example: '.end method' },
  { d: '.locals', meaning: '声明局部寄存器个数（不含参数）', example: '.locals 2' },
  { d: '.registers', meaning: '声明总寄存器个数（含参数）', example: '.registers 5' },
  { d: '.param', meaning: '给参数起名字（方便阅读，可有可无）', example: '.param p1, "name"' },
  { d: '.line', meaning: '标记对应 Java 源码行号（调试信息）', example: '.line 12' },
  { d: '.prologue / .epilogue', meaning: '方法序言/尾声调试标记', example: '.prologue' },
  { d: '.annotation', meaning: '注解', example: '.annotation runtime Ljava/lang/Override;' },
  { d: '.catch', meaning: '异常处理区域声明', example: '.catch Ljava/lang/Exception; {:try_start .. :try_end} :handler' },
];

const SyntaxPage: React.FC = () => {
  return (
      <LessonShell
        lessonId="syntax"
        headerMode="breadcrumb"
        goals={[
          '认出 .class / .super / .field / .method 这些骨架指令的作用',
          '把 L...; 描述符翻译成类名，把 [I 认成 int 数组',
          '拿到一个方法，能算出它有几个寄存器',
        ]}
        quiz={
        <SelfQuiz
          items={[
            { question: 'Ljava/util/List; 这个描述符表示什么？', options: ['变量名', 'java.util.List 这个类', '一个 List 方法'], answer: 1, explanation: 'L 开头表示"这是一个类"，中间包名和类名用 / 分隔，末尾 ; 结束。' },
            { question: '.locals 2 表示什么？', options: ['总寄存器 2 个', '局部变量寄存器 2 个（参数另算）', '两个参数'], answer: 1, explanation: '总寄存器 = .locals + 参数占用数。只声明总数要用 .registers。' },
            { question: '方法体最后为什么一定要有 return？', options: ['习惯而已', '执行流必须显式结束，否则 Dalvik 会报错', '为了对齐'], answer: 1, explanation: 'void 用 return-void，有值用 return / return-object / return-wide。' },
          ]}
        />
        }
      >
      <div>
        <Title level={2}>📐 文件结构与类型描述符</Title>
        <Paragraph>
          Smali 是 Dalvik 字节码的"人类可读"汇编形式。看懂一个 Smali 文件，只要掌握三件事：
          <Text strong>文件骨架</Text>、<Text strong>类型描述符</Text>、<Text strong>寄存器分配</Text>。
        </Paragraph>

        <Alert
          type="info"
          showIcon
          message="一句话总结"
          description="Smali 用「L...;」表示类，「[...」表示数组，用 .method/.locals 等指令搭骨架，用 p/v 寄存器管数据，用 if/goto 管流程。"
          style={{ marginBottom: 20 }}
        />

        <Row gutter={[20, 20]}>
          <Col xs={24} lg={12}>
            <Card title="🗂 一个 Smali 文件的完整骨架" styles={{ body: { padding: 0 } }}>
              <CodePane source={mainWorkflow} fontSize={12.5} />
            </Card>
          </Col>
          <Col xs={24} lg={12}>
            <DescriptorFigure />
            <Card title="🏷 类型描述符对照表">
              <Table
                size="small"
                pagination={false}
                dataSource={descriptorTable.map((d) => ({ ...d, key: d.desc }))}
                scroll={{ x: 520 }}
                columns={[
                  { title: '描述符', dataIndex: 'desc', width: 170, render: (v) => <Text code style={{ fontSize: 12 }}>{v}</Text> },
                  { title: 'Java 类型', dataIndex: 'java', width: 140 },
                  {
                    title: '占寄存器',
                    dataIndex: 'regs',
                    width: 70,
                    render: (v) => <Tag color={v === '2' ? 'red' : 'default'}>{v}</Tag>,
                  },
                  { title: '说明', dataIndex: 'note', render: (v) => <span style={{ color: '#666', fontSize: 12 }}>{v ?? ''}</span> },
                ]}
              />
              <Alert
                style={{ marginTop: 12 }}
                type="warning"
                showIcon
                message="最容易踩的坑：long 和 double 占两个寄存器"
                description="所以在方法参数列表里，long 会让后面的 p 编号整体后移一位。写 Smali 时算错寄存器数是最高频的错误。"
              />
            </Card>
          </Col>
        </Row>

        <Row gutter={[20, 20]} style={{ marginTop: 20 }}>
          <Col xs={24} lg={12}>
            <MethodSkeletonFigure />
          <Card title="🧮 .locals 与寄存器分配：手算一遍" style={{ height: '100%' }}>
              <Paragraph>
                规则非常简单：<Text strong>总寄存器 = .locals + 参数寄存器</Text>，其中
                实例方法多一个 <Text code>this</Text>。
              </Paragraph>
              <CodePane source={registerSample} fontSize={12.5} showLineNumbers={false} />
              <Paragraph style={{ marginTop: 8 }}>
                上例：<Text code>.locals 1</Text> + 参数 <Text code>I+I</Text> = 2 → 共 3 个寄存器。
                <Text strong>v0</Text> 是局部变量，<Text strong>v1/p0</Text> 和 <Text strong>v2/p1</Text> 是同一组寄存器的两个名字。
              </Paragraph>
              <Paragraph type="secondary" style={{ marginBottom: 0 }}>
                想让 long 参数占两个寄存器？把签名改成 <Text code>(JI)I</Text> 就知道了。
              </Paragraph>
            </Card>
          </Col>
          <Col xs={24} lg={12}>
            <Card title="🔧 常用指令（directive）速览">
              <Table
                size="small"
                pagination={false}
                scroll={{ x: 300 }}
                dataSource={directives}
                rowKey="d"
                columns={[
                  { title: '指令', dataIndex: 'd', width: 150, render: (v) => <Text code style={{ fontSize: 12 }}>{v}</Text> },
                  { title: '作用', dataIndex: 'meaning', render: (v) => <span style={{ fontSize: 12 }}>{v}</span> },
                ]}
                expandable={{
                  expandedRowRender: (r) => (
                    <div style={{ fontFamily: 'monospace', fontSize: 11.5, color: '#666' }}>{r.example}</div>
                  ),
                }}
              />
            </Card>
          </Col>
        </Row>

        <Card title="📖 访问标志（access flags）" style={{ marginTop: 20 }}>
          <Paragraph type="secondary">
            出现在 <Text code>.class</Text>、<Text code>.field</Text>、<Text code>.method</Text> 后面，可以组合使用。
          </Paragraph>
          <Row gutter={[12, 12]}>
            {[
              ['public', '公开'],
              ['private', '私有'],
              ['protected', '受保护'],
              ['static', '静态'],
              ['final', '不可变/不可重写'],
              ['synchronized', '同步方法'],
              ['native', '本地方法（无方法体）'],
              ['abstract', '抽象方法（无方法体）'],
              ['constructor', '构造函数（配合 .method 使用）'],
              ['synthetic', '编译器生成的合成成员'],
              ['enum', '枚举'],
            ].map(([flag, meaning]) => (
              <Col xs={12} sm={8} md={6} key={flag}>
                <div style={{ border: '1px solid #f0f0f0', borderRadius: 6, padding: '8px 10px' }}>
                  <Text code style={{ fontSize: 12 }}>{flag}</Text>
                  <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{meaning}</div>
                </div>
              </Col>
            ))}
          </Row>
        </Card>

        <Collapse
          style={{ marginTop: 20 }}
          items={[
            {
              key: '1',
              label: '为什么 Smali 里类名要写成 Lcom/example/Main; 这种奇怪形式？',
              children: (
                <Paragraph style={{ marginBottom: 0 }}>
                  这是 JVM/Dalvik 描述符规范：<Text code>L</Text> 开头表示「这是一个类」，中间用 <Text code>/</Text> 分隔包名，
                  最后用 <Text code>;</Text> 结束。数组前面加 <Text code>[</Text>。这套描述符在方法签名里无法省略（
                  因为签名是机器生成的），但让你读起来更"正式"。
                </Paragraph>
              ),
            },
            {
              key: '2',
              label: '所有文件都必须写 .locals 吗？.registers 和 .locals 怎么选？',
              children: (
                <Paragraph style={{ marginBottom: 0 }}>
                  必须有其中之一。<Text code>.locals N</Text> 表示「局部寄存器 N 个」，参数寄存器由签名自动推算；
                  <Text code>.registers N</Text> 表示「总寄存器 N 个」，参数占用会从里面扣。
                  实际反编译产物（apktool 等）大多用 <Text code>.locals</Text>，因为更不容易算错。
                </Paragraph>
              ),
            },
            {
              key: '3',
              label: '为什么方法最后一定要有 return 指令？',
              children: (
                <Paragraph style={{ marginBottom: 0 }}>
                  Dalvik 是解释执行的，执行流必须显式结束。没有 return 指令，虚拟机执行到方法末尾会报错。
                  void 方法用 <Text code>return-void</Text>，有返回值的方法用 <Text code>return</Text> /
                  <Text code>return-object</Text> / <Text code>return-wide</Text>。
                </Paragraph>
              ),
            },
          ]}
        />

        <Card title="🎯 现在去实战" style={{ marginTop: 20 }}>
          <Space>
            <Text>去「🧪 Smali 实验室」把上面的代码亲手改一改、跑一跑</Text>
          </Space>
        </Card>
      </div>
  
      </LessonShell>
    );
};

export default SyntaxPage;
