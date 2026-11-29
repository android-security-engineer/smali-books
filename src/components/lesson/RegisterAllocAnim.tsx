import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  gray: '#8c8c8c',
  red: '#ff4d4f',
};

export interface RegAnimConfig {
  locals: number;
  /** 参数类型列表：'int' | 'long' */
  params: Array<'int' | 'long'>;
  isStatic: boolean;
}

interface Step {
  /** 已分配的格子数（v0 开始） */
  allocated: number;
  /** 当前正在分配的格子索引 */
  cursor: number;
  /** 说明 */
  note: string;
  /** 高亮哪些格子 */
  highlight: number[];
}

/** 把"方法签名"翻译成一串分配步骤 */
function buildSteps(cfg: RegAnimConfig): Step[] {
  const steps: Step[] = [];
  let v = 0;

  // 1. 局部变量
  for (let i = 0; i < cfg.locals; i++) {
    steps.push({
      allocated: v + 1,
      cursor: v,
      note: `.locals ${cfg.locals}：先分配 ${i + 1} 个局部寄存器 v${v}`,
      highlight: [v],
    });
    v += 1;
  }

  // 2. this
  if (!cfg.isStatic) {
    steps.push({
      allocated: v + 1,
      cursor: v,
      note: '实例方法：p0 被 this 占用（静态方法没有这一步）',
      highlight: [v],
    });
    v += 1;
  }

  // 3. 参数
  cfg.params.forEach((t, i) => {
    if (t === 'long') {
      steps.push({
        allocated: v + 2,
        cursor: v,
        note: `第 ${i + 1} 个参数是 long：占两个格子（低 32 位 + 高 32 位）`,
        highlight: [v, v + 1],
      });
      v += 2;
    } else {
      steps.push({
        allocated: v + 1,
        cursor: v,
        note: `第 ${i + 1} 个参数是 int：占一个格子`,
        highlight: [v],
      });
      v += 1;
    }
  });

  steps.push({
    allocated: v,
    cursor: -1,
    note: `分配完成：共 ${v} 个寄存器，v0 ~ v${v - 1}`,
    highlight: Array.from({ length: v }, (_, i) => i),
  });

  return steps;
}

