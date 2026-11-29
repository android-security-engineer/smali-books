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
  gray: '#8c8c8c',
  red: '#ff4d4f',
};

interface Piece {
  text: string;
  kind: 'action' | 'type' | 'operand';
  /** 这一步的解释 */
  say: string;
}

export interface DecodeDemo {
  name: string;
  instruction: string;
  pieces: Piece[];
  /** 最终译成的句子 */
  translation: string;
}

const DEMOS: Record<string, DecodeDemo> = {
  add: {
    name: 'add-int/lit8',
    instruction: 'add-int/lit8 v0, v0, 0x1',
    pieces: [
      { text: 'add', kind: 'action', say: 'add = 加法。动作说了要做什么运算。' },
      { text: '-int/lit8', kind: 'type', say: '-int 表示整数运算；/lit8 表示第二个参数是个 8 位小常数。' },
      { text: ' v0, v0, 0x1', kind: 'operand', say: '第一个操作数是结果放哪，后面两个是参与运算的数（v0 和常数 1）。' },
    ],
    translation: 'v0 = v0 + 1（就是 i++）',
  },
  invoke: {
    name: 'invoke-virtual',
    instruction: 'invoke-virtual {v0}, Ljava/lang/String;->length()I',
    pieces: [
      { text: 'invoke', kind: 'action', say: 'invoke = 调用方法。' },
      { text: '-virtual', kind: 'type', say: '-virtual 表示按对象的真实类型去查找方法（多态）。' },
      { text: ' {v0}, Ljava/lang/String;->length()I', kind: 'operand', say: '{v0} 是接收者对象，Ljava/lang/String;->length 是方法，结尾 I 表示返回 int。' },
    ],
    translation: 'v0.length()，返回值要靠 move-result 取回',
  },
  iget: {
    name: 'iget-object',
    instruction: 'iget-object v0, p0, LPerson;->name:Ljava/lang/String;',
    pieces: [
      { text: 'iget', kind: 'action', say: 'i = instance（要对象），get = 从字段读出。' },
      { text: '-object', kind: 'type', say: '-object 表示读的是对象引用，不是基本类型。' },
      { text: ' v0, p0, LPerson;->name:Ljava/lang/String;', kind: 'operand', say: 'v0 接收结果，p0 是对象，最后是「类;->字段:类型」。' },
    ],
    translation: 'v0 = p0.name',
  },
  ifle: {
    name: 'if-le',
    instruction: 'if-le p0, p1, :cond_0',
    pieces: [
      { text: 'if', kind: 'action', say: 'if = 条件跳转。' },
      { text: '-le', kind: 'type', say: '-le 表示 less-or-equal（≤）。' },
      { text: ' p0, p1, :cond_0', kind: 'operand', say: '比较 p0 和 p1，条件成立就跳到 :cond_0。' },
    ],
    translation: 'if (p0 <= p1) goto :cond_0 —— 注意条件常是「反向」的',
  },
};

