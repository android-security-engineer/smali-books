import React, { useEffect, useRef, useState } from 'react';
import { Typography, Card, Space, Button, Segmented } from 'antd';
import { PlayCircleOutlined, PauseCircleOutlined, ReloadOutlined } from '@ant-design/icons';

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
};

interface Frame {
  /** 当前高亮的层（0=Java, 1=class, 2=dex, 3=Smali） */
  layer: number;
  /** 说明 */
  note: string;
  /** 各层此刻的代码行 */
  lines: string[][];
  /** 正在逐层"丢失"的信息：变量名 / 类型 / 表达式 */
  lost: number;
}

const frames: Frame[] = [
  {
    layer: 0,
    note: '起点：一段人能直接看懂的 Java 代码',
    lines: [['public int add(int a, int b) {', '  return a + b;', '}']],
    lost: 0,
  },
  {
    layer: 1,
    note: '编译成 class：方法名还在，但变量名 a/b 已经没了',
    lines: [['public int add(int, int);', '  Code:', '    iload_1   // 第 1 个参数的槽位', '    iload_2   // 第 2 个参数的槽位', '    iadd      // 相加', '    ireturn']],
    lost: 1,
  },
  {
    layer: 2,
    note: '打包成 dex：全部变成二进制字节，人已经完全读不了',
    lines: [['52 1A 03 0B 0C', '7E 00 08 0F', '…（二进制）…']],
    lost: 2,
  },
  {
    layer: 3,
    note: 'Smali 是 dex 的「可读版本」：变量变成 v/p 编号，类型变成符号',
    lines: [['.method public static add(II)I', '    .locals 0', '    add-int v0, p0, p1   // I = int', '    return v0', '.end method']],
    lost: 3,
  },
];

/** 「一图抵千言」的动画演示：同一次编译，四层连续变化 */
export const PipelineAnimFigure: React.FC = () => {
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (timer.current) clearInterval(timer.current);
    if (playing) {
      timer.current = setInterval(() => {
        setFrame((f) => {
          if (f >= frames.length - 1) {
            setPlaying(false);
            return f;
          }
          return f + 1;
        });
      }, 1600);
    }
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [playing]);

  const cur = frames[frame];
  const colors = [C.blue, C.green, C.orange, C.purple];
  const titles = ['Java 源码', 'class 字节码', 'dex 二进制', 'Smali 文本'];
  const lossLabels = ['变量名 a / b', '类型 int', '表达式 a + b'];

  return (
    <Card
      size="small"
      style={{ marginBottom: 16 }}
      title={
        <Space>
          <span>🎬</span>
          <Text strong>一次编译，四层变化（动画演示）</Text>
        </Space>
      }
      extra={
        <Space size={4}>
          <Button
            size="small"
            type="primary"
            icon={playing ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
            onClick={() => {
              if (frame >= frames.length - 1) setFrame(0);
              setPlaying(!playing);
            }}
          >
            {playing ? '暂停' : '播放'}
          </Button>
          <Button
            size="small"
            icon={<ReloadOutlined />}
            onClick={() => {
              setPlaying(false);
              setFrame(0);
            }}
          />
        </Space>
      }
    >
      <svg viewBox="0 0 760 215" style={{ width: '100%', height: 'auto', display: 'block' }}>
        <defs>
          <marker id="pa-ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#bfbfbf" />
          </marker>
        </defs>

        {/* 四个层始终可见，当前高亮 */}
        {titles.map((t, i) => {
          const active = i === cur.layer;
          const passed = i < cur.layer;
          const x = 8 + i * 188;
          return (
            <g key={t} opacity={active ? 1 : passed ? 0.45 : 0.25}>
              <rect
                x={x}
                y={26}
                width={170}
                height={162}
                rx={10}
                fill={active ? `${colors[i]}14` : '#fafafa'}
                stroke={colors[i]}
                strokeWidth={active ? 2.5 : 1}
                strokeDasharray={active ? undefined : '4,3'}
              />
              <text x={x + 85} y={46} textAnchor="middle" fontSize={12} fontWeight={700} fill={colors[i]}>
                {i + 1}. {t}
              </text>

              {/* 层内代码：当前层显示真实内容，其他层显示占位 */}
              {active
                ? cur.lines[0].map((ln, j) => (
                    <text key={j} x={x + 10} y={70 + j * 16} fontSize={10.5} fontFamily={mono} fill="#333">
                      {ln.length > 24 ? ln.slice(0, 24) : ln}
                    </text>
                  ))
                : cur.layer > i
                  ? frames[i].lines[0].slice(0, 3).map((ln, j) => (
                      <text key={j} x={x + 10} y={70 + j * 16} fontSize={9.5} fontFamily={mono} fill="#bfbfbf">
                        {ln.slice(0, 24)}
                      </text>
                    ))
                  : (
                    <text x={x + 85} y={110} textAnchor="middle" fontSize={10} fill="#bfbfbf">…</text>
                  )}

              {i < 3 && (
                <line x1={x + 172} y1={104} x2={x + 186} y2={104} stroke="#bfbfbf" strokeWidth={1.5} markerEnd="url(#pa-ar)" />
              )}
            </g>
          );
        })}

        {/* 底部：被"丢掉"的信息 */}
        <text x={8} y={207} fontSize={10.5} fill={C.gray}>
          已丢失：
        </text>
        {lossLabels.map((l, i) => (
          <g key={l} opacity={cur.lost > i ? 1 : 0.25}>
            <text x={70 + i * 110} y={207} fontSize={10.5} fill={cur.lost > i ? C.red : '#bfbfbf'} fontWeight={cur.lost > i ? 700 : 400}>
              {cur.lost > i ? '✗ ' : '○ '}
              {l}
            </text>
          </g>
        ))}
      </svg>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8, flexWrap: 'wrap' }}>
        <Segmented
          size="small"
          value={frame}
          onChange={(v) => {
            setPlaying(false);
            setFrame(Number(v));
          }}
          options={titles.map((t, i) => ({ value: i, label: `${i + 1} ${t.split(' ')[0]}` }))}
        />
        <Text type="secondary" style={{ fontSize: 12.5 }}>
          {cur.note}
        </Text>
      </div>
    </Card>
  );
};

export default PipelineAnimFigure;
