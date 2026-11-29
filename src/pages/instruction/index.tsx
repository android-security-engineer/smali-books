import React, { useMemo, useState } from 'react';
import { Typography, Card, Row, Col, Select, Button, Space, Tag, Slider, Alert, Divider } from 'antd';
import {
  PlayCircleOutlined,
  PauseCircleOutlined,
  StepForwardOutlined,
  StepBackwardOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import CodePane from '../../components/smali/CodePane';
import RegisterBoard from '../../components/smali/RegisterBoard';
import { useAnimation } from '../../hooks/useAnimation';
import { runSmali } from '../../engine/executor';
import { Int } from '../../engine/types';

const { Title, Paragraph, Text } = Typography;

interface ExampleSet {
  key: string;
  name: string;
  tag: string;
  source: string;
  args: Array<{ kind: 'int' | 'string'; value: number | string }>;
  /** 一句话说明这个例子想让你看懂什么 */
  focus: string;
}

const examples: ExampleSet[] = [
  {
    key: 'add',
    name: '加法 add(3, 5)',
    tag: '参数与运算',
    focus: '看 p 参数寄存器如何被复制进局部寄存器 v，以及 add-int 的三地址形式。',
    source: `.method public static add(II)I
    .locals 2

    const/4 v0, 0x0        # v0 = 0
    move v1, p0            # v1 = a
    add-int v0, v0, v1     # v0 = 0 + a
    move v1, p1            # v1 = b
    add-int v0, v0, v1     # v0 = (0+a) + b
    return v0
.end method`,
    args: [
      { kind: 'int', value: 3 },
      { kind: 'int', value: 5 },
    ],
  },
  {
    key: 'if',
    name: '条件判断 max(3, 7)',
    tag: '跳转',
    focus: 'if-le 是"反向条件"：条件成立才跳，所以它是 Java 里 if (a > b) 的编译结果。',
    source: `.method public static max(II)I
    .locals 1

    if-le p0, p1, :cond_0   # if (a <= b) goto cond_0
    return p0               # else: return a
:cond_0
    return p1               # return b
.end method`,
    args: [
      { kind: 'int', value: 3 },
      { kind: 'int', value: 7 },
    ],
  },
  {
    key: 'loop',
    name: '循环求和 sum(3)',
    tag: '循环',
    focus: '循环 = 条件判断 + 回边 goto。关注 v1 计数器怎么变化、什么时候跳出。',
    source: `.method public static sum(I)I
    .locals 2

    const/4 v0, 0x0          # v0 = total = 0
    const/4 v1, 0x0          # v1 = i = 0
:loop
    if-ge v1, p0, :end       # if (i >= n) break
    add-int v0, v0, v1       # total += i
    add-int/lit8 v1, v1, 1   # i++
    goto :loop
:end
    return v0
.end method`,
    args: [{ kind: 'int', value: 3 }],
  },
  {
    key: 'string',
    name: '字符串拼接与打印',
    tag: '调用',
    focus: 'invoke 的参数列表、move-result-object 取返回值、sget-object 读静态字段。',
    source: `.method public static main()V
    .locals 2

    new-instance v0, Ljava/lang/StringBuilder;
    invoke-direct {v0}, Ljava/lang/StringBuilder;-><init>()V
    const-string v1, "Smali"
    invoke-virtual {v0, v1}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;
    move-result-object v0
    const-string v1, " Books"
    invoke-virtual {v0, v1}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;
    move-result-object v0
    invoke-virtual {v0}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;
    move-result-object v1
    sget-object v0, Ljava/lang/System;->out:Ljava/io/PrintStream;
    invoke-virtual {v0, v1}, Ljava/io/PrintStream;->println(Ljava/lang/String;)V
    return-void
.end method`,
    args: [],
  },
];


/** 一条指令 → 一个寄存器的变化，用图说清楚 */
const InstructionEffectFigure: React.FC = () => (
  <figure style={{ margin: '0 0 16px' }}>
    <svg viewBox="0 0 720 130" style={{ width: '100%', maxWidth: 720, height: 'auto', display: 'block' }}>
      <defs>
        <marker id="ie-ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#ff4d4f" />
        </marker>
      </defs>
      <text x={16} y={24} fontSize={11} fill="#8c8c8c">执行前</text>
      <rect x={16} y={36} width={110} height={46} rx={8} fill="#e6f7ff" stroke="#1890ff" strokeWidth={2} />
      <text x={71} y={58} textAnchor="middle" fontSize={13} fontWeight={700} fill="#1890ff">v0 = 0</text>
      <text x={71} y={75} textAnchor="middle" fontSize={10} fill="#8c8c8c">旧值</text>

      <text x={160} y={62} fontSize={13} fontFamily="monospace" fill="#722ed1">add-int/lit8 v0, v0, 1</text>
      <line x1={352} y1={58} x2={396} y2={58} stroke="#ff4d4f" strokeWidth={2} markerEnd="url(#ie-ar)" />

      <text x={410} y={24} fontSize={11} fill="#8c8c8c">执行后</text>
      <rect x={410} y={36} width={118} height={46} rx={8} fill="#fff1f0" stroke="#ff4d4f" strokeWidth={2} />
      <text x={469} y={58} textAnchor="middle" fontSize={13} fontWeight={700} fill="#ff4d4f">v0 = 1</text>
      <text x={469} y={75} textAnchor="middle" fontSize={10} fill="#8c8c8c">新值（红 = 变了）</text>

      <rect x={542} y={36} width={164} height={46} rx={8} fill="#fafafa" stroke="#e8e8e8" />
      <text x={554} y={56} fontSize={11.5} fill="#595959">其他寄存器不动。</text>
      <text x={554} y={73} fontSize={11.5} fill="#595959">只盯变红的格子。</text>
    </svg>
  </figure>
);

const InstructionPage: React.FC = () => {
  const [selectedKey, setSelectedKey] = useState('add');
  const example = examples.find((e) => e.key === selectedKey)!;

  const result = useMemo(
    () =>
      runSmali({
        source: example.source,
        args: example.args.map((a) => (a.kind === 'string' ? { kind: 'string' as const, v: String(a.value) } : Int(Number(a.value)))),
      }),
    [example]
  );

  const steps = result.steps;
  const total = steps.length;

  const {
    currentStep,
    isPlaying,
    play,
    pause,
    reset,
    stepForward,
    stepBackward,
    goToStep,
  } = useAnimation({ totalSteps: total, interval: 1600 });

  const current = steps[Math.min(currentStep, total - 1)];

  // v 编号形式的变化寄存器
  const changedV = current
    ? current.changes.map((c) => {
        const n = parseInt(c.name.replace(/^[vp]/, ''), 10);
        return c.name.trim().startsWith('p') ? 'v' + (parseMethodLocals(example.source) + n) : 'v' + n;
      })
    : [];

  const prevValues: Record<string, string> = {};
  if (current) {
    Object.entries(current.before).forEach(([k, v]) => {
      prevValues[k] = v;
    });
  }
  // before 里 p 寄存器不在快照里；补上 p 的"旧值"（通过名字映射）
  if (current) {
    current.changes.forEach((c) => {
      if (c.name.trim().startsWith('p')) {
        prevValues[c.name.trim()] = ''; // UI 里用 v 名展示，这里不显示划掉值
      }
    });
  }

  return (
      <LessonShell
        lessonId="animation"
        headerMode="breadcrumb"
        goals={[
          '用动画强化「一条指令执行后寄存器怎么变」的直觉',
          '关注跳转：什么时候跳、跳到哪、条件是什么',
        ]}
      >
      <div>
        <Title level={2}>🎬 指令执行动画</Title>
        <Paragraph>
          引擎逐条执行指令，每一步都把寄存器状态快照下来。你可以单步、拖动进度、或让它自动播放。
          <Text type="secondary">（想改代码自己试？去「🧪 Smali 实验室」）</Text>
        </Paragraph>

        <Card size="small" style={{ marginBottom: 16 }}>
          <Space wrap>
            <Text strong>示例：</Text>
            <Select
              value={selectedKey}
              onChange={(v) => { setSelectedKey(v); reset(); }}
              style={{ width: 210 }}
              options={examples.map((e) => ({ value: e.key, label: e.name }))}
            />
            <Tag color="blue">{example.tag}</Tag>
            <Divider type="vertical" />
            <Button
              icon={<StepBackwardOutlined />}
              onClick={stepBackward}
              disabled={currentStep === 0}
            />
            {isPlaying ? (
              <Button icon={<PauseCircleOutlined />} onClick={pause} type="primary" danger>
                暂停
              </Button>
            ) : (
              <Button icon={<PlayCircleOutlined />} onClick={play} type="primary">
                播放
              </Button>
            )}
            <Button
              icon={<StepForwardOutlined />}
              onClick={stepForward}
              disabled={currentStep >= total - 1}
            />
            <Button icon={<ReloadOutlined />} onClick={reset} />
            <Tag color="green">步骤 {currentStep + 1} / {total}</Tag>
          </Space>
          <div style={{ marginTop: 12 }}>
            <Slider
              min={0}
              max={Math.max(0, total - 1)}
              value={currentStep}
              onChange={(v) => goToStep(v)}
              tooltip={{ formatter: (v) => `第 ${(v ?? 0) + 1} 步` }}
            />
          </div>
        </Card>

        <InstructionEffectFigure />
        <Alert
          type="info"
          showIcon
          message={`这个例子要你看懂：${example.focus}`}
          style={{ marginBottom: 16 }}
        />

        <Row gutter={16}>
          <Col xs={24} lg={13}>
            <Card title="Smali 代码" styles={{ body: { padding: 0 } }}>
              <CodePane
                source={example.source}
                activeLine={current?.line}
                maxHeight={420}
              />
            </Card>
          </Col>
          <Col xs={24} lg={11}>
            <Card title="寄存器状态" styles={{ body: { padding: 12 } }}>
              {current && (
                <RegisterBoard
                  values={current.after}
                  totalRegisters={totalRegistersOf(example.source)}
                  locals={parseMethodLocals(example.source)}
                  params={paramsOf(example.source)}
                  changedRegisters={changedV}
                  previousValues={prevValues}
                  compact
                />
              )}
            </Card>
          </Col>
        </Row>

        <Row gutter={16} style={{ marginTop: 16 }}>
          <Col xs={24} lg={13}>
            <Card title="执行轨迹（点任意一步跳过去）">
              <div style={{ maxHeight: 260, overflow: 'auto' }}>
                {steps.map((s, i) => {
                  const active = i === currentStep;
                  return (
                    <div
                      key={i}
                      onClick={() => goToStep(i)}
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
                      <Text type="secondary" style={{ width: 46, flexShrink: 0, fontSize: 12 }}>
                        第 {i + 1} 步
                      </Text>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontFamily: 'monospace', fontSize: 12, color: '#722ed1', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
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
          <Col xs={24} lg={11}>
            <Card title="当前这一步">
              {current && (
                <>
                  <div
                    style={{
                      fontFamily: 'monospace',
                      fontSize: 13,
                      background: '#f9f0ff',
                      color: '#722ed1',
                      padding: '6px 10px',
                      borderRadius: 6,
                    }}
                  >
                    {current.instruction}
                  </div>
                  <Paragraph style={{ marginTop: 10, marginBottom: 6 }}>{current.explanation}</Paragraph>
                  {current.details && (
                    <Text type="secondary" style={{ fontSize: 12, lineHeight: 1.7 }}>
                      {current.details}
                    </Text>
                  )}
                  {current.jump && (
                    <Alert
                      style={{ marginTop: 10 }}
                      type={current.jump.taken ? 'success' : 'info'}
                      showIcon
                      message={current.jump.taken ? '发生跳转' : '不跳转'}
                      description={current.jump.reason}
                    />
                  )}
                  {current.effects.length > 0 && (
                    <div style={{ marginTop: 8 }}>
                      {current.effects.map((e, i) => (
                        <Tag key={i} color="orange" style={{ marginBottom: 4 }}>{e}</Tag>
                      ))}
                    </div>
                  )}
                </>
              )}
            </Card>
            {result.output.length > 0 && (
              <Card title="程序输出" style={{ marginTop: 16 }}>
                <pre style={{ background: '#1e1e1e', color: '#d4d4d4', padding: 10, borderRadius: 6, margin: 0, fontSize: 12 }}>
                  {result.output.join('\n')}
                </pre>
              </Card>
            )}
          </Col>
        </Row>
      </div>
  
      </LessonShell>
    );
};

// 从源码里推算寄存器布局（复用引擎解析器）
import { parseMethod } from '../../engine/parser';
import type { ParamRegisterInfo } from '../../engine/parser';
import LessonShell from '../../components/lesson/LessonShell';

function parseMethodLocals(source: string): number {
  return parseMethod(source).locals;
}

function totalRegistersOf(source: string): number {
  return parseMethod(source).totalRegisters;
}

function paramsOf(source: string): ParamRegisterInfo[] {
  return parseMethod(source).params;
}

export default InstructionPage;