const Configurable: React.FC = () => {
  const [cfg, setCfg] = useCfg();
  const steps = useMemo(() => buildSteps(cfg), [cfg]);
  const [idx, setIdx] = useState(steps.length - 1);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setIdx(steps.length - 1);
    setPlaying(false);
  }, [steps.length]);

  useEffect(() => {
    if (timer.current) clearInterval(timer.current);
    if (playing) {
      timer.current = setInterval(() => {
        setIdx((i) => {
          if (i >= steps.length - 1) {
            setPlaying(false);
            return i;
          }
          return i + 1;
        });
      }, 900);
    }
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [playing, steps.length]);

  const st = steps[Math.min(idx, steps.length - 1)];
  const total = steps[steps.length - 1].allocated;
  const boxW = 62;
  const gap = 6;
  const svgW = Math.max(420, total * (boxW + gap) + 60);

  // p 编号：从 locals 开始
  // 静态方法：参数从 locals 开始；实例方法：this 是 p0
  const pLabels: Array<{ v: number; p: string; color: string }> = [];
  let pIdx = 0;
  let pos = cfg.locals;
  if (!cfg.isStatic) {
    pLabels.push({ v: pos, p: `p${pIdx}`, color: C.purple });
    pos += 1;
    pIdx += 1;
  }
  cfg.params.forEach((t) => {
    pLabels.push({ v: pos, p: `p${pIdx}`, color: C.green });
    if (t === 'long') {
      pLabels.push({ v: pos + 1, p: `${pIdx} 高`, color: C.orange });
      pos += 2;
      pIdx += 1;
    } else {
      pos += 1;
      pIdx += 1;
    }
  });

  return (
    <Card
      size="small"
      style={{ marginBottom: 16 }}
      title={<Space><span>🎬</span><Text strong>寄存器是怎么一个一个分配出来的（动画）</Text></Space>}
      extra={
        <Space size={4}>
          <Button size="small" icon={<StepBackwardOutlined />} disabled={idx === 0} onClick={() => { setPlaying(false); setIdx((i) => Math.max(0, i - 1)); }} />
          <Button
            size="small"
            type="primary"
            icon={playing ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
            onClick={() => {
              if (idx >= steps.length - 1) setIdx(0);
              setPlaying(!playing);
            }}
          >
            {playing ? '暂停' : '播放'}
          </Button>
          <Button size="small" icon={<StepForwardOutlined />} disabled={idx >= steps.length - 1} onClick={() => { setPlaying(false); setIdx((i) => Math.min(steps.length - 1, i + 1)); }} />
          <Button size="small" icon={<ReloadOutlined />} onClick={() => { setPlaying(false); setIdx(0); }} />
        </Space>
      }
    >
      <svg viewBox={`0 0 ${svgW} 200`} style={{ width: '100%', height: 'auto', display: 'block' }}>
        <defs>
          <marker id="ra-ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#fa8c16" />
          </marker>
        </defs>

        {/* 公式条 */}
        <text x={10} y={20} fontSize={11} fill={C.gray}>
          {`总寄存器 = .locals ${cfg.locals} + 参数 ${total - cfg.locals} = ${total}`}
        </text>

        {/* 格子 */}
        {Array.from({ length: total }, (_, i) => {
          const allocated = i < st.allocated;
          const isCursor = i === st.cursor;
          const hi = st.highlight.includes(i);
          const x = 30 + i * (boxW + gap);
          const y = 50;
          const isLocal = i < cfg.locals;

          let border = '#e8e8e8';
          let bg = '#fbfbfb';
          let label = '?';
          let sub = '';
          if (allocated) {
            border = isLocal ? C.blue : C.green;
            bg = isLocal ? C.blueBg : C.greenBg;
            label = `v${i}`;
            sub = isLocal ? '局部' : '参数';
          }
          if (isCursor) {
            border = C.orange;
            bg = C.orangeBg;
          }

          return (
            <g key={i}>
              <rect
                x={x}
                y={y}
                width={boxW}
                height={54}
                rx={7}
                fill={bg}
                stroke={border}
                strokeWidth={isCursor || hi ? 2.5 : 1.5}
                strokeDasharray={allocated ? undefined : '4,3'}
              />
              {allocated ? (
                <>
                  <text x={x + boxW / 2} y={y + 23} textAnchor="middle" fontSize={13} fontWeight={700} fill={border}>{label}</text>
                  <text x={x + boxW / 2} y={y + 40} textAnchor="middle" fontSize={9} fill={C.gray}>{sub}</text>
                </>
              ) : (
                <text x={x + boxW / 2} y={y + 33} textAnchor="middle" fontSize={16} fill="#d9d9d9">?</text>
              )}
            </g>
          );
        })}

        {/* p 编号箭头：未分配完成时显示为灰色虚线，完成后变为实色 */}
        {pLabels.map((pl, i) => {
            const x = 30 + pl.v * (boxW + gap) + boxW / 2;
            const done = idx >= steps.length - 1;
            return (
              <g key={i} opacity={done ? 1 : 0.25}>
                <line
                  x1={x}
                  y1={106}
                  x2={x}
                  y2={126}
                  stroke={pl.color}
                  strokeWidth={1.4}
                  strokeDasharray={done ? undefined : '4,3'}
                  markerEnd="url(#ra-ar)"
                />
                <text x={x} y={142} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={pl.color}>{pl.p}</text>
              </g>
            );
          })}

        {/* 说明 */}
        <text x={10} y={172} fontSize={11} fill={C.purple}>{st.note}</text>
        <text x={10} y={190} fontSize={10} fill={C.gray}>
          {idx >= steps.length - 1 ? 'pN 只是 v(locals + N) 的别名，不是新格子' : `已分配 ${st.allocated} 个，还有 ${total - st.allocated} 个没分配`}
        </text>
      </svg>

      <div style={{ display: 'flex', gap: 12, marginTop: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <Space size={6}>
          <Text style={{ fontSize: 12 }}>.locals</Text>
          <Segmented
            size="small"
            value={cfg.locals}
            onChange={(v) => setCfg({ ...cfg, locals: Number(v) })}
            options={[0, 1, 2, 3].map((n) => ({ value: n, label: String(n) }))}
          />
        </Space>
        <Space size={6}>
          <Text style={{ fontSize: 12 }}>方法类型</Text>
          <Segmented
            size="small"
            value={cfg.isStatic ? 'static' : 'instance'}
            onChange={(v) => setCfg({ ...cfg, isStatic: v === 'static' })}
            options={[
              { value: 'static', label: '静态' },
              { value: 'instance', label: '实例' },
            ]}
          />
        </Space>
        <Space size={6}>
          <Text style={{ fontSize: 12 }}>参数</Text>
          <Button size="small" onClick={() => setCfg({ ...cfg, params: cfg.params.length ? cfg.params.slice(0, -1) : [] })}>
            −
          </Button>
          <Text style={{ fontSize: 12, fontFamily: mono, minWidth: 64, textAlign: 'center' }}>
            {cfg.params.length ? cfg.params.map((t) => (t === 'long' ? 'J' : 'I')).join('') : '（无）'}
          </Text>
          <Button size="small" onClick={() => setCfg({ ...cfg, params: [...cfg.params, 'int'] })}>
            +int
          </Button>
          <Button size="small" onClick={() => setCfg({ ...cfg, params: [...cfg.params, 'long'] })}>
            +long
          </Button>
        </Space>
      </div>
    </Card>
  );
};

function useCfg(): [RegAnimConfig, (c: RegAnimConfig) => void] {
  const [cfg, setCfg] = useState<RegAnimConfig>({ locals: 1, params: ['int', 'int'], isStatic: false });
  return [cfg, setCfg];
}

export default Configurable;
