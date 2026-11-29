import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { Typography, Card, Row, Col, Select, Tag, Space, Alert, Button, Slider } from 'antd';
import {
  StepForwardOutlined,
  StepBackwardOutlined,
  ReloadOutlined,
  PlayCircleOutlined,
  PauseCircleOutlined,
} from '@ant-design/icons';
import CodePane from '../../components/smali/CodePane';
import { runSmali } from '../../engine/executor';
import { Int } from '../../engine/types';
import type { ControlFlowGraph } from '../../types';
import LessonShell from '../../components/lesson/LessonShell';
import { ReverseIfFigure } from '../../components/lesson/figures';
import ControlFlowAnimCard from '../../components/lesson/ControlFlowAnim';
import { SelfQuiz } from '../../components/lesson/explain';

const { Title, Paragraph, Text } = Typography;

interface CfgExample {
  key: string;
  name: string;
  cfg: ControlFlowGraph;
  source: string;
  args: Array<{ kind: 'int'; value: number }>;
  explanation: string;
  watch: string;
  /** 节点坐标（坐标原点是画布左上角；节点按中心定位） */
  positions: Record<string, { x: number; y: number }>;
}

const CANVAS_W = 760;
const CANVAS_H = 430;
const NODE_W = 156;
const NODE_H = 62;

