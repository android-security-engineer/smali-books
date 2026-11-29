import React, { useMemo, useState } from 'react';
import { Typography, Card, Row, Col, Select, Space, Alert, InputNumber, Switch, Segmented, Divider, Tag, Button } from 'antd';
import { CalculatorOutlined, ThunderboltOutlined } from '@ant-design/icons';
import RegisterBoard from '../../components/smali/RegisterBoard';
import CodePane from '../../components/smali/CodePane';
import { parseMethod } from '../../engine/parser';
import LessonShell from '../../components/lesson/LessonShell';
import { SelfQuiz } from '../../components/lesson/explain';

const { Title, Paragraph, Text } = Typography;

interface MethodExample {
  key: string;
  name: string;
  source: string;
  /** 讲解重点 */
  focus: string;
  /** 反直觉的坑 */
  pitfall?: string;
  /** 关键对照：Java 签名 <-> Smali 签名 */
  javaSig: string;
}

const examples: MethodExample[] = [
  {
    key: 'static-void',
    name: '静态方法 · 无参',
    javaSig: 'public static void hello()',
    focus: '静态方法没有 this，也没有参数，所以寄存器全部是局部变量 v0..vN。',
    source: `.method public static hello()V
    .locals 2

    return-void
.end method`,
  },
  {
    key: 'static-args',
    name: '静态方法 · 带参',
    javaSig: 'public static int add(int a, int b)',
    focus: '静态方法的参数从 p0 开始。v1 和 p0 是同一个寄存器，v2 和 p1 是同一个寄存器。',
    pitfall: '注意 p0 是第一个参数 a，不是 this——只有实例方法才有 this。',
    source: `.method public static add(II)I
    .locals 1

    add-int v0, p0, p1
    return v0
.end method`,
  },
  {
    key: 'instance-noargs',
    name: '实例方法 · 无参',
    javaSig: 'public void greet()',
    focus: '实例方法的 p0 永远是 this，即使方法本身没有任何参数。',
    pitfall: '很多人误以为"没有参数就没有 p0"，其实 p0 被 this 占着，参数要从 p1 才开始。',
    source: `.method public greet()V
    .locals 2

    return-void
.end method`,
  },
  {
    key: 'instance-args',
    name: '实例方法 · 带参',
    javaSig: 'public int max(int a, int b)',
    focus: '实例方法：p0=this、p1=a、p2=b。v1/v2/v3 与 p0/p1/p2 是同一组寄存器的两个名字。',
    source: `.method public max(II)I
    .locals 1

    if-le p1, p2, :cond_0
    return p1
:cond_0
    return p2
.end method`,
  },
  {
    key: 'long-args',
    name: 'Long 参数 · 占两个寄存器',
    javaSig: 'public static long addLong(long a, long b)',
    focus: 'long 和 double 各占两个寄存器，所以参数编号会"跳号"。',
    pitfall: 'long a 占 p0+p1，long b 占 p2+p3。第二个参数的 p 编号不是 p1 而是 p2——这是最高频的算错点。',
    source: `.method public static addLong(JJ)J
    .locals 1

    add-long v0, p0, p2
    return-wide v0
.end method`,
  },
  {
    key: 'static-field',
    name: '静态方法 · 读静态字段',
    javaSig: 'public static int getCount()',
    focus: '访问静态字段用 sget，不需要对象；方法依然可以没有 this。',
    source: `.method public static getCount()I
    .locals 1

    sget v0, Lcom/example/Counter;->count:I
    return v0
.end method`,
  },
];

