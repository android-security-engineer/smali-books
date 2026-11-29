import React from 'react';
import { Typography, Card, Divider } from 'antd';
import LessonShell from '../../components/lesson/LessonShell';
import { TranslateBlock, PlainTalk, StepExplain, SelfQuiz } from '../../components/lesson/explain';
import PipelineAnimFigure from '../../components/lesson/PipelineAnimFigure';

const { Title, Paragraph, Text } = Typography;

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

    <PipelineAnimFigure />

    <Title level={3}>二、为什么不能直接用 Java 读懂它？</Title>
    <Paragraph>同一个加法方法，每往下一层就丢掉一些「人能看懂的信息」：</Paragraph>
    <figure style={{ margin: '0 0 12px' }}>
      <svg viewBox="0 0 760 150" style={{ width: '100%', maxWidth: 760, height: 'auto', display: 'block' }}>
        {[
          { y: 6, label: '变量名', java: 'a, b', smali: 'v0 / p1 / p2', c: '#ff4d4f', tail: '名字被抹掉了' },
          { y: 50, label: '类型', java: 'int', smali: 'I', c: '#fa8c16', tail: '变成单字母符号' },
          { y: 94, label: '表达式', java: 'a + b', smali: 'add-int v0, p1, p2', c: '#722ed1', tail: '拆成一条一条指令' },
        ].map((row) => (
          <g key={row.label}>
            <text x={8} y={row.y + 22} fontSize={12} fontWeight={700} fill="#595959">{row.label}</text>
            <rect x={80} y={row.y} width={170} height={30} rx={6} fill="#e6f7ff" stroke="#1890ff" />
            <text x={165} y={row.y + 20} textAnchor="middle" fontSize={12} fontFamily="monospace" fill="#096dd9">{row.java}</text>
            <text x={262} y={row.y + 21} fontSize={14} fill="#bfbfbf">→</text>
            <rect x={282} y={row.y} width={210} height={30} rx={6} fill="#fff1f0" stroke={row.c} />
            <text x={387} y={row.y + 20} textAnchor="middle" fontSize={12} fontFamily="monospace" fill={row.c}>{row.smali}</text>
            <text x={504} y={row.y + 20} fontSize={11.5} fill="#8c8c8c">= {row.tail}</text>
          </g>
        ))}
        <text x={8} y={142} fontSize={11} fill="#bfbfbf">左：Java 里的写法　右：Smali 里对应的样子</text>
      </svg>
    </figure>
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