/** 三步读法：逐段拆解 + 翻译 */
const DecodeAnimCard: React.FC = () => {
  const [demoKey, setDemoKey] = useState<keyof typeof DEMOS>('add');
  const demo = DEMOS[demoKey];
  const [step, setStep] = useState(demo.pieces.length);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setStep(DEMOS[demoKey].pieces.length);
    setPlaying(false);
  }, [demoKey]);

  useEffect(() => {
    if (timer.current) clearInterval(timer.current);
    if (playing) {
      timer.current = setInterval(() => {
        setStep((i) => {
          if (i >= demo.pieces.length) {
            setPlaying(false);
            return i;
          }
          return i + 1;
        });
      }, 1400);
    }
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [playing, demo.pieces.length]);

  const kindColor = (k: Piece['kind']) => (k === 'action' ? C.blue : k === 'type' ? C.green : C.orange);
  const kindName = (k: Piece['kind']) => (k === 'action' ? '动作' : k === 'type' ? '类型 / 变体' : '操作数');

  // 计算每段的 x 偏移（等宽 9.6px / 15px 字号）
  const charW = 9.6;
  const startX = 40;
  let cursor = 0;
  const layout = demo.pieces.map((p) => {
    const x = startX + cursor * charW;
    cursor += p.text.length;
    return { ...p, x, w: p.text.length * charW, labelX: 0 };
  });
  // 标签需要约 80px 宽，按顺序把相邻标签推开，避免短段标签互相覆盖
  const LABEL_MIN = 84;
  let lastRight = -Infinity;
  layout.forEach((p, i) => {
    let center = p.x + p.w / 2;
    if (center - LABEL_MIN / 2 < lastRight) center = lastRight + LABEL_MIN / 2;
    // 不推出图右边界
    center = Math.min(center, 760 - LABEL_MIN / 2 - 8);
    layout[i].labelX = center;
    lastRight = center + LABEL_MIN / 2;
  });

  return (
    <Card
      size="small"
      style={{ marginBottom: 16 }}
      title={<Space><span>🎬</span><Text strong>三步读法：一条陌生指令怎么读懂（动画）</Text></Space>}
      extra={
        <Space size={4}>
          <Button size="small" icon={<StepBackwardOutlined />} disabled={step === 0} onClick={() => { setPlaying(false); setStep((i) => Math.max(0, i - 1)); }} />
          <Button
            size="small"
            type="primary"
            icon={playing ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
            onClick={() => {
              if (step >= demo.pieces.length) setStep(0);
              setPlaying(!playing);
            }}
          >
            {playing ? '暂停' : '播放'}
          </Button>
          <Button size="small" icon={<StepForwardOutlined />} disabled={step >= demo.pieces.length} onClick={() => { setPlaying(false); setStep((i) => Math.min(demo.pieces.length, i + 1)); }} />
          <Button size="small" icon={<ReloadOutlined />} onClick={() => { setPlaying(false); setStep(0); }} />
        </Space>
      }
    >
      <svg viewBox="0 0 760 210" style={{ width: '100%', height: 'auto', display: 'block' }}>
        {/* 指令本体 */}
        <text x={startX} y={24} fontSize={10.5} fill={C.gray}>正在读：{demo.instruction}</text>
        {layout.map((p, i) => {
          const active = i < step;
          const isNow = i === step - 1;
          const c = kindColor(p.kind);
          return (
            <g key={i} opacity={active ? 1 : 0.3}>
              <rect
                x={p.x - 2}
                y={38}
                width={p.w + 4}
                height={36}
                rx={5}
                fill={c}
                opacity={isNow ? 0.22 : 0.1}
                stroke={isNow ? c : 'none'}
                strokeWidth={isNow ? 1.6 : 0}
              />
              <text
                x={p.x + p.w / 2}
                y={62}
                textAnchor="middle"
                fontFamily={mono}
                fontSize={15}
                fontWeight={700}
                fill={c}
              >
                {p.text}
              </text>
              {/* 向下标引 */}
              <line x1={p.x + p.w / 2} y1={74} x2={p.labelX} y2={88} stroke={c} strokeWidth={1.4} strokeDasharray="3,2" opacity={active ? 1 : 0.3} />
              <text x={p.labelX} y={102} textAnchor="middle" fontSize={10.5} fontWeight={600} fill={c} opacity={active ? 1 : 0.3}>
                {`第 ${i + 1} 步 · ${kindName(p.kind)}`}
              </text>
            </g>
          );
        })}

        {/* 当前步骤解释 */}
        {step > 0 && (
          <g>
            <rect x={startX - 8} y={114} width={728} height={34} rx={6} fill={kindColor(layout[step - 1].kind) === C.blue ? C.blueBg : C.orangeBg} stroke={kindColor(layout[step - 1].kind)} strokeWidth={1} opacity={0.85} />
            <text x={startX} y={136} fontSize={11.5} fill="#262626">
              {layout[step - 1].say}
            </text>
          </g>
        )}

        {/* 翻译结果：全部步骤完成后出现 */}
        {step >= demo.pieces.length && (
          <g>
            <rect x={startX - 8} y={158} width={728} height={32} rx={6} fill={C.greenBg} stroke="#b7eb8f" strokeWidth={1.5} />
            <text x={startX} y={179} fontSize={13} fill="#389e0d" fontWeight={700}>
              念成：{demo.translation}
            </text>
          </g>
        )}

        {step === 0 && (
          <text x={startX} y={140} fontSize={11.5} fill={C.gray}>
            点「播放」或「下一步」，一次拆一段：动作 → 类型 → 操作数。
          </text>
        )}
      </svg>

      <Space style={{ marginTop: 8 }} wrap>
        <Segmented
          size="small"
          value={demoKey}
          onChange={(v) => setDemoKey(v as keyof typeof DEMOS)}
          options={Object.entries(DEMOS).map(([k, d]) => ({ value: k, label: d.name }))}
        />
        <Text type="secondary" style={{ fontSize: 11.5 }}>
          同一套三步，换任何指令都能用
        </Text>
      </Space>
    </Card>
  );
};

export default DecodeAnimCard;