const RegisterPage: React.FC = () => {
  const [selectedKey, setSelectedKey] = useState('instance-args');
  const example = examples.find((e) => e.key === selectedKey)!;
  const [showAliases, setShowAliases] = useState(true);

  const method = useMemo(() => parseMethod(example.source), [example]);

  // 「手算」模式：用参数签名里有没有 this / 参数个数来推
  const [demoLocals, setDemoLocals] = useState(2);
  const [demoIsStatic, setDemoIsStatic] = useState(false);
  const [demoArgs, setDemoArgs] = useState<Array<'int' | 'long'>>(['int', 'int']);

  const demoParamRegs = useMemo(() => {
    const thisCount = demoIsStatic ? 0 : 1;
    return thisCount + demoArgs.reduce((s, t) => s + (t === 'long' ? 2 : 1), 0);
  }, [demoIsStatic, demoArgs]);

  const demoParams = useMemo(() => {
    const out = [];
    let pIdx = 0;
    if (!demoIsStatic) {
      out.push({ vIndex: demoLocals + pIdx, pIndex: pIdx, type: 'Lcom/example/Cls;', isThis: true, label: 'this', wide: false });
      pIdx++;
    }
    demoArgs.forEach((t, i) => {
      out.push({
        vIndex: demoLocals + pIdx,
        pIndex: pIdx,
        type: t === 'long' ? 'J' : 'I',
        isThis: false,
        label: `arg${i}`,
        wide: t === 'long',
      });
      pIdx += t === 'long' ? 2 : 1;
    });
    return out;
  }, [demoLocals, demoIsStatic, demoArgs]);

  const demoValues = useMemo(() => {
    const v: Record<string, string> = {};
    for (let i = 0; i < demoLocals + demoParamRegs; i++) v['v' + i] = '';
    demoParams.forEach((p) => {
      v['v' + p.vIndex] = p.isThis ? '@this' : p.wide ? '（低 32 位）' : '5';
      if (p.wide) v['v' + (p.vIndex + 1)] = '（高 32 位）';
    });
    return v;
  }, [demoLocals, demoParamRegs, demoParams]);

  return (
      <LessonShell
        lessonId="register"
        headerMode="breadcrumb"
        goals={[
          '对着一张方法签名，算出它一共有几个寄存器',
          '分清 p 寄存器和 v 寄存器是同一组格子的两个名字',
          '知道 long / double 为什么会让编号跳一位',
        ]}
        quiz={
        <SelfQuiz
          items={[
            { question: '.locals 1、带一个 int 参数的实例方法，一共几个寄存器？', options: ['1 个', '2 个', '3 个'], answer: 2, explanation: '.locals 1 = v0；this = v1（p0）；int 参数 = v2（p1）。共 3 个。' },
            { question: '静态方法和实例方法最大的不同是什么？', options: ['寄存器个数算法：实例方法多一个 this 占 p0', '没有不同', '静态方法不能用 p 寄存器'], answer: 0, explanation: '实例方法的 p0 永远是 this，参数从 p1 开始；静态方法没有 this，参数从 p0 开始。' },
            { question: 'long a、long b 两个参数在方法里占几个寄存器？', options: ['2 个', '4 个', '1 个'], answer: 1, explanation: 'long 占两个 32 位寄存器，所以两个 long 参数共 4 个：p0+p1、p2+p3。' },
          ]}
        />
        }
      >
      <div>
        <Title level={2}>🧮 寄存器模型</Title>
        <Paragraph>
          Dalvik 是<Text strong>寄存器虚拟机</Text>：每个方法执行时拥有一组寄存器。看懂 Smali 的第一步，就是能对着一张方法签名
          把寄存器算清楚。这一页给你两件工具：<Text strong>真实示例的寄存器图</Text>和<Text strong>自己参数的寄存器计算器</Text>。
        </Paragraph>

        <Alert
          type="info"
          showIcon
          message="四条规则，背下来就够用"
          description={
            <Space orientation="vertical" size={2} style={{ width: '100%' }}>
              <Text>① <Text strong>总寄存器数 = .locals 声明的局部数 + 参数占用的个数</Text></Text>
              <Text>② 参数按顺序占用<b>最后</b>那几个寄存器：p0 的编号永远等于 .locals 的值</Text>
              <Text>③ 实例方法的 <Text strong>p0 = this</Text>；静态方法没有 this，p0 是第一个参数</Text>
              <Text>④ <Text strong>long / double 各占 2 个寄存器</Text>，会让后面的编号整体后移</Text>
            </Space>
          }
          style={{ marginBottom: 20 }}
        />

        {/* 第一部分：真实示例 */}
        <Card
          title={<Space><CalculatorOutlined />真实方法的寄存器布局</Space>}
          style={{ marginBottom: 20 }}
          extra={
            <Space size={6}>
              <Text type="secondary" style={{ fontSize: 12 }}>显示 p 别名</Text>
              <Switch size="small" checked={showAliases} onChange={setShowAliases} />
            </Space>
          }
        >
          <Space wrap style={{ marginBottom: 12 }}>
            <Text strong>选择方法：</Text>
            <Select
              value={selectedKey}
              onChange={setSelectedKey}
              style={{ width: 260 }}
              options={examples.map((e) => ({ value: e.key, label: e.name }))}
            />
          </Space>

          <div style={{ marginBottom: 12 }}>
            <Tag color="blue" style={{ fontFamily: 'monospace' }}>Java: {example.javaSig}</Tag>
            <Tag color="green" style={{ fontFamily: 'monospace' }}>
              Smali: {method.rawSignature}
            </Tag>
          </div>

          <RegisterBoard
            values={Object.fromEntries(
              Array.from({ length: method.totalRegisters }, (_, i) => {
                const p = method.params.find((x) => x.vIndex === i);
                const high = method.params.find((x) => x.wide && x.vIndex + 1 === i);
                return [
                  'v' + i,
                  p ? (p.isThis ? '@this' : p.wide ? '（低 32 位）' : '值') : high ? '（高 32 位）' : '',
                ];
              }),
            )}
            totalRegisters={method.totalRegisters}
            locals={method.locals}
            params={method.params}
            showAliases={showAliases}
          />

          <Divider style={{ margin: '16px 0 12px' }} />

          <Row gutter={16}>
            <Col xs={24} md={14}>
              <Card size="small" title="Smali 源码" styles={{ body: { padding: 0 } }}>
                <CodePane source={example.source} fontSize={12.5} showLineNumbers />
              </Card>
            </Col>
            <Col xs={24} md={10}>
              <Card size="small" title="算一遍">
                <Paragraph style={{ marginBottom: 8 }}>
                  <Text strong>局部寄存器：</Text>.locals <Text code>{method.locals}</Text>
                </Paragraph>
                <Paragraph style={{ marginBottom: 8 }}>
                  <Text strong>参数寄存器：</Text>
                  <Text code>{method.paramRegisters}</Text>
                  {!method.isStatic && <Text type="secondary">（含 this 1 个）</Text>}
                  {method.params.some((p) => p.wide) && <Text type="secondary">（含 long/double 的第二个寄存器）</Text>}
                </Paragraph>
                <Paragraph style={{ marginBottom: 8 }}>
                  <Text strong>合计：</Text>
                  <Text code>{method.totalRegisters}</Text> 个，v0 ~ v{method.totalRegisters - 1}
                </Paragraph>
                <Alert type="success" showIcon message={example.focus} style={{ marginBottom: 8 }} />
                {example.pitfall && <Alert type="warning" showIcon message={example.pitfall} />}
              </Card>
            </Col>
          </Row>
        </Card>

        {/* 第二部分：计算器 */}
        <Card
          title={<Space><ThunderboltOutlined />寄存器计算器：自己配一个方法</Space>}
          extra={<Tag color="orange">动手试</Tag>}
        >
          <Paragraph type="secondary">
            调下面的参数，立刻看到寄存器编号怎么排布。试试把参数换成 long，或者打开 / 关闭「静态」，
            亲眼看到 p 编号怎么变——这比背规则有效得多。
          </Paragraph>

          <Space wrap style={{ marginBottom: 12 }}>
            <Text strong>.locals</Text>
            <InputNumber min={0} max={8} value={demoLocals} onChange={(v) => setDemoLocals(v ?? 0)} />
            <Text strong>静态方法</Text>
            <Segmented
              value={demoIsStatic ? 'static' : 'instance'}
              onChange={(v) => setDemoIsStatic(v === 'static')}
              options={[
                { label: '静态', value: 'static' },
                { label: '实例', value: 'instance' },
              ]}
            />
            <Text strong>参数（按顺序）：</Text>
            {demoArgs.length === 0 && <Text type="secondary">（暂无参数）</Text>}
            {demoArgs.map((t, i) => (
              <Tag
                key={i}
                color={t === 'long' ? 'volcano' : 'blue'}
                closable
                onClose={() => setDemoArgs(demoArgs.filter((_, j) => j !== i))}
                style={{ fontFamily: 'monospace' }}
              >
                {i + 1}. {t === 'long' ? 'J (long)' : 'I (int)'}
              </Tag>
            ))}
            <Button size="small" type="dashed" onClick={() => setDemoArgs([...demoArgs, 'int'])}>
              + int
            </Button>
            <Button size="small" type="dashed" onClick={() => setDemoArgs([...demoArgs, 'long'])}>
              + long
            </Button>
          </Space>

          <div style={{ marginBottom: 12, fontSize: 13, color: '#666' }}>
            公式：总寄存器 = <Text code>{demoLocals}</Text>（.locals）+ <Text code>{demoParamRegs}</Text>（参数）
            = <Text strong style={{ color: '#1890ff' }}>{demoLocals + demoParamRegs}</Text>
            {projectNote(demoIsStatic, demoArgs) && <Text type="secondary">　{projectNote(demoIsStatic, demoArgs)}</Text>}
          </div>

          <RegisterBoard
            values={demoValues}
            totalRegisters={demoLocals + demoParamRegs}
            locals={demoLocals}
            params={demoParams}
            showAliases={showAliases}
          />

          <Card size="small" style={{ marginTop: 16, background: '#fafafa' }}>
            <Text strong>等价的方法签名写法：</Text>
            <div style={{ fontFamily: 'monospace', fontSize: 13, marginTop: 6 }}>
              .method public {demoIsStatic ? 'static ' : ''}demo(
              {demoArgs.map((t) => (t === 'long' ? 'J' : 'I')).join('')}
              ){demoArgs.some((t) => t === 'long') ? 'J' : 'I'}
              <br />
              &nbsp;&nbsp;.locals {demoLocals}
            </div>
            <Text type="secondary" style={{ fontSize: 12 }}>
              描述符：I = int，J = long。J 在签名里占两个寄存器，这就是编号跳号的原因。
            </Text>
          </Card>
        </Card>
      </div>
  
      </LessonShell>
    );
};

/** 生成一句针对当前配置的提示 */
function projectNote(isStatic: boolean, args: Array<'int' | 'long'>): string {
  const parts: string[] = [];
  if (!isStatic) parts.push('实例方法额外占 1 个 this');
  const longCount = args.filter((a) => a === 'long').length;
  if (longCount > 0) parts.push(`${longCount} 个 long 各自占 2 个寄存器`);
  return parts.length ? '（' + parts.join('，') + '）' : '';
}

export default RegisterPage;
