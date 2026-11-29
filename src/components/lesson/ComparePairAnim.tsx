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
  purple: '#722ed1',
  purpleBg: '#f9f0ff',
  gray: '#8c8c8c',
  grayBg: '#fafafa',
  red: '#ff4d4f',
  orange: '#fa8c16',
};

export interface AnchorPair {
  /** Java 侧的行（按行文本） */
  javaLines: string[];
  /** Smali 侧的行 */
  smaliLines: string[];
  title: string;
  why: string;
}

interface Props {
  javaCode: string;
  smaliCode: string;
  anchors: AnchorPair[];
  /** Java 行号起点的显示基准（默认从 1 开始） */
  javaStartLine?: number;
}

/** 把整段代码按锚点切分：高亮的行 + 未高亮的行都保留，保持原顺序 */
function renderLines(code: string, highlightIdx: number[]): Array<{ text: string; hot: boolean; n: number }> {
  const lines = code.replace(/\r/g, '').split('\n');
  return lines.map((text, i) => ({ text, hot: highlightIdx.includes(i), n: i + 1 }));
}

/** Java ↔ Smali 逐组对应的动画 */
const ComparePairAnim: React.FC<Props> = ({ javaCode, smaliCode, anchors, javaStartLine = 1 }) => {
  const [idx, setIdx] = useState(anchors.length - 1);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setIdx(anchors.length - 1);
    setPlaying(false);
  }, [anchors.length, javaCode, smaliCode]);

  useEffect(() => {
    if (timer.current) clearInterval(timer.current);
    if (playing) {
      timer.current = setInterval(() => {
        setIdx((i) => {
          if (i >= anchors.length - 1) {
            setPlaying(false);
            return i;
          }
          return i + 1;
        });
      }, 1700);
    }
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [playing, anchors.length]);

  const javaLines = javaCode.replace(/\r/g, '').split('\n');
  const smaliLines = smaliCode.replace(/\r/g, '').split('\n');
  const cur = anchors[Math.min(idx, anchors.length - 1)];

  // 当前锚点涉及的行：按片段文本在整段代码里定位
  const javaIdx: number[] = [];
  cur.javaLines.forEach((frag) => {
    // 支持多行片段：把它按行拆开，逐行匹配
    frag.split('\n').forEach((single) => {
      const t = single.trim();
      if (!t) return;
      javaLines.forEach((l, i) => {
        if (l.includes(t) && !javaIdx.includes(i)) javaIdx.push(i);
      });
    });
  });
  const smaliIdx: number[] = [];
  cur.smaliLines.forEach((frag) => {
    frag.split('\n').forEach((single) => {
      const t = single.trim();
      if (!t) return;
      smaliLines.forEach((l, i) => {
        if (l.includes(t) && !smaliIdx.includes(i)) smaliIdx.push(i);
      });
    });
  });

  // 联动高亮：两侧的行比例映射，形成"这一段 ↔ 那一段"的视觉配对
  const rowH = 17;
  const height = Math.max(javaLines.length, smaliLines.length) * rowH + 28;
  const svgH = Math.min(430, Math.max(200, height));

  return (
    <Card
      size="small"
      style={{ marginBottom: 16 }}
      title={<Space><span>🎬</span><Text strong>{`逐组对照：${cur.title}`}</Text></Space>}
      extra={
        <Space size={4}>
          <Button size="small" icon={<StepBackwardOutlined />} disabled={idx === 0} onClick={() => { setPlaying(false); setIdx((i) => Math.max(0, i - 1)); }} />
          <Button
            size="small"
            type="primary"
            icon={playing ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
            onClick={() => {
              if (idx >= anchors.length - 1) setIdx(0);
              setPlaying(!playing);
            }}
          >
            {playing ? '暂停' : '播放'}
          </Button>
          <Button size="small" icon={<StepForwardOutlined />} disabled={idx >= anchors.length - 1} onClick={() => { setPlaying(false); setIdx((i) => Math.min(anchors.length - 1, i + 1)); }} />
          <Button size="small" icon={<ReloadOutlined />} onClick={() => { setPlaying(false); setIdx(0); }} />
        </Space>
      }
    >
      {/* 两列代码并排，中间用连线把当前组连起来 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 8 }}>
        {/* Java */}
        <div style={{ background: '#fbfcfe', border: '1px solid #eef0f4', borderRadius: 8, padding: '8px 10px', overflow: 'auto', maxHeight: svgH, minWidth: 0 }}>
          <div style={{ fontSize: 10.5, color: C.blue, fontWeight: 700, marginBottom: 4 }}>Java</div>
          {renderLines(javaCode, javaIdx).map((l) => (
            <div
              key={`j${l.n}`}
              style={{
                fontFamily: mono,
                fontSize: 11,
                lineHeight: `${rowH}px`,
                background: l.hot ? C.blueBg : 'transparent',
                borderLeft: l.hot ? `3px solid ${C.blue}` : '3px solid transparent',
                paddingLeft: 6,
                whiteSpace: 'pre',
                overflowX: 'visible',
                color: l.hot ? C.blue : '#595959',
                fontWeight: l.hot ? 600 : 400,
              }}
            >
              {l.text || ' '}
            </div>
          ))}
        </div>

        {/* Smali */}
        <div style={{ background: '#fbfcfe', border: '1px solid #eef0f4', borderRadius: 8, padding: '8px 10px', overflow: 'auto', maxHeight: svgH, minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 }}>
            <span style={{ fontSize: 10.5, color: C.purple, fontWeight: 700 }}>Smali</span>
            <span style={{ fontSize: 9, color: '#bfbfbf' }}>长行可横向滚动 →</span>
          </div>
          {renderLines(smaliCode, smaliIdx).map((l) => (
            <div
              key={`s${l.n}`}
              style={{
                fontFamily: mono,
                fontSize: 11,
                lineHeight: `${rowH}px`,
                background: l.hot ? C.purpleBg : 'transparent',
                borderLeft: l.hot ? `3px solid ${C.purple}` : '3px solid transparent',
                paddingLeft: 6,
                whiteSpace: 'pre',
                color: l.hot ? C.purple : '#595959',
                fontWeight: l.hot ? 600 : 400,
              }}
            >
              {l.text || ' '}
            </div>
          ))}
        </div>
      </div>

      {/* 当前组说明 */}
      <div style={{ marginTop: 10, background: C.greenBg, border: '1px solid #b7eb8f', borderRadius: 8, padding: '8px 10px' }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: '#389e0d', marginBottom: 2 }}>
          {`第 ${idx + 1}/${anchors.length} 组 · ${cur.title}`}
        </div>
        <div style={{ fontSize: 12, color: '#595959' }}>{cur.why}</div>
        {javaIdx.length === 0 && (
          <div style={{ fontSize: 11, color: C.red, marginTop: 4 }}>
            ⚠ 这一组的 Java 片段在当前示例里没匹配到（锚点可能已随示例改动）
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
        {anchors.map((a, i) => (
          <div
            key={i}
            onClick={() => { setPlaying(false); setIdx(i); }}
            style={{
              cursor: 'pointer',
              fontSize: 11,
              padding: '2px 9px',
              borderRadius: 11,
              border: `1px solid ${i === idx ? C.purple : '#e8e8e8'}`,
              background: i === idx ? C.purpleBg : '#fff',
              color: i === idx ? C.purple : C.gray,
            }}
          >
            {i + 1}. {a.title}
          </div>
        ))}
      </div>
      {javaStartLine !== 1 && <Text type="secondary" style={{ fontSize: 11 }}> </Text>}
    </Card>
  );
};

export default ComparePairAnim;