const cfgExamples: CfgExample[] = [
  {
    key: 'ifelse',
    name: 'if-else 分支',
    source: `.method public static max(II)I
    .locals 1

    if-le p0, p1, :cond_0    # if (a <= b) goto cond_0
    return p0                # a > b → return a
:cond_0
    return p1                # a <= b → return b
.end method`,
    args: [
      { kind: 'int', value: 3 },
      { kind: 'int', value: 7 },
    ],
    watch: '点「单步」，看执行路径怎么走到 :cond_0 那一边',
    explanation:
      'Java 的 if (a > b) return a; else return b; 编译出来后条件被"取反"成 if-le：只有 a <= b 时才跳去 else 分支。这就是为什么看 Smali 时 if 的条件总是反的。',
    positions: {
      entry: { x: 380, y: 70 },
      thenBranch: { x: 175, y: 235 },
      else: { x: 585, y: 235 },
      exit: { x: 380, y: 375 },
    },
    cfg: {
      nodes: [
        { id: 'entry', label: 'if-le p0, p1', instructions: ['if-le p0, p1, :cond_0'], type: 'condition' },
        { id: 'thenBranch', label: 'a > b', instructions: ['return p0'], type: 'basic_block' },
        { id: 'else', label: 'a <= b', instructions: ['return p1'], type: 'basic_block' },
        { id: 'exit', label: '方法返回', instructions: [], type: 'exit' },
      ],
      edges: [
        { from: 'entry', to: 'thenBranch', label: '不跳转', type: 'false' },
        { from: 'entry', to: 'else', label: '跳转 :cond_0', type: 'true' },
        { from: 'thenBranch', to: 'exit', label: 'return p0', type: 'normal' },
        { from: 'else', to: 'exit', label: 'return p1', type: 'normal' },
      ],
    },
  },
  {
    key: 'while',
    name: 'while 循环',
    source: `.method public static count(I)I
    .locals 1

    const/4 v0, 0x0
:loop_start
    if-ge v0, p0, :loop_end   # if (i >= n) exit
    add-int/lit8 v0, v0, 0x1
    goto :loop_start
:loop_end
    return v0
.end method`,
    args: [{ kind: 'int', value: 3 }],
    watch: '单步执行，注意 goto 如何把执行流"倒回去"',
    explanation:
      '循环 = 条件判断 + 回边。循环体最后一条 goto 跳回循环头，循环条件用 if-ge（反向条件）判断是否退出。',
    positions: {
      init: { x: 350, y: 60 },
      cond: { x: 350, y: 175 },
      body: { x: 350, y: 315 },
      exit: { x: 620, y: 175 },
    },
    cfg: {
      nodes: [
        { id: 'init', label: '初始化', instructions: ['const/4 v0, 0x0'], type: 'basic_block' },
        { id: 'cond', label: 'if-ge v0, p0', instructions: ['if-ge v0, p0, :loop_end'], type: 'condition' },
        { id: 'body', label: '循环体', instructions: ['add-int/lit8 v0, v0, 0x1'], type: 'basic_block' },
        { id: 'exit', label: 'return v0', instructions: ['return v0'], type: 'exit' },
      ],
      edges: [
        { from: 'init', to: 'cond', type: 'normal' },
        { from: 'cond', to: 'exit', label: 'i >= n 退出', type: 'true' },
        { from: 'cond', to: 'body', label: 'i < n 继续', type: 'false' },
        { from: 'body', to: 'cond', label: 'goto 回边', type: 'loop' },
      ],
    },
  },
  {
    key: 'nested',
    name: '嵌套判断：符号分类',
    source: `.method public static classify(I)I
    .locals 1

    if-lez p0, :neg_or_zero   # if (n <= 0) goto neg_or_zero
    const/4 v0, 0x1
    return v0                 # n > 0 → 1

:neg_or_zero
    if-ltz p0, :neg           # if (n < 0) goto neg
    const/4 v0, 0x0
    return v0                 # n == 0 → 0

:neg
    const/4 v0, -0x1
    return v0                 # n < 0 → -1
.end method`,
    args: [{ kind: 'int', value: -5 }],
    watch: '把参数改成 -5 / 0 / 7 分别跑一次，看路径差异',
    explanation:
      '嵌套 if 就是多个"反向条件跳转"串联：每一层「条件不满足就往下走捷径」，剩下的情况层层深入。',
    positions: {
      entry: { x: 380, y: 60 },
      positive: { x: 160, y: 215 },
      check: { x: 480, y: 215 },
      zero: { x: 350, y: 365 },
      negative: { x: 625, y: 365 },
    },
    cfg: {
      nodes: [
        { id: 'entry', label: 'if-lez p0', instructions: ['if-lez p0, :neg_or_zero'], type: 'condition' },
        { id: 'positive', label: 'n > 0', instructions: ['const/4 v0, 0x1', 'return v0'], type: 'basic_block' },
        { id: 'check', label: 'if-ltz p0', instructions: ['if-ltz p0, :neg'], type: 'condition' },
        { id: 'zero', label: 'n == 0', instructions: ['const/4 v0, 0x0', 'return v0'], type: 'basic_block' },
        { id: 'negative', label: 'n < 0', instructions: ['const/4 v0, -0x1', 'return v0'], type: 'basic_block' },
      ],
      edges: [
        { from: 'entry', to: 'positive', label: 'n > 0', type: 'false' },
        { from: 'entry', to: 'check', label: 'n <= 0', type: 'true' },
        { from: 'check', to: 'zero', label: 'n == 0', type: 'false' },
        { from: 'check', to: 'negative', label: 'n < 0', type: 'true' },
      ],
    },
  },
];

const edgeColors: Record<string, string> = {
  normal: '#1890ff',
  true: '#52c41a',
  false: '#ff4d4f',
  loop: '#722ed1',
};

const nodeTheme = {
  exit: { bg: '#fff1f0', border: '#ff7875' },
  condition: { bg: '#fff7e6', border: '#fa8c16' },
  entry: { bg: '#f0f5ff', border: '#2f54eb' },
  default: { bg: '#e6f7ff', border: '#1890ff' },
};

function themeOf(type: string) {
  return (nodeTheme as Record<string, { bg: string; border: string }>)[type] ?? nodeTheme.default;
}

/**
 * 布局：每个节点是有意义的「中心点坐标」。边按节点包围盒边缘连，
 * 循环回边统一绕到左侧再回到条件节点的左边，避免穿过节点。
 */
