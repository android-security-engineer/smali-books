import React, { useState } from 'react';
import { Typography, Card, Space, Tag, Row, Col, Button } from 'antd';
import { RocketOutlined } from '@ant-design/icons';
import LessonShell from '../../components/lesson/LessonShell';
import { PlainTalk, SelfQuiz, TranslateBlock } from '../../components/lesson/explain';
import CodePane from '../../components/smali/CodePane';

const { Paragraph, Text, Title } = Typography;

interface Mistake {
  id: string;
  title: string;
  /** 错误认知 */
  wrong: string;
  /** 正确的理解 */
  right: string;
  /** 为什么会这样想 */
  why: string;
  /** 对应的代码例子 */
  code?: string;
  /** 对应的课程 */
  lesson: string;
  lessonPath: string;
}

const mistakes: Mistake[] = [
  {
    id: 'm1',
    title: '以为 p0 永远是第一个参数',
    wrong: 'p0 就是方法的第一个参数 a。',
    right: '实例方法里 p0 是 this！第一个参数要从 p1 开始。只有静态方法 p0 才是第一个参数。',
    why: '很多教程举的都是静态方法的例子，所以看到 p0 就以为"0 = 第一个参数"。但实例方法被调用时，虚拟机自动把 this 放进 p0。',
    code: `.method public add(II)I   # 没有 static
    .locals 0
    # p0 = this
    # p1 = 参数 a
    # p2 = 参数 b
.end method`,
    lesson: '1.2 寄存器模型',
    lessonPath: '/register',
  },
  {
    id: 'm2',
    title: '以为 .locals 2 就是"只有两个寄存器"',
    wrong: '.locals 2 说明这个方法只有 v0 和 v1。',
    right: '总寄存器 = .locals + 参数占用数。.locals 2 的方法如果有 2 个参数，实际有 v0~v3 共 4 个。',
    why: '参数寄存器是"自动追加"在局部寄存器后面的，不是从 .locals 里扣的。只看 .locals 会把寄存器算少。',
    code: `.method public static f(II)I
    .locals 2
    # v0, v1 = 局部变量
    # v2, v3 = 参数（= p0, p1）
    # 总共 4 个寄存器
.end method`,
    lesson: '1.2 寄存器模型',
    lessonPath: '/register',
  },
  {
    id: 'm3',
    title: '以为 invoke 会自动拿到返回值',
    wrong: 'invoke 调用完，返回值就存在某个寄存器里了。',
    right: 'invoke 不保存返回值。必须紧跟一条 move-result（对象用 move-result-object）才拿得到。',
    why: 'Java 里 `int x = foo()` 是一行，但字节码里是两步：先 invoke，再 move-result。这个"隐形的第二步"最容易漏看。',
    code: `.method public static f()I
    .locals 1
    invoke-static {}, LUtil;->compute()I
    move-result v0        # ← 漏掉这条，返回值就丢了
    return v0
.end method`,
    lesson: '2.2 方法调用',
    lessonPath: '/invoke',
  },
  {
    id: 'm4',
    title: '以为 if 的条件和 Java 一样',
    wrong: 'if-le 就是"如果小于等于"，和 Java 的写法一样。',
    right: 'Smali 的 if 是"条件成立就跳转"。Java 的 `if (a > b) {…} else {…}` 常被编译成反向的 if-le：只有 a<=b 才跳去 else。',
    why: '指令语义没错，但"编译器的布局"是反的。看到 if-le 时，代码作者想表达的往往是 a > b。',
    code: `# Java: if (a > b) return a; else return b;
if-le p1, p2, :cond_0   # 即 if (a <= b) goto else
return p1               # a > b 分支
:cond_0
return p2               # a <= b 分支`,
    lesson: '2.4 分支与循环',
    lessonPath: '/controlflow',
  },
  {
    id: 'm5',
    title: '以为 long / double 只占一个寄存器',
    wrong: '一个参数就是一个寄存器，所以两个 long 参数就是 p0、p1。',
    right: 'long 和 double 各占两个寄存器。两个 long 参数是 p0+p1、p2+p3。',
    why: '寄存器是 32 位宽，long/double 是 64 位，一个装不下。',
    code: `.method public static addLong(JJ)J
    .locals 2
    # long a = p0 + p1
    # long b = p2 + p3   ← 注意不是 p1
    add-long v0, p0, p2
    return-wide v0
.end method`,
    lesson: '1.2 寄存器模型',
    lessonPath: '/register',
  },
  {
    id: 'm6',
    title: '以为 Smali 有大括号和缩进',
    wrong: '代码块用 { } 包起来，缩进表示层级。',
    right: 'Smali 没有括号也没有缩进。代码块完全靠"标签 + 跳转"实现。缩进只是为了好看。',
    why: 'Smali 是汇编，汇编语言里没有"块"的概念。条件分支就是 if + goto + 标签。',
    code: `if-le p0, p1, :else_branch   # 跳到 else
return p0                     # then 分支
:else_branch                  # 标签 = else 的入口
return p1`,
    lesson: '2.4 分支与循环',
    lessonPath: '/controlflow',
  },
  {
    id: 'm7',
    title: '以为变量名会出现在 Smali 里',
    wrong: '反编译后能看到 Java 里的变量名 name、count。',
    right: '变量名在编译后就丢了，只剩下寄存器编号。你能看到的只有类型和位置，看不到名字。',
    why: '变量名是"给人看的"，字节码只需要"第几个寄存器"。除非有调试符号，否则名字已经被抹掉。',
    lesson: '0.1 什么是 Smali',
    lessonPath: '/intro',
  },
  {
    id: 'm8',
    title: '以为 move 是在两个寄存器之间"交换"',
    wrong: 'move v1, p0 是把 v1 和 p0 的值互换。',
    right: 'move 是"复制"：把 p0 的值复制给 v1，p0 本身不变。',
    why: '受赋值语句的直觉影响，以为两边会互相影响。move 是单向的复制，源寄存器不受影响。',
    code: `move v1, p0   # v1 = p0 的值；p0 仍是原值，没有变`,
    lesson: '2.1 指令的三步读法',
    lessonPath: '/reading',
  },
];

