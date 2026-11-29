import React, { useMemo, useState } from 'react';
import {
  Typography,
  Card,
  Space,
  Button,
  Tag,
  Select,
  Alert,
  InputNumber,
  Input,
  Row,
  Col,
  Segmented,
  Popover,
} from 'antd';
import {
  PlayCircleOutlined,
  StepForwardOutlined,
  StepBackwardOutlined,
  ReloadOutlined,
  ThunderboltOutlined,
  CheckCircleOutlined,
  EditOutlined,
  EyeOutlined,
  CopyOutlined,
} from '@ant-design/icons';
import CodePane from '../../components/smali/CodePane';
import RegisterBoard from '../../components/smali/RegisterBoard';
import { runSmali } from '../../engine/executor';
import { parseMethod } from '../../engine/parser';
import type { RunResult } from '../../engine/types';
import { Int } from '../../engine/types';
import LessonShell from '../../components/lesson/LessonShell';
import { SelfQuiz } from '../../components/lesson/explain';

const { Title, Paragraph, Text } = Typography;
const { TextArea } = Input;

interface Example {
  key: string;
  name: string;
  description: string;
  source: string;
  /** 默认实参（按 Java 参数顺序） */
  defaults?: Array<{ kind: 'int' | 'string'; value: number | string }>;
}

const examples: Example[] = [
  {
    key: 'add',
    name: '最简加法：p 与 v 的关系',
    description: '只有两条指令，看清参数寄存器 p0/p1 就是 v1/v2',
    source: `.method public static add(II)I
    .locals 1

    add-int v0, p0, p1
    return v0
.end method`,
    defaults: [
      { kind: 'int', value: 3 },
      { kind: 'int', value: 5 },
    ],
  },
  {
    key: 'loop',
    name: 'for 循环：goto 怎么转起来',
    description: '条件判断 + 回边跳转，注意计数器最后一次变化',
    source: `.method public static sum(I)I
    .locals 2

    const/4 v0, 0x0        # total = 0
    const/4 v1, 0x0        # i = 0
:loop
    if-ge v1, p0, :end     # if (i >= n) break
    add-int v0, v0, v1     # total += i
    add-int/lit8 v1, v1, 1 # i++
    goto :loop
:end
    return v0
.end method`,
    defaults: [{ kind: 'int', value: 5 }],
  },
  {
    key: 'string',
    name: '字符串拼接：invoke 与 move-result',
    description: '参数放在 {..} 里，返回值必须用 move-result 取回',
    source: `.method public static main()V
    .locals 3

    const-string v0, "Smali"
    const-string v1, " Books"
    new-instance v2, Ljava/lang/StringBuilder;
    invoke-direct {v2}, Ljava/lang/StringBuilder;-><init>()V
    invoke-virtual {v2, v0}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;
    move-result-object v2
    invoke-virtual {v2, v1}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;
    move-result-object v2
    invoke {v2}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;
    move-result-object v2
    sget-object v0, Ljava/lang/System;->out:Ljava/io/PrintStream;
    invoke-virtual {v0, v2}, Ljava/io/PrintStream;->println(Ljava/lang/String;)V
    return-void
.end method`,
  },
  {
    key: 'instance',
    name: '实例方法：p0 就是 this',
    description: '读写对象的字段，亲眼看到 this 的作用',
    source: `.method public bump()I
    .locals 1

    iget v0, p0, LCounter;->value:I
    add-int/lit8 v0, v0, 0x1
    iput v0, p0, LCounter;->value:I
    return v0
.end method`,
  },
  {
    key: 'array',
    name: '数组读写：new-array / aput / aget',
    description: '分配、赋值、读回、取长度，四步走',
    source: `.method public static go()I
    .locals 3

    const/4 v0, 0x3          # 长度 3
    new-array v1, v0, [I
    const/4 v2, 0x0
    const/4 v0, 0x7
    aput v0, v1, v2          # arr[0] = 7
    const/4 v2, 0x1
    const/4 v0, 0x8
    aput v0, v1, v2          # arr[1] = 8
    aget v0, v1, v2          # v0 = arr[1]
    return v0
.end method`,
  },
  {
    key: 'blank',
    name: '空白模板：自己写一段',
    description: '清空后从头写，引擎会告诉你哪条指令不认识',
    source: `.method public static demo(I)I
    .locals 2

    # 在这里写你的指令
    return p0
.end method`,
    defaults: [{ kind: 'int', value: 0 }],
  },
];


