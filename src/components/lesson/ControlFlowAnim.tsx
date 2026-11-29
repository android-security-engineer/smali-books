import React, { useEffect, useRef, useState } from 'react';
import { Card, Space, Button, Typography, Segmented } from 'antd';
import { PlayCircleOutlined, PauseCircleOutlined, StepBackwardOutlined, StepForwardOutlined, ReloadOutlined } from '@ant-design/icons';

const { Text } = Typography;
const mono = "'JetBrains Mono', Menlo, Consolas, monospace";

const C = {
  blue: '#1890ff',
  blueBg: '#e6f7ff',
  green: '#52c41a',
  greenBg: '#f6ffed',
  orange: '#fa8c16',
  orangeBg: '#fff7e6',
  purple: '#722ed1',
  purpleBg: '#f9f0ff',
  red: '#ff4d4f',
  redBg: '#fff1f0',
  gray: '#8c8c8c',
  grayBg: '#fafafa',
};

interface CfgDemo {
  name: string;
  /** 执行轨迹：每一步在哪个节点、走哪条边 */
  trace: Array<{ at: string; edge?: 'taken' | 'nottaken' | 'next'; note: string }>;
  nodes: Array<{ id: string; label: string; x: number; y: number; kind: 'cond' | 'body' | 'end' }>;
  edges: Array<{ from: string; to: string; kind: 'taken' | 'nottaken' | 'next'; label?: string }>;
}

const DEMOS: Record<string, CfgDemo> = {
  ifelse: {
    name: 'if-else（条件被取反）',
    nodes: [
      { id: 'entry', label: 'if-le p0, p1, :else', x: 20, y: 40, kind: 'cond' },
      { id: 'then', label: 'return p0（then）', x: 250, y: 110, kind: 'body' },
      { id: 'else', label: ':else → return p1', x: 480, y: 40, kind: 'body' },
    ],
    edges: [
      { from: 'entry', to: 'else', kind: 'taken', label: 'a ≤ b 时跳' },
      { from: 'entry', to: 'then', kind: 'nottaken', label: 'a > b 时落' },
    ],
    trace: [
      { at: 'entry', note: '执行 if-le：先判断 p0 ≤ p1 是否成立' },
      { at: 'entry', edge: 'nottaken', note: '不成立（a > b）→ 不跳，继续往下走' },
      { at: 'then', note: '执行 return p0，方法结束 —— 这就是 Java 的 then 分支' },
    ],
  },
  ifelse_taken: {
    name: 'if-else（条件成立）',
    nodes: [
      { id: 'entry', label: 'if-le p0, p1, :else', x: 20, y: 40, kind: 'cond' },
      { id: 'then', label: 'return p0（then）', x: 250, y: 110, kind: 'body' },
      { id: 'else', label: ':else → return p1', x: 480, y: 40, kind: 'body' },
    ],
    edges: [
      { from: 'entry', to: 'else', kind: 'taken', label: 'a ≤ b 时跳' },
      { from: 'entry', to: 'then', kind: 'nottaken', label: 'a > b 时落' },
    ],
    trace: [
      { at: 'entry', note: '执行 if-le：判断 p0 ≤ p1 是否成立' },
      { at: 'entry', edge: 'taken', note: '成立（a ≤ b）→ 跳转，跳到 :else 标签' },
      { at: 'else', note: '执行 return p1 —— 这才是 Java 的 else 分支' },
    ],
  },
  loop: {
    name: 'for 循环（条件不满足就跳出）',
    nodes: [
      { id: 'cond', label: 'if-ge v0, p0, :end', x: 20, y: 40, kind: 'cond' },
      { id: 'body', label: '循环体 + goto :cond', x: 250, y: 110, kind: 'body' },
      { id: 'end', label: ':end 退出', x: 480, y: 40, kind: 'end' },
    ],
    edges: [
      { from: 'cond', to: 'end', kind: 'taken', label: 'i ≥ n 时跳（退出）' },
      { from: 'cond', to: 'body', kind: 'nottaken', label: 'i < n 时落（继续）' },
      { from: 'body', to: 'cond', kind: 'next', label: 'goto 回边' },
    ],
    trace: [
      { at: 'cond', note: '判断 i ≥ n：成立就跳出循环' },
      { at: 'cond', edge: 'nottaken', note: '不成立（i < n）→ 继续执行循环体' },
      { at: 'body', note: '执行循环体，末尾 goto 跳回条件处' },
      { at: 'body', edge: 'next', note: '回边：goto :cond，形成循环' },
      { at: 'cond', note: '再来一轮：条件判断……直到 i ≥ n' },
    ],
  },
};