const MistakesPage: React.FC = () => {
  const [openId, setOpenId] = useState<string | null>('m1');

  return (
    <LessonShell
      lessonId="mistakes"
      goals={[
        '提前知道新手最容易错在哪，读代码时心里有数',
        '遇到"读不通"的地方，先对照这 8 条检查',
        '每一条都对应到具体课时，可以顺藤摸瓜去学',
      ]}
      quiz={
        <SelfQuiz
          items={[
            {
              question: '实例方法 f(int a) 中，参数 a 在哪个寄存器？',
              options: ['p0', 'p1', 'v0'],
              answer: 1,
              explanation: '实例方法 p0 是 this，所以第一个参数是 p1。',
            },
            {
              question: '.locals 1、带一个 int 参数的实例方法，一共几个寄存器？',
              options: ['2 个', '3 个', '1 个'],
              answer: 1,
              explanation: '.locals 1 = v0；参数有 this（p0=v1）和 int（p1=v2），共 3 个寄存器。',
            },
            {
              question: '看到 if-le p1, p2, :else 时，原作者很可能想表达什么？',
              options: ['if (a <= b)', 'if (a > b)', 'if (a == b)'],
              answer: 1,
              explanation: '编译器用"条件不成立就走 else"的布局，所以 if-le（a<=b 时跳向 else）对应的正是 if (a > b) 分支。',
            },
          ]}
        />
      }
    >
      <PlainTalk>
        这 8 条不是"知识"，是"预防针"。第一次读 Smali 读不通，90% 的原因是踩了这几条中的某一条。
        点开任意一条，看它为什么错、正确是什么、去哪一课补。
      </PlainTalk>

      <Space direction="vertical" size={10} style={{ width: '100%' }}>
        {mistakes.map((m, i) => {
          const open = openId === m.id;
          return (
            <Card
              key={m.id}
              size="small"
              title={
                <Space wrap>
                  <Tag color="red">{i + 1}</Tag>
                  <Text strong>{m.title}</Text>
                </Space>
              }
              extra={
                <Button size="small" type={open ? 'primary' : 'default'} onClick={() => setOpenId(open ? null : m.id)}>
                  {open ? '收起' : '看详情'}
                </Button>
              }
              style={{ borderLeft: '4px solid #ff4d4f' }}
            >
              {open && (
                <div>
                  <Row gutter={10} style={{ marginBottom: 8 }}>
                    <Col xs={24} md={12}>
                      <div
                        style={{
                          border: '1px solid #ffccc7',
                          borderLeft: '4px solid #ff4d4f',
                          background: '#fff1f0',
                          borderRadius: 6,
                          padding: '8px 12px',
                          height: '100%',
                        }}
                      >
                        <Text strong style={{ color: '#cf1322' }}>❌ 以为是</Text>
                        <div style={{ fontSize: 13, marginTop: 2 }}>{m.wrong}</div>
                      </div>
                    </Col>
                    <Col xs={24} md={12}>
                      <div
                        style={{
                          border: '1px solid #b7eb8f',
                          borderLeft: '4px solid #52c41a',
                          background: '#f6ffed',
                          borderRadius: 6,
                          padding: '8px 12px',
                          height: '100%',
                        }}
                      >
                        <Text strong style={{ color: '#389e0d' }}>✅ 其实是</Text>
                        <div style={{ fontSize: 13, marginTop: 2 }}>{m.right}</div>
                      </div>
                    </Col>
                  </Row>
                  <Paragraph style={{ fontSize: 13, color: '#595959', marginBottom: 8 }}>
                    <Text strong>为什么会想错：</Text>
                    {m.why}
                  </Paragraph>
                  {m.code && (
                    <Card size="small" styles={{ body: { padding: 0 } }}>
                      <CodePane source={m.code} fontSize={12} />
                    </Card>
                  )}
                  <div style={{ marginTop: 10 }}>
                    <Button type="link" icon={<RocketOutlined />} onClick={() => (window.location.hash = m.lessonPath)}>
                      去学「{m.lesson}」补这一点
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </Space>

      <div style={{ marginTop: 24 }}>
        <TranslateBlock
          title="一个最容易踩坑的对照：静态 vs 实例"
          java={'// 静态方法\nstatic int max(int a, int b)\n\n// 实例方法\nint max(int a, int b)'}
          smali={'.method public static max(II)I\n    # p0 = a, p1 = b\n\n.method public max(II)I\n    # p0 = this, p1 = a, p2 = b'}
          note="唯一的区别就是有没有 static 这个词——但寄存器编号整体错开了一位。看到方法签名时第一件事就是找 static。"
        />
      </div>

      <div style={{ marginTop: 8 }}>
        <Title level={5}>🎯 读完这一课你可以做什么</Title>
        <Paragraph type="secondary" style={{ marginBottom: 0 }}>
          现在你已经有了"看见 Smali 不至于发懵"的基础。下一课开始正式读文件——从最上面的 .class 一直读到最后的 .end method。
        </Paragraph>
      </div>
    </LessonShell>
  );
};

export default MistakesPage;
