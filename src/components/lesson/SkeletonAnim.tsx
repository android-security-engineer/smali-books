import React, { useEffect, useRef, useState } from 'react';
import { Card, Space, Button, Typography } from 'antd';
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
  grayBg: '#fafafa',
};

interface SkeletonLayer {
  /** 这一层包含的行（按行号，0 基） */
  span: [number, number];
  title: string;
  say: string;
  color: string;
  /** 嵌套深度：0 = 最外层，越大越靠右 */
  depth: number;
}

const CODE = [
  '.class public Lcom/example/Main;   ← 类声明',
  '.super Ljava/lang/Object;          ← 父类',
  '',
  '.field private static count:I      ← 字段',
  '',
  '.method public static main([Ljava/lang/String;)V  ← 方法',
  '    .locals 2                      ← 局部寄存器',
  '    sget-object v0, Ljava/lang/System;->out:...PrintStream;',
  '    const-string v1, "hello"',
  '    invoke-virtual {v0, v1}, ...PrintStream;->println(...)V',
  '    return-void                    ← 方法结束',
  '.end method',
];

const LAYERS: SkeletonLayer[] = [
  { span: [0, 1], title: '类声明', say: '.class 说明这是哪个类、什么访问级别；.super 指定父类。', color: C.orange, depth: 0 },
  { span: [3, 3], title: '字段声明', say: '.field 声明成员变量，private static 是访问标志，结尾 :I 是类型。', color: C.purple, depth: 0 },
  { span: [5, 12], title: '方法整体', say: '.method … .end method 之间是一个完整方法，方法之间不嵌套。', color: C.blue, depth: 0 },
  { span: [6, 6], title: '寄存器声明', say: '.locals 2 是最关键的一行：它决定了后面 p 编号从哪开始。', color: C.green, depth: 1 },
  { span: [7, 11], title: '指令体', say: '全都是「对寄存器做操作」，方法骨架到此完整。', color: C.gray, depth: 1 },
];

/** 文件骨架逐层展开动画 */
const SkeletonAnimCard: React.FC = () => {
  const [step, setStep] = useState(LAYERS.length);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (timer.current) clearInterval(timer.current);
    if (playing) {
      timer.current = setInterval(() => {
        setStep((i) => {
          if (i >= LAYERS.length) {
            setPlaying(false);
            return i;
          }
          return i + 1;
        });
      }, 1600);
    }
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [playing]);

  const rowH = 19;
  const top = 22;
  const svgH = CODE.length * rowH + top + 76;
  const activeLayer = step > 0 ? LAYERS[step - 1] : null;
  const covered = new Set<number>();
  for (let i = 0; i < step; i++) {
    for (let r = LAYERS[i].span[0]; r <= LAYERS[i].span[1]; r++) covered.add(r);
  }

  return (
    <Card
      size="small"
      style={{ marginBottom: 16 }}
      title={<Space><span>🎬</span><Text strong>一个 Smali 文件的骨架，逐层展开（动画）</Text></Space>}
      extra={
        <Space size={4}>
          <Button size="small" icon={<StepBackwardOutlined />} disabled={step === 0} onClick={() => { setPlaying(false); setStep((i) => Math.max(0, i - 1)); }} />
          <Button
            size="small"
            type="primary"
            icon={playing ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
            onClick={() => {
              if (step >= LAYERS.length) setStep(0);
              setPlaying(!playing);
            }}
          >
            {playing ? '暂停' : '播放'}
          </Button>
          <Button size="small" icon={<StepForwardOutlined />} disabled={step >= LAYERS.length} onClick={() => { setPlaying(false); setStep((i) => Math.min(LAYERS.length, i + 1)); }} />
          <Button size="small" icon={<ReloadOutlined />} onClick={() => { setPlaying(false); setStep(0); }} />
        </Space>
      }
    >
      <svg viewBox={`0 0 760 ${svgH}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
        {/* 代码行 + 已覆盖区域的左侧色条 */}
        {CODE.map((line, i) => {
          const inCovered = covered.has(i);
          const inActive = activeLayer && i >= activeLayer.span[0] && i <= activeLayer.span[1];
          return (
            <g key={i}>
              {inActive && (
                <rect x={0} y={top + i * rowH - 3} width={440} height={rowH} rx={3} fill={activeLayer!.color} opacity={0.16} />
              )}
              {inCovered && !inActive && (
                <rect x={0} y={top + i * rowH - 3} width={4} height={rowH} fill={activeLayer?.color ?? C.gray} opacity={0.5} />
              )}
              <text x={10} y={top + i * rowH + 8} fontFamily={mono} fontSize={10.5} fill={inCovered ? '#262626' : '#bfbfbf'}>
                {line || ' '}
              </text>
            </g>
          );
        })}

        {/* 右侧：当前层的可视化标注 */}
        {LAYERS.map((l, i) => {
          const done = i < step;
          const isNow = i === step - 1;
          if (!done) return null;
          const y1 = top + l.span[0] * rowH - 3;
          const y2 = top + l.span[1] * rowH + rowH - 3;
          const h = Math.max(14, y2 - y1);
          const bx = 452 + l.depth * 46;
          return (
            <g key={l.title} opacity={isNow ? 1 : 0.45}>
              {/* 右侧括号，按嵌套深度缩进 */}
              <path
                d={`M ${bx + 10} ${y1 + 4} L ${bx + 4} ${y1 + 4} Q ${bx} ${y1 + 4} ${bx} ${y1 + 10} L ${bx} ${y1 + h - 10} Q ${bx} ${y1 + h - 4} ${bx + 4} ${y1 + h - 4} L ${bx + 10} ${y1 + h - 4}`}
                fill="none"
                stroke={l.color}
                strokeWidth={isNow ? 2.2 : 1.4}
              />
              <text x={bx + 20} y={y1 + h / 2 + 4} fontSize={11} fontWeight={isNow ? 700 : 400} fill={l.color}>
                {l.title}
              </text>
            </g>
          );
        })}

        {/* 底部说明 */}
        {activeLayer ? (
          <g>
            <rect x={0} y={svgH - 62} width={760} height={56} rx={6} fill={C.grayBg} stroke="#eef0f4" />
            <text x={10} y={svgH - 42} fontSize={11.5} fill={activeLayer.color} fontWeight={700}>
              {`第 ${step}/${LAYERS.length} 层 · ${activeLayer.title}`}
            </text>
            <text x={10} y={svgH - 24} fontSize={11} fill="#595959">
              {activeLayer.say}
            </text>
          </g>
        ) : (
          <text x={10} y={svgH - 24} fontSize={11} fill={C.gray}>
            点「播放」，一层一层看清这个文件由哪几部分组成。
          </text>
        )}
      </svg>
    </Card>
  );
};

export default SkeletonAnimCard;
