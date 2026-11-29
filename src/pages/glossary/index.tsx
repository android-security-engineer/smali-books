import React, { useState } from 'react';
import { Typography, Card, Row, Col, Input, Space, Tag, Alert } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import LessonShell from '../../components/lesson/LessonShell';
import { PlainTalk, SelfQuiz } from '../../components/lesson/explain';
import { MiniIconFigure } from '../../components/lesson/figures';

const { Paragraph, Text } = Typography;

interface Term {
  key: string;
  name: string;
  category: '基础概念' | '数据' | '指令' | '代码结构';
  plain: string;
  example: string;
  /** 最容易误解的地方 */
  caution?: string;
}

const terms: Term[] = [
  {
    key: 'smali',
    name: 'Smali',
    category: '基础概念',
    plain: 'Dalvik 字节码的人类可读文本形式。APK 反编译后看到的那种 .smali 文件就是它。',
    example: '.method public add(II)I',
    caution: 'Smali 不是编程语言，你不会"用 Smali 开发 App"，只会用它读/改现有 App。',
  },
  {
    key: 'dalvik',
    name: 'Dalvik / ART',
    category: '基础概念',
    plain: 'Android 的运行时。Dalvik 用寄存器来存数据（这也是 Smali 用寄存器而不是栈的原因），ART 是它的继任者，读取同一套 DEX 格式。',
    example: '',
  },
  {
    key: 'dex',
    name: 'DEX',
    category: '基础概念',
    plain: 'Android 应用里的字节码文件格式，就是 APK 里那个 classes.dex。它是二进制的，人不能直接读。',
    example: 'classes.dex',
  },
  {
    key: 'opcode',
    name: 'opcode（操作码）',
    category: '指令',
    plain: '一行 Smali 开头那个单词，表示"要做什么动作"。例如 add-int 表示整数加法。',
    example: 'add-int v0, v1, v2',
    caution: '看起来像方法名，其实不是——opcode 是虚拟机认识的固定指令。',
  },
  {
    key: 'register',
    name: '寄存器（register）',
    category: '数据',
    plain: '每个方法执行时，虚拟机给它分配一组"小格子"，用来临时存放数值。Smali 里所有数据都在这些格子里。',
    example: 'v0, v1, v2',
    caution: '别和 CPU 寄存器搞混——这里说的是 Dalvik 虚拟机的"虚拟寄存器"。',
  },
  {
    key: 'v-p',
    name: 'v 寄存器 / p 寄存器',
    category: '数据',
    plain: '同一组格子的两套编号。v0, v1… 从第一个格子开始编号；p0, p1… 从"参数区"开始编号。p0 其实就是某一个 v 寄存器。',
    example: '.locals 1 时：p0 = v1',
    caution: 'p 不是"另一种寄存器"，它只是 v 的别名。一个方法里总共只有 .locals + 参数 个格子。',
  },
  {
    key: 'locals',
    name: '.locals',
    category: '代码结构',
    plain: '声明"这个方法需要几个格子给局部变量用"。后面的参数格子是自动加上去的。',
    example: '.locals 2',
    caution: '总格子数 = .locals + 参数占用数。只写 .locals 不代表方法只有这么多寄存器。',
  },
  {
    key: 'descriptor',
    name: '类型描述符',
    category: '数据',
    plain: 'Smali 用它来表示类型：I 是 int，Z 是 boolean，J 是 long，Lxxx; 是某个类，[ 开头是数组。',
    example: 'Ljava/lang/String; → String',
    caution: 'J 代表 long 而不是"Java"；V 代表 void；类和数组都算"引用类型"。',
  },
  {
    key: 'method-directive',
    name: '.method / .end method',
    category: '代码结构',
    plain: '一个方法的开始和结束。中间是方法体，通常以一条 return 指令收尾。',
    example: '.method public static main([Ljava/lang/String;)V',
  },
  {
    key: 'label',
    name: '标签（label）',
    category: '代码结构',
    plain: '以冒号开头的一行，例如 :cond_0，是"跳转的目的地"。Smali 没有大括号，代码块全靠标签 + 跳转表示。',
    example: ':cond_0',
    caution: '标签不是变量，也不是语句，它只是给这一行起了个名字，方便别的地方跳过来。',
  },
  {
    key: 'invoke',
    name: 'invoke',
    category: '指令',
    plain: '调用一个方法。后面必须跟分派方式（invoke-virtual / invoke-direct / invoke-static…），说明"怎么找到这个方法"。',
    example: 'invoke-virtual {v0, v1}, Ljava/io/PrintStream;->println(Ljava/lang/String;)V',
    caution: 'invoke 本身不接收返回值！返回值必须再用一条 move-result 取回来。',
  },
  {
    key: 'move-result',
    name: 'move-result',
    category: '指令',
    plain: '把上一条 invoke 的返回值放进寄存器。必须是 invoke 的紧邻下一条指令。',
    example: 'move-result v0',
    caution: '漏掉这条指令，返回值就丢了——这是新手第一号事故。',
  },
  {
    key: 'field',
    name: '字段引用',
    category: '指令',
    plain: '写成 L类;->字段名:类型 的形式，例如 LPerson;->name:Ljava/lang/String;。',
    example: 'iget-object v0, p0, LPerson;->name:Ljava/lang/String;',
  },
  {
    key: 'access-flags',
    name: '访问标志',
    category: '代码结构',
    plain: '.method 后面那些 public / private / static / final 等字样，说明这个方法的修饰符。',
    example: '.method public static main()V',
    caution: '有 static 就没有 this，参数从 p0 开始；没有 static 则 p0 是 this。这一点决定了你算寄存器时要不要多算一个。',
  },
  {
    key: 'suffix',
    name: '指令后缀（/4、/16、/wide、-object…）',
    category: '指令',
    plain: '同一类指令的"变体"，后缀说明数据宽度或类型。例如 const/4 只能装很小的常数，const-wide 装 64 位值。',
    example: 'const/4 v0, 0x1 / const-wide v0, 0x123456789L',
    caution: '选哪个后缀是编译器决定的，不影响你的理解——看到不同后缀不用担心"是不是学错了"。',
  },
  {
    key: 'wide',
    name: '宽类型（wide）',
    category: '数据',
    plain: 'long 和 double 要占两个连续的格子。所以它们会让后面的寄存器编号"跳号"。',
    example: 'long a 占 p0+p1，下一个参数从 p2 开始',
    caution: '这是寄存器算错的第一大原因。',
  },
  {
    key: 'throw',
    name: 'throw',
    category: '指令',
    plain: '抛出异常。通常出现在方法末尾，表示"这里直接报错退出"。',
    example: 'throw v0',
  },
];

