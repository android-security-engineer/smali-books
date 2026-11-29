import React, { useEffect, useRef, useState } from 'react';
import { Card, Space, Button, Typography } from 'antd';
import { PlayCircleOutlined, PauseCircleOutlined, StepBackwardOutlined, StepForwardOutlined } from '@ant-design/icons';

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

interface Stage {
  title: string;
  /** 下方指令列表里哪一行高亮（-1 表示都不） */
  highlight: number;
  /** 寄存器展示 */
  regs: Array<{ name: string; value: string; tone: keyof typeof C }>;
  /** 悬空返回值 */
  floating?: string;
  /** 已回落到 v0 */
  landed?: boolean;
  note: string;
}

const INSTRUCTIONS = [
  '.locals 1',
  'const-string v0, "hello"',
  'invoke-virtual {v0}, Ljava/lang/String;->length()I',
  'move-result v1',
  'return v1',
];

const stages: Stage[] = [
  {
    title: '开始',
    highlight: -1,
    regs: [{ name: 'v0', value: '—', tone: 'gray' }, { name: 'v1', value: '—', tone: 'gray' }],
    note: '.locals 1 只分配了 v0；v1 是参数区（这里方法无参数，仍可作局部用）',
  },
  {
    title: '① 装字符串',
    highlight: 1,
    regs: [{ name: 'v0', value: '"hello"', tone: 'green' }, { name: 'v1', value: '—', tone: 'gray' }],
    note: 'const-string 把字符串放进 v0。注意字符串在 Dalvik 里也是"引用"。',
  },
  {
    title: '② 调用 length()',
    highlight: 2,
    regs: [{ name: 'v0', value: '"hello"', tone: 'green' }, { name: 'v1', value: '—', tone: 'gray' }],
    floating: '5',
    note: 'invoke 执行了，但结果 5 悬在半空——它没有自动进入任何寄存器！',
  },
  {
    title: '③ move-result 取回',
    highlight: 3,
    regs: [{ name: 'v0', value: '"hello"', tone: 'green' }, { name: 'v1', value: '5', tone: 'red' }],
    landed: true,
    note: 'move-result v1 把悬空的 5 搬进 v1。这一步漏掉，返回值就彻底丢了。',
  },
  {
    title: '④ 返回',
    highlight: 4,
    regs: [{ name: 'v0', value: '"hello"', tone: 'green' }, { name: 'v1', value: '5', tone: 'red' }],
    landed: true,
    note: 'return v1 把 5 作为方法返回值交出。',
  },
];

/** 方法调用全过程动画：invoke 不自动保存返回值，必须 move-result */
export const InvokeFlowAnim: React.FC = () => {
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (timer.current) clearInterval(timer.current);
    if (playing) {
      timer.current = setInterval(() => {
        setIdx((i) => {
          if (i >= stages.length - 1) {
            setPlaying(false);
            return i;
          }
          return i + 1;
        });
      }, 1500);
    }
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [playing]);

  const st = stages[idx];

  return (
    <Card
      size="small"
      style={{ marginBottom: 16 }}
      title={<Space><span>🎬</span><Text strong>调用一个方法，到底发生了什么（动画）</Text></Space>}
      extra={
        <Space size={4}>
          <Button
            size="small"
            icon={<StepBackwardOutlined />}
            disabled={idx === 0}
            onClick={() => { setPlaying(false); setIdx((i) => Math.max(0, i - 1)); }}
          />
          <Button
            size="small"
            type="primary"
            icon={playing ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
            onClick={() => {
              if (idx >= stages.length - 1) setIdx(0);
              setPlaying(!playing);
            }}
          >
            {playing ? '暂停' : '播放'}
          </Button>
          <Button
            size="small"
            icon={<StepForwardOutlined />}
            disabled={idx >= stages.length - 1}
            onClick={() => { setPlaying(false); setIdx((i) => Math.min(stages.length - 1, i + 1)); }}
          />
        </Space>
      }
    >
      <svg viewBox="0 0 760 220" style={{ width: '100%', height: 'auto', display: 'block' }}>
        <defs>
          <marker id="ifa-ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 0 L 10 5 L 0 10 z" fill={C.red} />
          </marker>
        </defs>

        {/* 左：指令列表 */}
        <rect x={8} y={12} width={390} height={196} rx={8} fill="#fbfcfe" stroke="#e8e8e8" />
        {INSTRUCTIONS.map((ins, i) => {
          const active = i === st.highlight;
          const passed = st.highlight > i;
          return (
            <g key={ins}>
              {active && <rect x={16} y={22 + i * 34} width={374} height={26} rx={5} fill={C.purpleBg} />}
              <text
                x={24}
                y={40 + i * 34}
                fontFamily={mono}
                fontSize={10.5}
                fill={active ? C.purple : passed ? '#bfbfbf' : '#595959'}
                fontWeight={active ? 700 : 400}
              >
                {ins}
              </text>
              {active && (
                <text x={388} y={40 + i * 34} textAnchor="end" fontSize={10.5} fill={C.purple}>
                  正在执行
                </text>
              )}
            </g>
          );
        })}

        {/* 右：寄存器 */}
        <text x={420} y={30} fontSize={11.5} fill={C.gray} fontWeight={600}>寄存器</text>
        {st.regs.map((r, i) => (
          <g key={r.name}>
            <rect
              x={420 + i * 160}
              y={40}
              width={148}
              height={50}
              rx={8}
              fill={C[`${r.tone}Bg` as keyof typeof C] as string}
              stroke={C[r.tone]}
              strokeWidth={2}
            />
            <text x={494 + i * 160} y={62} textAnchor="middle" fontSize={12} fontWeight={700} fill={C[r.tone]}>{r.name}</text>
            <text x={494 + i * 160} y={80} textAnchor="middle" fontSize={11.5} fontFamily={mono} fill={C[r.tone]}>
              {r.value}
            </text>
          </g>
        ))}

        {/* 悬空的返回值 */}
        {st.floating && (
          <g>
            <rect x={470} y={110} width={80} height={34} rx={17} fill={C.orangeBg} stroke={C.orange} strokeDasharray="4,3" strokeWidth={2} />
            <text x={510} y={131} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.orange}>{st.floating}</text>
            <text x={510} y={158} textAnchor="middle" fontSize={10.5} fill={C.orange}>返回值 · 悬空</text>
            {!st.landed && (
              <text x={510} y={176} textAnchor="middle" fontSize={10.5} fill={C.red} fontWeight={600}>
                ⚠ 还没进任何寄存器
              </text>
            )}
          </g>
        )}

        {/* 落地的箭头 */}
        {st.landed && (
          <g>
            <line x1={510} y1={110} x2={548} y2={98} stroke={C.red} strokeWidth={1.8} markerEnd="url(#ifa-ar)" />
            <text x={560} y={112} fontSize={10.5} fill={C.red}>已搬进 v1</text>
          </g>
        )}

        {/* 底部说明 */}
        <text x={8} y={202} fontSize={11} fill={C.gray}>{st.note}</text>
      </svg>

      <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
        {stages.map((s, i) => (
          <div
            key={s.title}
            onClick={() => { setPlaying(false); setIdx(i); }}
            style={{
              cursor: 'pointer',
              fontSize: 11.5,
              padding: '2px 10px',
              borderRadius: 12,
              border: `1px solid ${i === idx ? C.purple : '#e8e8e8'}`,
              background: i === idx ? C.purpleBg : '#fff',
              color: i === idx ? C.purple : C.gray,
            }}
          >
            {s.title}
          </div>
        ))}
      </div>
    </Card>
  );
};

export default InvokeFlowAnim;