/** 实验室的工作方式：改一行 → 运行 → 看寄存器 → 理解 */
const LabFlowFigure: React.FC = () => (
  <figure style={{ margin: '0 0 16px' }}>
    <svg viewBox="0 0 720 96" style={{ width: '100%', maxWidth: 720, height: 'auto', display: 'block' }}>
      <defs>
        <marker id="lab-ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#bfbfbf" />
        </marker>
      </defs>
      {[
        { t: '改一行代码', sub: '删掉 move-result 试试', c: '#722ed1', bg: '#f9f0ff' },
        { t: '点运行', sub: '引擎真的执行', c: '#1890ff', bg: '#e6f7ff' },
        { t: '看寄存器', sub: '哪一格变了、变成什么', c: '#52c41a', bg: '#f6ffed' },
        { t: '懂了', sub: '比看十遍解释管用', c: '#fa8c16', bg: '#fff7e6' },
      ].map((x, i) => (
        <g key={x.t}>
          <rect x={8 + i * 180} y={20} width={150} height={56} rx={10} fill={x.bg} stroke={x.c} strokeWidth={2} />
          <text x={83 + i * 180} y={44} textAnchor="middle" fontSize={13} fontWeight={700} fill={x.c}>{x.t}</text>
          <text x={83 + i * 180} y={62} textAnchor="middle" fontSize={10.5} fill="#8c8c8c">{x.sub}</text>
          {i < 3 && <line x1={160 + i * 180} y1={48} x2={184 + i * 180} y2={48} stroke="#bfbfbf" strokeWidth={2} markerEnd="url(#lab-ar)" />}
        </g>
      ))}
    </svg>
  </figure>
);

