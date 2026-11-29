import React from 'react';
import { Card, Typography, Tag, Space, Alert } from 'antd';

const { Text, Paragraph } = Typography;

/**
 * 「术语 → 人话」卡片：左边是 Smali 的黑话，右边是普通人能懂的翻译。
 * 这是解决"看不懂"最直接的手段。
 */
export interface PlainTerm {
  term: string;
  /** 一句话人话 */
  plain: string;
  /** 更具体的例子（可选） */
  example?: string;
}

export const TermCard: React.FC<{ term: PlainTerm; color?: string }> = ({ term, color = '#1890ff' }) => (
  <div
    style={{
      border: '1px solid #f0f0f0',
      borderLeft: `4px solid ${color}`,
      borderRadius: 8,
      padding: '10px 14px',
      background: '#fff',
      height: '100%',
    }}
  >
    <div style={{ fontFamily: 'Menlo, Consolas, monospace', fontWeight: 700, color, fontSize: 14 }}>
      {term.term}
    </div>
    <div style={{ marginTop: 4, fontSize: 13, color: '#262626' }}>{term.plain}</div>
    {term.example && (
      <div
        style={{
          marginTop: 6,
          fontSize: 12,
          color: '#8c8c8c',
          fontFamily: 'Menlo, Consolas, monospace',
          background: '#fafafa',
          padding: '4px 8px',
          borderRadius: 4,
        }}
      >
        {term.example}
      </div>
    )}
  </div>
);

/**
 * 「左 Java / 右 Smali」的对译块：用于讲一个具体概念在两边长什么样
 */
export const TranslateBlock: React.FC<{
  title: string;
  java: string;
  smali: string;
  note?: string;
}> = ({ title, java, smali, note }) => (
  <Card size="small" title={<Text strong>{title}</Text>} style={{ marginBottom: 12 }}>
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
      <div style={{ background: '#f0f9ff', borderRadius: 6, padding: 10 }}>
        <Tag color="blue" style={{ marginBottom: 6 }}>Java</Tag>
        <pre style={{ margin: 0, fontFamily: 'Menlo, Consolas, monospace', fontSize: 12, whiteSpace: 'pre-wrap' }}>
          {java}
        </pre>
      </div>
      <div style={{ background: '#f6ffed', borderRadius: 6, padding: 10 }}>
        <Tag color="green" style={{ marginBottom: 6 }}>Smali</Tag>
        <pre style={{ margin: 0, fontFamily: 'Menlo, Consolas, monospace', fontSize: 12, whiteSpace: 'pre-wrap' }}>
          {smali}
        </pre>
      </div>
    </div>
    {note && (
      <div style={{ marginTop: 8, fontSize: 12, color: '#8c8c8c' }}>
        <Text type="secondary">{note}</Text>
      </div>
    )}
  </Card>
);

/** 一个「太技术了，先用一句话说明」的浅色提示条 */
export const PlainTalk: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Alert
    type="success"
    showIcon
    icon={<span>💬</span>}
    title="说人话"
    description={children}
    style={{ marginBottom: 16 }}
  />
);

/** 分步骤讲解：1、2、3 每步一句话 */
export const StepExplain: React.FC<{ steps: Array<{ title: string; body: string }>; color?: string }> = ({
  steps,
  color = '#1890ff',
}) => (
  <div style={{ marginBottom: 16 }}>
    {steps.map((s, i) => (
      <div key={i} style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
        <div
          style={{
            flexShrink: 0,
            width: 26,
            height: 26,
            borderRadius: '50%',
            background: color,
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 700,
            fontSize: 13,
          }}
        >
          {i + 1}
        </div>
        <div>
          <div style={{ fontWeight: 600, fontSize: 14 }}>{s.title}</div>
          <div style={{ fontSize: 13, color: '#595959' }}>{s.body}</div>
        </div>
      </div>
    ))}
  </div>
);

/** 自测选择题：点选项立刻给对错反馈，这是最有效的"检验是否看懂"方式 */
export interface QuizItem {
  question: string;
  options: string[];
  answer: number;
  explanation: string;
  /** 答完后展示的小图：用图替代一大段解释，是"一图抵千言"落到自测环节 */
  figure?: React.ReactNode;
}

export const SelfQuiz: React.FC<{ items: QuizItem[] }> = ({ items }) => {
  const [state, setState] = React.useState<Record<number, number>>({});
  return (
    <div>
      {items.map((q, i) => {
        const picked = state[i];
        return (
          <div key={i} style={{ marginBottom: 18 }}>
            <div style={{ fontWeight: 600, marginBottom: 8 }}>
              {i + 1}. {q.question}
            </div>
            <Space direction="vertical" size={6} style={{ width: '100%' }}>
              {q.options.map((opt, oi) => {
                const isPicked = picked === oi;
                const isRight = oi === q.answer;
                let bg = '#fafafa';
                let border = '#f0f0f0';
                if (picked !== undefined) {
                  if (isRight) {
                    bg = '#f6ffed';
                    border = '#52c41a';
                  } else if (isPicked) {
                    bg = '#fff1f0';
                    border = '#ff4d4f';
                  }
                }
                return (
                  <div
                    key={oi}
                    onClick={() => setState({ ...state, [i]: oi })}
                    style={{
                      border: `1px solid ${border}`,
                      background: bg,
                      borderRadius: 6,
                      padding: '8px 12px',
                      cursor: 'pointer',
                      fontSize: 13,
                    }}
                  >
                    <span style={{ fontWeight: 600, marginRight: 8 }}>{String.fromCharCode(65 + oi)}.</span>
                    {opt}
                    {picked !== undefined && isRight && <Text type="success" style={{ marginLeft: 8 }}>✓ 正确答案</Text>}
                    {picked !== undefined && isPicked && !isRight && <Text type="danger" style={{ marginLeft: 8 }}>✗ 你选的</Text>}
                  </div>
                );
              })}
            </Space>
            {picked !== undefined && (
              <div style={{ marginTop: 8, background: '#fbfcfe', border: '1px solid #eef0f4', borderRadius: 8, padding: 10 }}>
                {q.figure ? (
                  <>
                    {q.figure}
                    <div style={{ fontSize: 12, color: '#8c8c8c', marginTop: 4 }}>{q.explanation}</div>
                  </>
                ) : (
                  <Paragraph style={{ margin: 0, fontSize: 13, color: '#595959' }}>
                    <Text strong>为什么：</Text>
                    {q.explanation}
                  </Paragraph>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
