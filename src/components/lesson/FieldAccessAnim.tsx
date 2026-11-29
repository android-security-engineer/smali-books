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
  cyan: '#13c2c2',
  cyanBg: '#e6fffb',
};

type Op = 'iget' | 'iput' | 'sget' | 'sput';

interface OpDef {
  op: Op;
  /** 是否为静态（不需要对象） */
  isStatic: boolean;
  /** 读还是写 */
  isRead: boolean;
  smali: string;
  desc: string;
  color: string;
  bg: string;
}

const OPS: Record<Op, OpDef> = {
  iget: {
    op: 'iget',
    isStatic: false,
    isRead: true,
    smali: 'iget-object v0, p0, LPerson;->name:Ljava/lang/String;',
    desc: '从 p0 这个对象里，把 name 字段读到 v0',
    color: C.blue,
    bg: C.blueBg,
  },
  iput: {
    op: 'iput',
    isStatic: false,
    isRead: false,
    smali: 'iput-object p1, p0, LPerson;->name:Ljava/lang/String;',
    desc: '把 p1 的值写进 p0 这个对象的 name 字段',
    color: C.orange,
    bg: C.orangeBg,
  },
  sget: {
    op: 'sget',
    isStatic: true,
    isRead: true,
    smali: 'sget v0, LPerson;->count:I',
    desc: '把静态字段 count 读到 v0（没有对象参与）',
    color: C.green,
    bg: C.greenBg,
  },
  sput: {
    op: 'sput',
    isStatic: true,
    isRead: false,
    smali: 'sput v0, LPerson;->count:I',
    desc: '把 v0 写进静态字段 count（没有对象参与）',
    color: C.purple,
    bg: C.purpleBg,
  },
};

/** 字段读写的四步动画：定位对象 → 找字段 → 搬运数据 → 完成 */
function buildStages(d: OpDef): Array<{ title: string; note: string; phase: number }> {
  const stages = [
    { title: '① 准备', note: d.isStatic ? '静态字段属于类，不需要对象' : '实例字段必须先有对象（p0）', phase: 0 },
    { title: '② 定位字段', note: 'LPerson;->name:Ljava/lang/String; 指明类、字段名、类型', phase: 1 },
    { title: d.isRead ? '③ 读出' : '③ 写入', note: d.isRead ? '把字段的值复制到目标寄存器' : '把源寄存器的值复制进字段', phase: 2 },
    { title: '④ 完成', note: d.isRead ? '目标寄存器拿到值，字段本身不变' : '字段被更新，源寄存器不变', phase: 3 },
  ];
  return stages;
}