const categories = ['全部', '基础概念', '数据', '指令', '代码结构'] as const;

const GlossaryPage: React.FC = () => {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<string>('全部');

  const q = query.trim().toLowerCase();
  const filtered = terms.filter((t) => {
    const inCat = cat === '全部' || t.category === cat;
    const inQuery =
      !q ||
      t.name.toLowerCase().includes(q) ||
      t.plain.toLowerCase().includes(q) ||
      t.example.toLowerCase().includes(q);
    return inCat && inQuery;
  });

  return (
    <LessonShell
      lessonId="glossary"
      goals={[
        '认全后面课程会反复出现的黑话（寄存器、描述符、opcode…）',
        '遇到不认识的词时，随时回来查',
        '知道哪些词最容易被误解',
      ]}
      quiz={
        <SelfQuiz
          items={[
            {
              question: '.locals 1 的方法里，参数 p0 是哪个寄存器？',
              options: ['v0', 'v1', 'p0 和 v 无关'],
              answer: 1,
              explanation: '.locals 1 表示有 1 个局部寄存器 v0，参数从 v1 开始排，所以 p0 = v1。',
            },
            {
              question: 'invoke 之后漏掉 move-result 会怎样？',
              options: ['方法调用的返回值丢失', '会编译报错', '没有影响，返回值会自动放进去'],
              answer: 0,
              explanation: 'invoke 不会自动保存返回值。必须紧跟 move-result（对象用 move-result-object），把返回值取进寄存器。',
            },
            {
              question: 'Ljava/lang/String; 是什么？',
              options: ['一段乱码', 'String 这个类的类型描述符', '一个方法名'],
              answer: 1,
              explanation: 'L 表示"这是一个类"，中间是包名和类名用 / 分隔，最后 ; 结束。所以它是 String 的类型描述符。',
            },
          ]}
        />
      }
    >
      <PlainTalk>不用背。遇到不认识的词，来这里看一句人话 + 一个例子就行。</PlainTalk>

      <Card size="small" style={{ marginBottom: 16 }}>
        <Input
          allowClear
          prefix={<SearchOutlined />}
          placeholder="搜索术语，例如：寄存器 / invoke / 描述符"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{ marginBottom: 10 }}
        />
        <Space wrap size={6}>
          {categories.map((c) => (
            <Tag
              key={c}
              color={cat === c ? 'blue' : undefined}
              style={{ cursor: 'pointer' }}
              onClick={() => setCat(c)}
            >
              {c}
            </Tag>
          ))}
        </Space>
      </Card>

      {/* 三个最核心的术语：先用图钉住 */}
      <Card size="small" title="先看这三个图，术语就立住了" style={{ marginBottom: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
          {[
            { k: 'register' as const, t: '寄存器', d: '所有数据都存在这种小格子里' },
            { k: 'invoke' as const, t: 'invoke + move-result', d: '调方法要两步：先调，再取返回值' },
            { k: 'descriptor' as const, t: '类型描述符', d: 'I 就是 int，J 是 long' },
            { k: 'branch' as const, t: '条件跳转', d: '条件成立才跳，所以 if 是反的' },
          ].map((x) => (
            <div key={x.k} style={{ border: '1px solid #f0f0f0', borderRadius: 8, padding: 10, textAlign: 'center' }}>
              <MiniIconFigure kind={x.k} />
              <div style={{ fontWeight: 600, fontSize: 13, marginTop: 2 }}>{x.t}</div>
              <div style={{ fontSize: 11.5, color: '#8c8c8c' }}>{x.d}</div>
            </div>
          ))}
        </div>
      </Card>

      <Row gutter={[12, 12]}>
        {filtered.map((t) => (
          <Col xs={24} md={12} key={t.key}>
            <div
              style={{
                border: '1px solid #f0f0f0',
                borderLeft: '4px solid #1890ff',
                borderRadius: 8,
                padding: '12px 14px',
                height: '100%',
                background: '#fff',
              }}
            >
              <Space wrap>
                <Text strong style={{ fontSize: 15, fontFamily: 'Menlo, Consolas, monospace' }}>
                  {t.name}
                </Text>
                <Tag>{t.category}</Tag>
              </Space>
              <Paragraph style={{ margin: '6px 0 0', fontSize: 13 }}>{t.plain}</Paragraph>
              {t.example && (
                <div
                  style={{
                    marginTop: 6,
                    fontFamily: 'Menlo, Consolas, monospace',
                    fontSize: 12,
                    background: '#fafafa',
                    padding: '5px 8px',
                    borderRadius: 4,
                    color: '#595959',
                    wordBreak: 'break-all',
                  }}
                >
                  {t.example}
                </div>
              )}
              {t.caution && (
                <Alert type="warning" showIcon title={t.caution} style={{ marginTop: 8, fontSize: 12 }} />
              )}
            </div>
          </Col>
        ))}
      </Row>
      {filtered.length === 0 && <Text type="secondary">没有匹配的术语</Text>}

    </LessonShell>
  );
};

export default GlossaryPage;