function edgeGeometry(
  fromPos: { x: number; y: number },
  toPos: { x: number; y: number },
  isLoop: boolean,
  isCondition: { from: boolean; to: boolean },
  lateralOffset: number,
) {
  const fromLeft = fromPos.x - (isCondition.from ? NODE_W / 2 + 16 : NODE_W / 2);
  const toLeft = toPos.x - (isCondition.to ? NODE_W / 2 + 16 : NODE_W / 2);
  const toRight = toPos.x + (isCondition.to ? NODE_W / 2 + 16 : NODE_W / 2);

  if (isLoop) {
    // 从循环体左侧出发，从左侧绕回条件节点的左边
    const exitX = fromLeft;
    const enterX = toLeft;
    const bendX = exitX - 60 - lateralOffset;
    return {
      d: `M ${exitX} ${fromPos.y} C ${bendX} ${fromPos.y}, ${bendX} ${toPos.y}, ${enterX} ${toPos.y}`,
      // 标签放在左边弯折弧线的中段，弧形最外侧的位置
      labelX: Math.min(exitX, enterX) - 34,
      labelY: (fromPos.y + toPos.y) / 2,
    };
  }

  if (Math.abs(fromPos.x - toPos.x) < 24) {
    // 垂直连接
    const goingDown = toPos.y > fromPos.y;
    const y1 = fromPos.y + (goingDown ? NODE_H / 2 : -NODE_H / 2);
    const y2 = toPos.y - (goingDown ? NODE_H / 2 : -NODE_H / 2);
    return {
      d: `M ${fromPos.x} ${y1} L ${toPos.x} ${y2}`,
      labelX: fromPos.x + lateralOffset,
      labelY: (y1 + y2) / 2,
    };
  }

  // 斜向连接：从下方节点连到目标时，从目标的左/右边缘接入，避免穿字
  const goingDown = toPos.y > fromPos.y;
  const y1 = fromPos.y + (goingDown ? NODE_H / 2 : -NODE_H / 2);
  const y2 = toPos.y - (goingDown ? NODE_H / 2 : -NODE_H / 2);
  const startX = fromPos.x + lateralOffset * 0.5;
  // 从目标节点的左/右边缘接入，避免曲线穿过文字
  const endX = fromPos.x < toPos.x ? toLeft : toRight;
  const midY = (y1 + y2) / 2;
  return {
    d: `M ${startX} ${y1} C ${startX} ${midY}, ${endX} ${midY}, ${endX} ${y2}`,
    labelX: (startX + endX) / 2,
    labelY: midY,
  };
}

