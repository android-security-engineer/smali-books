import React from 'react';
import { Typography, Card, Row, Col, Space, Tag, Divider } from 'antd';
import LessonShell from '../../components/lesson/LessonShell';
import { TranslateBlock, PlainTalk, StepExplain, SelfQuiz } from '../../components/lesson/explain';
import CodePane from '../../components/smali/CodePane';
import JavaPane from '../../components/smali/JavaPane';

const { Title, Paragraph, Text } = Typography;

const obstacle1 = `// Java 源码
public int add(int a, int b) { return a + b; }`;

const obstacle2 = `// javap -c 出来的字节码
public int add(int, int);
  Code:
     0: iload_1
     1: iload_2
     2: iadd
     3: ireturn`;

const obstacle3 = `.method public add(II)I
    .locals 0
    add-int v0, p1, p2
    return v0
.end method`;

const IntroPage: React.FC = () => (
  <LessonShell
    lessonId="intro"
    quiz={
      <SelfQuiz
        items={[
          {
            question: 'Smali 和 Java 源码是什么关系？',
            options: [
              'Smali 是另一种 Java 方言',
              'Smali 是 Java 编译成字节码后的文本表示',
              'Smali 是 Java 的运行时库',
            ],
            answer: 1,
            explanation: 'Smali 不对应任何"源码"，它是 Dalvik 字节码（.dex）的可读文本形式。源码 → .class → .dex → .smali，越往后离人话越远。',
          },
          {
            question: '为什么反编译出来的 Smali 里看不到变量名 a、b？',
            options: [
              '因为 apktool 把变量名删了',
              '因为字节码里本来就没有变量名，只有寄存器编号',
              '因为作者加了混淆',
            ],
            answer: 1,
            explanation: '变量名只存在于 Java 源码层面。编译成字节码后，变量变成了"第几个寄存器"，名字信息除非有调试符号否则已经丢失。所以你看到的是 v0、p1 这类编号。',
          },
          {
            question: '下面哪个说法是对的？',
            options: [
              'Smali 里可以写 a + b 这样的表达式',
              'Smali 里每个指令只做一件小事，表达式必须拆成多条指令',
              'Smali 必须靠大括号来表示代码块',
            ],
            answer: 1,
            explanation: 'Smali 是"一条指令一个动作"的直线式代码。没有表达式、没有大括号，代码块靠标签和跳转来表示。',
          },
        ]}
      />
    }
    goals={[
      '说清楚 Smali 是什么、它和 Java 源码的关系',
      '知道为什么做 Android 逆向必须学它',
      '看懂一段 Smali 大概在干什么（哪怕还不懂细节）',
    ]}
  >
    <PlainTalk>
      把 Smali 想成「Java 代码被翻译成了另一种更啰嗦、但更精确的写法」。
      你不需要会写它，但必须能读它——就像看汽车维修手册，不用会造发动机，但要认识零件。
    </PlainTalk>

    <Title level={3}>一、Smali 到底是什么？</Title>
    <Paragraph>
      Android 应用最终运行的不是 Java 代码，而是 <Text strong>Dalvik 字节码</Text>（现在的 Android
      用的是 ART，但它仍然读取同一套 DEX 字节码格式）。Java 源码先被编译成
      <Text code>.class</Text>，再被打包转换成 <Text code>.dex</Text> 文件，装进 APK 里。
    </Paragraph>
    <Paragraph>
      <Text code>.dex</Text> 是一堆二进制数据，人没法直接读。于是有了 <Text strong>Smali</Text>——
      它是 Dalvik 字节码的一种<Text strong>人类可读的文本表示</Text>。一个 APK 用 apktool
      反编译后，解出来的那些 <Text code>.smali</Text> 文件，就是几乎所有 Android
      逆向工作（改逻辑、去广告、脱壳、找加密）的起点。
    </Paragraph>

    <div style={{ margin: '16px 0' }}>
      <Space wrap size={[8, 8]} align="center">
        <Tag color="blue">Java 源码 .java</Tag>
        <span>→</span>
        <Tag color="green">.class（JVM 字节码）</Tag>
        <span>→</span>
        <Tag color="orange">.dex（Dalvik 字节码，二进制）</Tag>
        <span>→</span>
        <Tag color="purple">.smali（文本形式，人能读）</Tag>
      </Space>
    </div>

    <Title level={3}>二、为什么不能直接用 Java 读懂它？</Title>
    <Paragraph>
      因为一个方法从「人写的代码」变成「机器执行的东西」，中间隔了三层，每一层都丢掉了一部分
      "人能看懂的信息"。看同一个加法方法的三层样子：
    </Paragraph>
    <Row gutter={16}>
      <Col xs={24} md={8}>
        <Card size="small" title={<Tag color="blue">① Java 源码</Tag>} styles={{ body: { padding: 0 } }}>
          <JavaPane source={obstacle1} />
        </Card>
      </Col>
      <Col xs={24} md={8}>
        <Card size="small" title={<Tag color="green">② class 字节码</Tag>} styles={{ body: { padding: 0 } }}>
          <CodePane source={obstacle2} fontSize={12} showLineNumbers={false} />
        </Card>
      </Col>
      <Col xs={24} md={8}>
        <Card size="small" title={<Tag color="purple">③ Smali</Tag>} styles={{ body: { padding: 0 } }}>
          <CodePane source={obstacle3} fontSize={12} showLineNumbers />
        </Card>
      </Col>
    </Row>
    <Paragraph style={{ marginTop: 12 }}>
      三层越往下，代码离"人话"越远：<Text strong>变量名没了</Text>（只剩 v0/p1 这种编号）、
      <Text strong>类型名变成了描述符</Text>（<Text code>I</Text> 代表 int）、
      <Text strong>表达式被拆成了单步操作</Text>（<Text code>a+b</Text> 变成一条 <Text code>add-int</Text>）。
      Smali 已经是这三层里最接近人的了——但它仍然是"机器的语言"，需要学习才能读懂。
    </Paragraph>

    <Divider />

    <Title level={3}>三、读懂 Smali 需要学会哪几件事？</Title>
    <Paragraph>
      把这门课拆开，其实只有四件事。本课程就是按照这个顺序组织的：
    </Paragraph>
    <StepExplain
      steps={[
        {
          title: '认字：文件骨架和类型描述符',
          body: '.class、.method、.locals 是什么；Ljava/lang/String; 怎么翻译成 String。第 1 章讲。',
        },
        {
          title: '记账：寄存器模型',
          body: '每个方法有一组寄存器 v0、v1…，参数放在 p0、p1…。看懂代码前必须先知道"值存在哪"。第 1 章讲。',
        },
        {
          title: '读句：每条指令在做什么',
          body: 'move 是搬运，add-int 是加法，invoke 是调方法。重点是掌握"怎么读"而不是背指令。第 2 章讲。',
        },
        {
          title: '看段：控制流和方法调用',
          body: '多个指令连起来，就是 if-else、循环、方法调用链。第 2~3 章讲。',
        },
      ]}
    />

    <TranslateBlock
      title="同一件事，两种语言的说法"
      java={'int x = 1 + 2;'}
      smali={'.locals 2\nconst/4 v0, 0x1\nconst/4 v1, 0x2\nadd-int v0, v0, v1'}
      note='注意 Smali 没有"表达式"的概念：1+2 这种写法不存在，必须先把 1 和 2 各自装进寄存器，再调用 add-int 相加。'
    />

    <Card style={{ background: '#fffbe6', border: '1px solid #ffe58f' }}>
      <Text strong>🔑 记住这一句就够入门了：</Text>
      <Paragraph style={{ marginBottom: 0, marginTop: 6 }}>
        <Text strong>Smali 里的每一条指令，都只做一件小事</Text>
        ——把某个值搬到某个寄存器、把两个寄存器加起来、跳转到某一行、或者调用一个方法。
        读 Smali 就是把这些小事一件件连起来，还原出"作者原本想干什么"。
      </Paragraph>
    </Card>

    <div style={{ marginTop: 24 }}>
      <Title level={4}>接下来：</Title>
      <Paragraph type="secondary">
        先去「0.2 术语表」把反复出现的黑话认全，再学「0.3 新手最常见的 7 个误解」，然后就可以正式读代码了。
      </Paragraph>
    </div>

  </LessonShell>
);

export default IntroPage;