const CardImpl: React.FC = () => {
  const [demoKey, setDemoKey] = useState<keyof typeof DEMOS>('ifelse');
  const demo = DEMOS[demoKey];
  const [idx, setIdx] = useState(demo.trace.length - 1);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setIdx(DEMOS[demoKey].trace.length - 1);
    setPlaying(false);
  }, [demoKey]);

  useEffect(() => {
    if (timer.current) clearInterval(timer.current);
    if (playing) {
      timer.current = setInterval(() => {
        setIdx((i) => {
          if (i >= demo.trace.length - 1) {
            setPlaying(false);
            return i;
          }
          return i + 1;
        });
      }, 1300);
    }
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [playing, demo.trace.length]);

  const step = demo.trace[Math.min(idx, demo.trace.length - 1)];
  // 已经走过的节点 / 边
  const visitedNodes = new Set<string>();
  const visitedEdges = new Set<string>();
  for (let i = 0; i <= idx; i++) {
    visitedNodes.add(demo.trace[i].at);
    const e = demo.trace[i].edge;
    if (e) visitedEdges.add(`${demo.trace[i].at}->${e}`);
  }
  const activeEdge = step.edge ? `${step.at}->${step.edge}` : null;

  const nodeById = (id: string) => demo.nodes.find((n) => n.id === id)!;

  return (
    <Card
      size="small"
      style={{ marginBottom: 16 }}
      title={<Space><span>🎬</span><Text strong>执行路径追踪：条件怎么决定走向（动画）</Text></Space>}
      extra={
        <Space size={4}>
          <Button size="small" icon={<StepBackwardOutlined />} disabled={idx === 0} onClick={() => { setPlaying(false); setIdx((i) => Math.max(0, i - 1)); }} />
          <Button
            size="small"
            type="primary"
            icon={playing ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
            onClick={() => {
              if (idx >= demo.trace.length - 1) setIdx(0);
              setPlaying(!playing);
            }}
          >
            {playing ? '暂停' : '播放'}
          </Button>
          <Button size="small" icon={<StepForwardOutlined />} disabled={idx >= demo.trace.length - 1} onClick={() => { setPlaying(false); setIdx((i) => Math.min(demo.trace.length - 1, i + 1)); }} />
          <Button size="small" icon={<ReloadOutlined />} onClick={() => { setPlaying(false); setIdx(0); }} />
        </Space>
      }
    >
      <svg viewBox="0 0 700 190" style={{ width: '100%', height: 'auto', display: 'block' }}>
        <defs>
          <marker id="cf-an" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#52c41a" />
          </marker>
          <marker id="cf-an2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#fa8c16" />
          </marker>
          <marker id="cf-an3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#722ed1" />
          </marker>
        </defs>

        {/* 边 */}
        {demo.edges.map((e) => {
          const a = nodeById(e.from);
          const b = nodeById(e.to);
          const key = `${e.from}->${e.kind}`;
          const walked = visitedEdges.has(key);
          const active = activeEdge === key;
          const color = e.kind === 'taken' ? C.green : e.kind === 'nottaken' ? C.orange : C.purple;
          const marker = e.kind === 'taken' ? 'cf-an' : e.kind === 'nottaken' ? 'cf-an2' : 'cf-an3';
          const aW = maxW(a.label);
          const bW = maxW(b.label);
          // 回边（从下方节点指回上方节点）：从左下到左上，走一条弧线
          if (e.kind === 'next') {
            const start = { x: a.x + 10, y: a.y + 34 };
            const endX = b.x + 10;
            const endY = b.y + 34;
            return (
              <g key={key} opacity={walked || active ? 1 : 0.28}>
                <path
                  d={`M ${start.x} ${start.y} Q ${(start.x + endX) / 2} ${start.y + 46} ${endX} ${endY}`}
                  fill="none"
                  stroke={color}
                  strokeWidth={active ? 3.5 : walked ? 2.2 : 1.2}
                  strokeDasharray={walked || active ? undefined : '5,4'}
                  markerEnd={`url(#${marker})`}
                />
                {e.label && (
                  <text x={(start.x + endX) / 2} y={start.y + 40} textAnchor="middle" fontSize={9} fill={color}>{e.label}</text>
                )}
              </g>
            );
          }
          // 常规边：从节点右侧到目标左侧
          const x1 = a.x + aW;
          const y1 = a.y + 17;
          const x2 = b.x - 10;
          const y2 = b.y + 17;
          void bW;
          return (
            <g key={key} opacity={walked || active ? 1 : 0.28}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={color}
                strokeWidth={active ? 3.5 : walked ? 2.2 : 1.2}
                strokeDasharray={walked || active ? undefined : '5,4'}
                markerEnd={`url(#${marker})`}
              />
              {e.label && (
                <text
                  x={(x1 + x2) / 2}
                  y={(y1 + y2) / 2 + (e.kind === 'nottaken' ? 8 : -7)}
                  textAnchor="middle"
                  fontSize={9}
                  fill={color}
                >
                  {e.label}
                </text>
              )}
            </g>
          );
        })}

        {/* 节点 */}
        {demo.nodes.map((n) => {
          const visited = visitedNodes.has(n.id);
          const isNow = step.at === n.id;
          const base = n.kind === 'cond' ? C.orange : n.kind === 'end' ? C.red : C.blue;
          const bg = n.kind === 'cond' ? C.orangeBg : n.kind === 'end' ? C.redBg : C.blueBg;
          return (
            <g key={n.id}>
              <rect
                x={n.x}
                y={n.y}
                width={maxW(n.label)}
                height={34}
                rx={7}
                fill={isNow ? bg : visited ? bg : C.grayBg}
                stroke={base}
                strokeWidth={isNow ? 3 : visited ? 1.8 : 1}
                opacity={visited || isNow ? 1 : 0.5}
              />
              <text x={n.x + maxW(n.label) / 2} y={n.y + 22} textAnchor="middle" fontSize={10} fontFamily={mono} fill={base} fontWeight={isNow ? 700 : 400}>
                {n.label}
              </text>
              {isNow && <circle cx={n.x + maxW(n.label) / 2} cy={n.y - 8} r={5} fill={C.red} />}
            </g>
          );
        })}

        {/* 说明 */}
        <rect x={0} y={158} width={700} height={30} rx={6} fill="#fbfcfe" stroke="#eef0f4" />
        <text x={10} y={177} fontSize={11} fill={C.purple}>
          {`第 ${idx + 1}/${demo.trace.length} 步：${step.note}`}
        </text>
      </svg>

      <Space style={{ marginTop: 8 }} wrap>
        <Segmented
          size="small"
          value={demoKey}
          onChange={(v) => setDemoKey(v as keyof typeof DEMOS)}
          options={Object.entries(DEMOS).map(([k, d]) => ({ value: k, label: d.name }))}
        />
      </Space>
    </Card>
  );
};

/** 估算节点宽度：等宽字体约 6.3px/字符（10px 字号），两端留白 */
const widthCache = new Map<string, number>();
function maxW(label: string) {
  const hit = widthCache.get(label);
  if (hit !== undefined) return hit;
  const w = Math.max(120, label.length * 6.3 + 22);
  widthCache.set(label, w);
  return w;
}

export default CardImpl;