const ControlFlowPage: React.FC = () => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [selected, setSelected] = useState(0);
  const example = cfgExamples[selected];

  const result = useMemo(
    () => runSmali({ source: example.source, args: example.args.map((a) => Int(a.value)) }),
    [example]
  );
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  const currentStepInfo = result.steps[Math.min(stepIdx, result.steps.length - 1)];
  const activeLine = currentStepInfo && currentStepInfo.index > 0 ? currentStepInfo.line : undefined;

  const activeNodeId = useMemo(() => {
    if (!activeLine) return null;
    // 去掉行内注释后再匹配，避免注释里出现同样的指令名造成误判
    const code = (example.source.split('\n')[activeLine] ?? '').split('#')[0].trim();
    if (!code) return null;
    // 第一步用「完整指令文本」精确匹配，比如 return p0 与 return p1 必须区分开
    const exact = example.cfg.nodes.find((node) =>
      node.instructions.some((ins) => code === ins.trim())
    );
    if (exact) return exact.id;
    // 退化到 opcode 匹配
    const opcode = code.split(/\s+/)[0];
    const loose = example.cfg.nodes.find((node) =>
      node.instructions.some((ins) => ins.trim().split(/\s+/)[0] === opcode)
    );
    return loose?.id ?? null;
  }, [activeLine, example]);

  // 自动播放
  useEffect(() => {
    if (!playing) return;
    const total = result.steps.length;
    const t = setInterval(() => {
      setStepIdx((i) => {
        if (i >= total - 1) return i;
        return i + 1;
      });
    }, 1400);
    return () => clearInterval(t);
  }, [playing, result.steps.length]);

  // 播放到末尾自动停止
  useEffect(() => {
    if (playing && stepIdx >= result.steps.length - 1) setPlaying(false);
  }, [playing, stepIdx, result.steps.length]);

  // 切换示例时停止播放
  useEffect(() => {
    setPlaying(false);
  }, [selected]);

  // ① 静态层：只在切换示例时重绘一次（含入场动画）
  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();
    svg
      .attr('viewBox', `0 0 ${CANVAS_W} ${CANVAS_H}`)
      .attr('preserveAspectRatio', 'xMidYMid meet');

    const defs = svg.append('defs');
    Object.entries(edgeColors).forEach(([type, color]) => {
      defs
        .append('marker')
        .attr('id', `arrow-${type}`)
        .attr('viewBox', '0 0 10 10')
        .attr('refX', 9)
        .attr('refY', 5)
        .attr('markerWidth', 7)
        .attr('markerHeight', 7)
        .attr('orient', 'auto')
        .append('path')
        .attr('d', 'M 0 0 L 10 5 L 0 10 z')
        .attr('fill', color);
    });

    const g = svg.append('g');
    const pos = example.positions;
    const condOf = (id: string) => example.cfg.nodes.find((n) => n.id === id)?.type === 'condition';

    // 边
    example.cfg.edges.forEach((edge, i) => {
      const from = pos[edge.from];
      const to = pos[edge.to];
      if (!from || !to) return;

      const color = edgeColors[edge.type] ?? '#999';
      const isLoop = edge.type === 'loop';
      // 同一目标的多条边横向错开，避免箭头重叠
      const siblings = example.cfg.edges.filter((e) => e.to === edge.to);
      const rank = siblings.findIndex((e) => e === edge);
      const lateral = siblings.length > 1 ? (rank - (siblings.length - 1) / 2) * 40 : 0;
      const geo = edgeGeometry(from, to, isLoop, { from: condOf(edge.from), to: condOf(edge.to) }, lateral);

      const edgeG = g.append('g').attr('class', 'edge-layer').attr('opacity', 0);
      edgeG
        .append('path')
        .attr('d', geo.d)
        .attr('fill', 'none')
        .attr('stroke', color)
        .attr('stroke-width', 2)
        .attr('marker-end', `url(#arrow-${edge.type})`);

      if (edge.label) {
        const w = Math.max(56, edge.label.length * 7.2 + 12);
        edgeG
          .append('rect')
          .attr('x', geo.labelX - w / 2)
          .attr('y', geo.labelY - 9)
          .attr('width', w)
          .attr('height', 18)
          .attr('rx', 4)
          .attr('fill', '#ffffff')
          .attr('fill-opacity', 0.92);
        edgeG
          .append('text')
          .attr('x', geo.labelX)
          .attr('y', geo.labelY + 4)
          .attr('text-anchor', 'middle')
          .attr('font-size', 10.5)
          .attr('fill', color)
          .attr('font-weight', 600)
          .text(edge.label);
      }
      edgeG.transition().delay(i * 90).duration(350).attr('opacity', 1);
    });

    // 节点
    example.cfg.nodes.forEach((node, i) => {
      const p = pos[node.id];
      if (!p) return;
      const theme = themeOf(node.type);
      const isCond = node.type === 'condition';

      const nodeG = g
        .append('g')
        .attr('class', 'cfg-node')
        .attr('data-node-id', node.id)
        .attr('transform', `translate(${p.x}, ${p.y})`)
        .attr('opacity', 0);

      if (isCond) {
        const w = NODE_W + 14;
        nodeG
          .append('polygon')
          .attr('class', 'node-shape')
          .attr('data-bg', theme.bg)
          .attr('data-border', theme.border)
          .attr(
            'points',
            `0,0 ${-w / 2},0 ${-w / 2 - 16},${NODE_H / 2} ${-w / 2},${NODE_H} 0,${NODE_H} ${w / 2},${NODE_H} ${w / 2 + 16},${NODE_H / 2} ${w / 2},0`,
          )
          .attr('fill', theme.bg)
          .attr('stroke', theme.border)
          .attr('stroke-width', 2);
      } else {
        nodeG
          .append('rect')
          .attr('class', 'node-shape')
          .attr('data-bg', theme.bg)
          .attr('data-border', theme.border)
          .attr('x', -NODE_W / 2)
          .attr('width', NODE_W)
          .attr('height', NODE_H)
          .attr('rx', node.type === 'exit' ? 30 : 8)
          .attr('fill', theme.bg)
          .attr('stroke', theme.border)
          .attr('stroke-width', 2);
      }

      nodeG
        .append('text')
        .attr('class', 'node-label')
        .attr('x', 0)
        .attr('y', node.instructions.length && !isCond ? NODE_H / 2 - 6 : NODE_H / 2 + 5)
        .attr('text-anchor', 'middle')
        .attr('font-size', 13)
        .attr('font-weight', 700)
        .attr('fill', theme.border)
        .text(node.label);

      if (!isCond && node.instructions.length > 0) {
        nodeG
          .append('text')
          .attr('x', 0)
          .attr('y', NODE_H / 2 + 13)
          .attr('text-anchor', 'middle')
          .attr('font-size', 9.5)
          .attr('fill', '#8c8c8c')
          .text(node.instructions[0]);
      }

      nodeG.transition().delay(i * 80).duration(350).attr('opacity', 1);
    });
  }, [example]);

  // ② 高亮层：只在当前节点变化时改样式，绝不重绘
  useEffect(() => {
    if (!svgRef.current) return;
    d3.select(svgRef.current)
      .selectAll<SVGGElement, unknown>('g.cfg-node')
      .each(function () {
        const node = d3.select(this);
        const id = node.attr('data-node-id');
        const active = id === activeNodeId;
        node
          .select('.node-shape')
          .attr('fill', active ? '#fff1f0' : node.select('.node-shape').attr('data-bg'))
          .attr('stroke', active ? '#ff4d4f' : node.select('.node-shape').attr('data-border'))
          .attr('stroke-width', active ? 3.5 : 2);
        node.select('.node-label').attr('fill', active ? '#ff4d4f' : node.select('.node-shape').attr('data-border'));
      });
  }, [activeNodeId]);

  const goStep = (v: number) => setStepIdx(Math.max(0, Math.min(v, result.steps.length - 1)));

  return (
      <LessonShell
        lessonId="controlflow"
        headerMode="breadcrumb"
        goals={[
          '看懂 if 指令是「条件成立才跳」，以及 Java 的 if 为什么被编译成反条件',
          '知道循环就是「条件判断 + goto 回边」',
          '能把一段 Smali 画成控制流图，或从图读回代码',
        ]}
        quiz={
        <SelfQuiz
          items={[
            { question: '实现 for (i=0; i<n; i++) 的循环条件，Smali 里通常写成？', options: ['if-ge i, n, :loop', 'if-ge i, n, :end', 'if-lt i, n, :end'], answer: 1, explanation: '编译器用「条件不满足就跳出」的布局：i >= n 时跳到 :end。所以 i < n 变成了 if-ge ... :end。' },
            { question: 'goto 在循环里的作用？', options: ['结束循环', '把执行流跳回循环开头（形成环）', '跳到方法末尾'], answer: 1, explanation: '循环体末尾的 goto 是回边，跳到循环头，形成一个环。' },
          ]}
        />
        }
      >
      <div>
        <Title level={2}>🔀 控制流图</Title>
        <Paragraph>
          Smali 里没有大括号、没有缩进约束，只有<Text strong>标签</Text>（:label）和<Text strong>跳转</Text>（if-xx / goto）。
          把执行路径画成图，就能一眼看出 Java 的 if-else 和循环在字节码里到底是什么形状。
        </Paragraph>

        <Alert
          type="warning"
          showIcon
          message="关键理解"
          description="if 指令是「条件成立才跳转」，所以 Java 的 if (a > b) 编译出来反而长成 if-le（a <= b）。看图："
          style={{ marginBottom: 16 }}
        />
        <ReverseIfFigure javaCondition="a > b" smaliCondition="a <= b" />

        <ControlFlowAnimCard />

        <Card size="small" style={{ marginBottom: 16 }}>
          <Space wrap>
            <Text strong>示例：</Text>
            <Select
              value={selected}
              onChange={(v) => {
                setSelected(v);
                setStepIdx(0);
              }}
              style={{ width: 220 }}
              options={cfgExamples.map((e, i) => ({ value: i, label: e.name }))}
            />
            <Tag color="blue">{example.watch}</Tag>
            <Button
              size="small"
              icon={<StepBackwardOutlined />}
              disabled={stepIdx <= 0}
              onClick={() => {
                setPlaying(false);
                goStep(stepIdx - 1);
              }}
            />
            <Button
              size="small"
              type="primary"
              icon={playing ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
              onClick={() => {
                if (stepIdx >= result.steps.length - 1) setStepIdx(0);
                setPlaying(!playing);
              }}
            >
              {playing ? '暂停' : '播放'}
            </Button>
            <Button
              size="small"
              icon={<StepForwardOutlined />}
              disabled={stepIdx >= result.steps.length - 1}
              onClick={() => {
                setPlaying(false);
                goStep(stepIdx + 1);
              }}
            />
            <Button
              size="small"
              icon={<ReloadOutlined />}
              onClick={() => {
                setPlaying(false);
                goStep(0);
              }}
            />
            <Text type="secondary" style={{ fontSize: 12 }}>
              第 {Math.min(stepIdx + 1, result.steps.length)} / {result.steps.length} 步
            </Text>
          </Space>
          <Slider
            min={0}
            max={Math.max(0, result.steps.length - 1)}
            value={stepIdx}
            onChange={goStep}
            style={{ marginTop: 4, marginBottom: 0 }}
          />
        </Card>

        <Row gutter={16}>
          <Col xs={24} lg={14}>
            <Card title="控制流图" styles={{ body: { padding: 8 } }}>
              <svg ref={svgRef} style={{ width: '100%', height: 'auto', display: 'block' }} />
            </Card>
            <div style={{ marginTop: 10, textAlign: 'center' }}>
              <Space size={4} wrap>
                <Tag color="blue">■ 普通块</Tag>
                <Tag color="orange">⬡ 条件判断</Tag>
                <Tag color="red">● 退出</Tag>
                <Tag color="green">→ 跳转（条件成立）</Tag>
                <Tag color="red">→ 不跳转</Tag>
                <Tag color="purple">→ 循环回边</Tag>
              </Space>
            </div>
          </Col>
          <Col xs={24} lg={10}>
            <Card title="Smali 代码" styles={{ body: { padding: 0 } }}>
              <CodePane source={example.source} activeLine={activeLine} maxHeight={300} fontSize={12.5} />
            </Card>
            <Card title="说明" style={{ marginTop: 16 }}>
              <Paragraph>{example.explanation}</Paragraph>
              {currentStepInfo && (
                <Alert
                  type="info"
                  showIcon
                  message={`当前：${currentStepInfo.instruction}`}
                  description={currentStepInfo.explanation}
                />
              )}
            </Card>
          </Col>
        </Row>
      </div>
  
      </LessonShell>
    );
};

export default ControlFlowPage;