const PlaygroundPage: React.FC = () => {
  const [exampleKey, setExampleKey] = useState('add');
  const example = examples.find((e) => e.key === exampleKey)!;
  const [source, setSource] = useState(example.source);
  const [argValues, setArgValues] = useState<Record<number, number | string>>(
    Object.fromEntries((example.defaults ?? []).map((d, i) => [i, d.value]))
  );
  const [stepIndex, setStepIndex] = useState(0);
  const [runResult, setRunResult] = useState<RunResult | null>(null);
  const [mode, setMode] = useState<'edit' | 'run'>('edit');

  const method = useMemo(() => parseMethod(source), [source]);

  const args = useMemo(() => {
    const params = method.params.filter((p) => !p.isThis);
    return params.map((p, i) => {
      const v = argValues[i];
      if (p.type === 'Ljava/lang/String;' || p.type.startsWith('[Ljava/lang/String')) {
        return { kind: 'string' as const, v: String(v ?? '') };
      }
      const n = typeof v === 'number' ? v : Number(v ?? 0);
      return Int(Number.isNaN(n) ? 0 : n);
    });
  }, [method, argValues]);

  const run = () => {
    const result = runSmali({ source, args });
    setRunResult(result);
    setStepIndex(0);
  };

  const loadExample = (key: string) => {
    const ex = examples.find((e) => e.key === key)!;
    setExampleKey(key);
    setSource(ex.source);
    setArgValues(Object.fromEntries((ex.defaults ?? []).map((d, i) => [i, d.value])));
    setRunResult(null);
    setStepIndex(0);
    setMode('edit');
  };

  const steps = runResult?.steps ?? [];
  const current = steps[Math.min(stepIndex, steps.length - 1)];
  const isEntryStep = current?.index === 0;
  const currentValues = current?.after ?? {};
  const previousValues = current?.before ?? {};

  const changedRegisters = current && !isEntryStep
    ? current.changes.map((c) => {
        const n = parseInt(c.name.replace(/^[vp]/, ''), 10);
        return c.name.trim().startsWith('p') ? 'v' + (method.locals + n) : 'v' + n;
      })
    : [];

  const paramArgs = method.params.filter((p) => !p.isThis);

  return (
      <LessonShell
        lessonId="playground"
        headerMode="breadcrumb"
        goals={[
          '亲手改一段 Smali，跑起来，看到寄存器怎么变',
          '写错指令时，学会看引擎警告定位问题',
          '把前面几课学的概念，在代码里验证一遍',
        ]}
        quiz={
        <SelfQuiz
          items={[
            { question: '.locals 1 的静态方法，两个 int 参数，一共几个寄存器？', options: ['1 个', '3 个', '2 个'], answer: 1, explanation: '.locals 1 = v0；两个 int 参数 = v1、v2。静态方法没有 this，所以 p0 就是第一个参数。' },
            { question: 'invoke 之后忘了写 move-result 会怎样？', options: ['引擎不会报错，但返回值丢了', '会立刻报语法错误', '没影响'], answer: 0, explanation: '引擎能继续跑，但返回值没被取回。这正是新手最常犯的错。' },
          ]}
        />
        }
      >
      <div>
        <Title level={2}>🧪 Smali 实验室</Title>
        <Paragraph>
          这里不是看动画，而是<Text strong>真的把 Smali 代码跑起来</Text>：引擎逐条执行指令、维护寄存器，
          你可以随便改源码、改参数，马上看到每一步发生了什么。学 Smali 最快的办法，就是自己动手试一试。
        </Paragraph>

        <LabFlowFigure />
        <Alert
          type="success"
          showIcon
          icon={<ThunderboltOutlined />}
          message="动手实验"
          description="改一行、跑一次、看结果。写错了也不怕——引擎会告诉你哪条指令出了问题。"
          style={{ marginBottom: 16 }}
        />

        <Card size="small" style={{ marginBottom: 16 }}>
          <Space wrap>
            <Text strong>示例：</Text>
            <Select
              value={exampleKey}
              style={{ width: 240 }}
              onChange={loadExample}
              options={examples.map((e) => ({ value: e.key, label: e.name }))}
            />
            <Text type="secondary" style={{ fontSize: 12 }}>{example.description}</Text>
          </Space>
          {paramArgs.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <Space wrap>
                {paramArgs.map((p, i) => (
                  <Space key={i} size={4}>
                    <Tag color="green" style={{ fontFamily: 'monospace' }}>
                      {`p${p.pIndex}`}: {p.type === 'I' ? 'int' : p.type === 'Ljava/lang/String;' ? 'String' : p.type}
                    </Tag>
                    {p.type === 'Ljava/lang/String;' ? (
                      <Input
                        size="small"
                        style={{ width: 120 }}
                        value={String(argValues[i] ?? '')}
                        onChange={(e) => setArgValues({ ...argValues, [i]: e.target.value })}
                      />
                    ) : (
                      <InputNumber
                        size="small"
                        style={{ width: 100 }}
                        value={Number(argValues[i] ?? 0)}
                        onChange={(v) => setArgValues({ ...argValues, [i]: v ?? 0 })}
                      />
                    )}
                  </Space>
                ))}
                {method.params.some((p) => p.isThis) && (
                  <Tag color="orange" style={{ fontFamily: 'monospace' }}>p0 = this（自动注入）</Tag>
                )}
              </Space>
            </div>
          )}
        </Card>

        <Row gutter={16}>
          {/* 左：源码 / 单步代码视图 */}
          <Col xs={24} lg={14}>
            <Card
              title={<Tag color="purple">Smali 源码</Tag>}
              styles={{ body: { padding: 0 } }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  flexWrap: 'wrap',
                  padding: '8px 12px',
                  borderBottom: '1px solid #f0f0f0',
                  background: '#fff',
                }}
              >
                <Segmented
                  size="small"
                  value={mode}
                  onChange={(v) => setMode(v as 'edit' | 'run')}
                  options={[
                    { label: '编辑', value: 'edit', icon: <EditOutlined /> },
                    { label: '单步', value: 'run', icon: <EyeOutlined />, disabled: !runResult },
                  ]}
                />
                <div style={{ flex: 1 }} />
                <Popover content="复制到剪贴板">
                  <Button
                    size="small"
                    icon={<CopyOutlined />}
                    onClick={() => navigator.clipboard?.writeText(source)}
                  />
                </Popover>
                <Button type="primary" size="small" icon={<PlayCircleOutlined />} onClick={run}>
                  运行
                </Button>
              </div>
              {mode === 'edit' ? (
                <TextArea
                  value={source}
                  onChange={(e) => {
                    setSource(e.target.value);
                    setRunResult(null);
                  }}
                  spellCheck={false}
                  autoSize={{ minRows: 12, maxRows: 20 }}
                  style={{
                    border: 'none',
                    borderRadius: 0,
                    resize: 'vertical',
                    padding: 16,
                    fontFamily: "'JetBrains Mono', Menlo, Consolas, monospace",
                    fontSize: 13,
                    lineHeight: 1.85,
                    background: '#fafafa',
                    color: '#333',
                  }}
                />
              ) : (
                <CodePane
                  source={source}
                  activeLine={isEntryStep ? undefined : current?.line}
                  maxHeight={420}
                  fontSize={13}
                />
              )}
            </Card>

            {method.errors.length > 0 && (
              <Alert
                style={{ marginTop: 12 }}
                type="warning"
                showIcon
                message="源码结构提示"
                description={
                  <ul style={{ margin: 0, paddingLeft: 18 }}>
                    {method.errors.map((e, i) => (
                      <li key={i}>{e}</li>
                    ))}
                  </ul>
                }
              />
            )}
          </Col>

          {/* 右：寄存器 + 当前步骤 + 结果 */}
          <Col xs={24} lg={10}>
            <Card
              title="寄存器"
              styles={{ body: { padding: 12 } }}
              extra={
                <Space size={4}>
                  <Button
                    size="small"
                    icon={<StepBackwardOutlined />}
                    disabled={!runResult || stepIndex <= 0}
                    onClick={() => setStepIndex(stepIndex - 1)}
                  />
                  <Button
                    size="small"
                    icon={<StepForwardOutlined />}
                    disabled={!runResult || stepIndex >= steps.length - 1}
                    onClick={() => setStepIndex(stepIndex + 1)}
                  />
                  <Button
                    size="small"
                    icon={<ReloadOutlined />}
                    disabled={!runResult}
                    onClick={() => setStepIndex(0)}
                  />
                </Space>
              }
            >
              {runResult ? (
                <>
                  <div style={{ marginBottom: 10, fontSize: 12, color: '#999' }}>
                    第 {stepIndex + 1} / {steps.length} 步
                    {current?.jump && (
                      <Tag color={current.jump.taken ? 'green' : 'default'} style={{ marginLeft: 8 }}>
                        {current.jump.taken ? '跳转' : '不跳转'}
                      </Tag>
                    )}
                  </div>
                  <RegisterBoard
                    values={currentValues}
                    totalRegisters={method.totalRegisters}
                    locals={method.locals}
                    params={method.params}
                    changedRegisters={changedRegisters}
                    previousValues={previousValues}
                    compact
                  />
                </>
              ) : (
                <div style={{ color: '#999', fontSize: 13, padding: '40px 0', textAlign: 'center' }}>
                  点击「运行」开始执行
                </div>
              )}
            </Card>

            {current && (
              <Card title="当前这一步" style={{ marginTop: 16 }}>
                <div
                  style={{
                    fontFamily: 'monospace',
                    fontSize: 13,
                    color: '#722ed1',
                    background: '#f9f0ff',
                    padding: '6px 10px',
                    borderRadius: 6,
                  }}
                >
                  {current.instruction}
                </div>
                <Paragraph style={{ marginTop: 10, marginBottom: 4 }}>{current.explanation}</Paragraph>
                {current.details && (
                  <Text type="secondary" style={{ fontSize: 12, lineHeight: 1.7 }}>
                    {current.details}
                  </Text>
                )}
                {current.effects.length > 0 && (
                  <div style={{ marginTop: 8 }}>
                    {current.effects.map((e, i) => (
                      <Tag key={i} color="orange" style={{ marginBottom: 4 }}>
                        {e}
                      </Tag>
                    ))}
                  </div>
                )}
              </Card>
            )}
          </Col>
        </Row>

        {/* 执行轨迹与运行结果 */}
        {runResult && (
          <Row gutter={16} style={{ marginTop: 16 }}>
            <Col xs={24} lg={14}>
              <Card title="执行轨迹" extra={<Text type="secondary" style={{ fontSize: 12 }}>点任意一步跳过去</Text>}>
                <div style={{ maxHeight: 300, overflow: 'auto' }}>
                  {steps.map((s, i) => {
                    const active = i === stepIndex;
                    return (
                      <div
                        key={i}
                        onClick={() => setStepIndex(i)}
                        style={{
                          display: 'flex',
                          gap: 10,
                          padding: '5px 8px',
                          borderRadius: 6,
                          cursor: 'pointer',
                          background: active ? '#e6f7ff' : 'transparent',
                          borderLeft: active ? '3px solid #1890ff' : '3px solid transparent',
                        }}
                      >
                        <Text type="secondary" style={{ width: 52, flexShrink: 0, fontSize: 12 }}>
                          第 {i + 1} 步
                        </Text>
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontFamily: 'monospace',
                              fontSize: 12,
                              color: '#722ed1',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {s.instruction}
                          </div>
                          <div style={{ fontSize: 12, color: '#666' }}>{s.explanation}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </Col>
            <Col xs={24} lg={10}>
              <Card title="运行结果">
                {runResult.output.length > 0 && (
                  <div style={{ marginBottom: 10 }}>
                    <Text strong>控制台输出：</Text>
                    <pre
                      style={{
                        background: '#1e1e1e',
                        color: '#d4d4d4',
                        padding: 10,
                        borderRadius: 6,
                        marginTop: 4,
                        fontSize: 12,
                      }}
                    >
                      {runResult.output.join('\n')}
                    </pre>
                  </div>
                )}
                {runResult.returnValue !== undefined && (
                  <div style={{ marginBottom: 10 }}>
                    <CheckCircleOutlined style={{ color: '#52c41a' }} />
                    <Text strong style={{ marginLeft: 6 }}>
                      返回值：
                    </Text>
                    <Text code>{runResult.returnValue}</Text>
                  </div>
                )}
                {runResult.warnings.length > 0 && (
                  <Alert
                    type="warning"
                    showIcon
                    message="执行提示"
                    description={
                      <ul style={{ margin: 0, paddingLeft: 18 }}>
                        {runResult.warnings.map((w, i) => (
                          <li key={i}>{w}</li>
                        ))}
                      </ul>
                    }
                  />
                )}
                {runResult.output.length === 0 &&
                  runResult.returnValue === undefined &&
                  runResult.warnings.length === 0 && (
                    <Text type="secondary">没有输出，也没有返回值（void 方法）。</Text>
                  )}
              </Card>
            </Col>
          </Row>
        )}
      </div>
  
      </LessonShell>
    );
};

export default PlaygroundPage;