export const FieldAccessAnimCard: React.FC = () => {
  const [op, setOp] = useState<Op>('iget');
  const [idx, setIdx] = useState(3);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const d = OPS[op];
  const stages = buildStages(d);

  useEffect(() => {
    setIdx(3);
    setPlaying(false);
  }, [op]);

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
      }, 1000);
    }
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [playing, stages.length]);

  const st = stages[idx];
  const objColor = d.isStatic ? C.gray : C.blue;
  const fieldColor = d.color;

  return (
    <Card
      size="small"
      style={{ marginBottom: 16 }}
      title={<Space><span>🎬</span><Text strong>字段读写：i / s × get / put 四种组合（动画）</Text></Space>}
      extra={
        <Space size={4}>
          <Button size="small" icon={<StepBackwardOutlined />} disabled={idx === 0} onClick={() => { setPlaying(false); setIdx((i) => Math.max(0, i - 1)); }} />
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
          <Button size="small" icon={<StepForwardOutlined />} disabled={idx >= stages.length - 1} onClick={() => { setPlaying(false); setIdx((i) => Math.min(stages.length - 1, i + 1)); }} />
          <Button size="small" icon={<ReloadOutlined />} onClick={() => { setPlaying(false); setIdx(0); }} />
        </Space>
      }
    >
      <svg viewBox="0 0 760 190" style={{ width: '100%', height: 'auto', display: 'block' }}>
        <defs>
          <marker id="fa-ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 0 L 10 5 L 0 10 z" fill={fieldColor} />
          </marker>
        </defs>

        {/* 顶部：当前指令 */}
        <rect x={0} y={0} width={760} height={30} rx={6} fill={d.bg} stroke={d.color} strokeWidth={1.5} />
        <text x={12} y={20} fontSize={12} fontFamily={mono} fontWeight={700} fill={d.color}>{d.smali}</text>

        {/* 对象框（静态时虚线灰） */}
        <g opacity={d.isStatic ? 0.35 : 1}>
          <rect x={16} y={56} width={130} height={62} rx={8} fill={d.isStatic ? C.grayBg : C.blueBg} stroke={objColor} strokeWidth={st.phase >= 0 ? 2 : 1} strokeDasharray={d.isStatic ? '4,3' : undefined} />
          <text x={81} y={80} textAnchor="middle" fontSize={11} fontWeight={700} fill={objColor}>p0</text>
          <text x={81} y={99} textAnchor="middle" fontSize={9.5} fill={C.gray}>{d.isStatic ? '（静态字段无对象）' : '@Person 对象'}</text>
        </g>

        {/* 类框 */}
        <rect x={170} y={56} width={150} height={62} rx={8} fill={C.purpleBg} stroke={C.purple} strokeWidth={st.phase >= 1 ? 2 : 1} />
        <text x={245} y={80} textAnchor="middle" fontSize={11} fontWeight={700} fill={C.purple}>LPerson;</text>
        <text x={245} y={99} textAnchor="middle" fontSize={9.5} fill={C.gray}>类</text>

        {/* 字段框 */}
        <rect x={170} y={126} width={300} height={34} rx={6} fill={st.phase >= 1 ? d.bg : C.grayBg} stroke={fieldColor} strokeWidth={st.phase >= 1 ? 2 : 1} />
        <text x={180} y={148} fontSize={11} fontFamily={mono} fill={fieldColor}>
          {d.smali.split('->')[1] ? '->' + d.smali.split('->')[1] : '->（字段）'}
        </text>
        {/* 指向对象的线 */}
        <line x1={150} y1={87} x2={168} y2={87} stroke={objColor} strokeWidth={1.5} opacity={d.isStatic ? 0.3 : 1} />
        <line x1={245} y1={118} x2={245} y2={124} stroke={C.purple} strokeWidth={1.5} />

        {/* 寄存器 */}
        <rect
          x={520}
          y={56}
          width={120}
          height={62}
          rx={8}
          fill={st.phase >= 2 ? C.redBg : C.grayBg}
          stroke={st.phase >= 2 ? C.red : C.gray}
          strokeWidth={st.phase >= 2 ? 2.5 : 1}
        />
        <text x={580} y={80} textAnchor="middle" fontSize={12} fontWeight={700} fill={st.phase >= 2 ? C.red : C.gray}>
          {d.isRead ? 'v0' : 'v0'}
        </text>
        <text x={580} y={99} textAnchor="middle" fontSize={9.5} fill={C.gray}>
          {st.phase === 2 ? (d.isRead ? '"张三"' : '→ 已写入字段') : st.phase > 2 ? (d.isRead ? '"张三"' : '值已发出') : '（等待）'}
        </text>

        {/* 数据搬运箭头：阶段 2 出现，阶段 3 保留 */}
        {st.phase >= 2 && (
          <g opacity={st.phase > 2 ? 0.55 : 1}>
            {d.isRead ? (
              <>
                <path d="M 472 143 Q 560 143 580 120" fill="none" stroke={C.red} strokeWidth={2} markerEnd="url(#fa-ar)" />
                <text x={500} y={168} fontSize={10} fill={C.red}>字段 → 寄存器</text>
              </>
            ) : (
              <>
                <path d="M 518 110 Q 480 110 472 140" fill="none" stroke={C.red} strokeWidth={2} markerEnd="url(#fa-ar)" />
                <text x={456} y={168} fontSize={10} fill={C.red}>寄存器 → 字段</text>
              </>
            )}
          </g>
        )}

        {/* 底部说明 */}
        <text x={0} y={182} fontSize={11} fill={C.purple}>{st.title}：{st.note}</text>
      </svg>

      <Space style={{ marginTop: 10 }} wrap>
        <Segmented
          size="small"
          value={op}
          onChange={(v) => setOp(v as Op)}
          options={[
            { value: 'iget', label: 'iget 读实例' },
            { value: 'iput', label: 'iput 写实例' },
            { value: 'sget', label: 'sget 读静态' },
            { value: 'sput', label: 'sput 写静态' },
          ]}
        />
        <Text type="secondary" style={{ fontSize: 12 }}>{d.desc}</Text>
      </Space>
    </Card>
  );
};

export default FieldAccessAnimCard;
