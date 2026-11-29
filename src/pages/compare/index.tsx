import React, { useMemo, useState } from 'react';
import { Typography, Card, Row, Col, Select, Tag, Space, Button, Empty, Alert } from 'antd';
import { LeftOutlined, RightOutlined, BulbOutlined, LinkOutlined } from '@ant-design/icons';
import JavaPane from '../../components/smali/JavaPane';
import CodePane from '../../components/smali/CodePane';
import { compareEntries, type RichCompareEntry } from '../../data/java-examples';
import LessonShell from '../../components/lesson/LessonShell';
import { InvokeResultFigure, ReverseIfFigure } from '../../components/lesson/figures';
import ComparePairAnim from '../../components/lesson/ComparePairAnim';
import { SelfQuiz } from '../../components/lesson/explain';

const { Title, Paragraph, Text } = Typography;

/**
 * 锚点定位：把「片段文本」映射成行号区间。
 * 以 javaCode / smaliCode 的行数组为准，逐条搜索片段首次出现的位置。
 */
interface LocatedAnchor {
  id: number;
  javaRange: [number, number];
  smaliRange: [number, number];
  title: string;
  why: string;
  demo?: string;
}

function findRange(lines: string[], frags: string[]): [number, number] {
  let start = -1;
  let end = -1;
  for (const frag of frags) {
    const idx = lines.findIndex((l) => l.includes(frag));
    if (idx === -1) continue;
    if (start === -1) start = idx;
    end = Math.max(end, idx);
  }
  if (start === -1) return [0, -1];
  // 取片段里第一行到最后一行；如果片段本身是多行（例如 "} else {"），
  // 这里只保证至少覆盖到该行。
  return [start, Math.max(start, end)];
}

function locate(entry: RichCompareEntry): LocatedAnchor[] {
  const javaLines = entry.javaCode.split('\n');
  const smaliLines = entry.smaliCode.split('\n');
  return entry.anchors.map((a, i) => ({
    id: i,
    javaRange: findRange(javaLines, a.java),
    smaliRange: findRange(smaliLines, a.smali),
    title: a.title,
    why: a.why,
    demo: a.demo,
  }));
}

const ComparePage: React.FC = () => {
  const [selectedId, setSelectedId] = useState(compareEntries[0].id);
  const [active, setActive] = useState<number | null>(0);
  const entry = compareEntries.find((e) => e.id === selectedId)!;
  const anchors = useMemo(() => locate(entry), [entry]);

  const current = active !== null ? anchors[active] : null;

  const switchEntry = (id: string) => {
    setSelectedId(id);
    setActive(0);
  };

  return (
      <LessonShell
        lessonId="compare"
        headerMode="breadcrumb"
        goals={[
          '从一段 Java 出发，找到它在 Smali 里对应的几条指令',
          '理解「编译器为什么要这样写」，而不只是「指令是什么意思」',
          '建立「看到 Java 能猜出 Smali 大概长相」的直觉',
        ]}
        quiz={
        <SelfQuiz
          items={[
            { question: 'Java 的 if (a > b) { A } else { B } 在 Smali 里通常编译成哪条条件跳转？', options: ['if-gt（a > b 时跳转）', 'if-le（a <= b 时跳转）', 'if-eq'], answer: 1, explanation: '编译器采用「条件不成立就跳去 else」的布局，所以把 a > b 取反成 a <= b（if-le）。' },
            { question: 'Java 里 System.out.println("hi") 一行代码，在 Smali 里通常是？', options: ['一条 invoke', '两条指令', '三条：sget-object + const-string + invoke'], answer: 2, explanation: '先把 System.out 取到寄存器、把字符串取到寄存器，再调用 println。Smali 没有链式表达式。' },
          ]}
        />
        }
      >
      <div>
        <Title level={2}>🔄 Java ↔ Smali 对照</Title>
        <Paragraph>
          左边 Java，右边 Smali。点任意一段就能同时在两边高亮，下面告诉你
          <Text strong>为什么这段 Java 会编译成这样</Text>。
        </Paragraph>

        <Alert
          type="info"
          showIcon
          icon={<BulbOutlined />}
          title="学习技巧"
          description="不要逐行对照。先看 Java 理解「这段代码要干什么」，再找出 Smali 里对应的几条指令，最后问自己「为什么编译器要这样写」。先看这两张图，抓住最常见的两个转换："
          style={{ marginBottom: 8 }}
        />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 0 }}>
          <InvokeResultFigure />
          <ReverseIfFigure javaCondition="a > b" smaliCondition="a <= b" />
        </div>

        <ComparePairAnim
          javaCode={entry.javaCode}
          smaliCode={entry.smaliCode}
          anchors={entry.anchors.map((a) => ({ javaLines: a.java, smaliLines: a.smali, title: a.title, why: a.why }))}
        />

        <Card size="small" style={{ marginBottom: 16 }}>
          <Space wrap>
            <Text strong>选择示例：</Text>
            <Select
              value={selectedId}
              onChange={switchEntry}
              style={{ width: 240 }}
              options={compareEntries.map((e) => ({ value: e.id, label: e.title }))}
            />
            <Button
              icon={<LeftOutlined />}
              disabled={compareEntries.findIndex((e) => e.id === selectedId) === 0}
              onClick={() => {
                const i = compareEntries.findIndex((e) => e.id === selectedId);
                switchEntry(compareEntries[i - 1].id);
              }}
            />
            <Button
              icon={<RightOutlined />}
              disabled={compareEntries.findIndex((e) => e.id === selectedId) === compareEntries.length - 1}
              onClick={() => {
                const i = compareEntries.findIndex((e) => e.id === selectedId);
                switchEntry(compareEntries[i + 1].id);
              }}
            />
            <Tag color="purple">{entry.category}</Tag>
          </Space>
          <div style={{ marginTop: 10, color: '#666', fontSize: 13 }}>
            <BulbOutlined style={{ color: '#faad14', marginRight: 6 }} />
            {entry.takeaway}
          </div>
        </Card>

        <Row gutter={16}>
          <Col xs={24} lg={12}>
            <Card
              title={
                <Space>
                  <Tag color="blue">Java</Tag>
                  <Text style={{ fontSize: 13 }}>{entry.title}</Text>
                </Space>
              }
              styles={{ body: { padding: 0 } }}
            >
              <JavaPane
                source={entry.javaCode}
                highlightLines={current ? current.javaRange : []}
                onLineClick={(line) => {
                  const hit = anchors.findIndex((a) => line >= a.javaRange[0] && line <= a.javaRange[1]);
                  setActive(hit >= 0 ? hit : null);
                }}
              />
            </Card>
          </Col>
          <Col xs={24} lg={12}>
            <Card
              title={
                <Space>
                  <Tag color="green">Smali</Tag>
                  <Text style={{ fontSize: 13 }}>{entry.title}</Text>
                </Space>
              }
              styles={{ body: { padding: 0 } }}
            >
              <CodePane
                source={entry.smaliCode}
                highlightLines={
                  current
                    ? Array.from(
                        { length: current.smaliRange[1] - current.smaliRange[0] + 1 },
                        (_, i) => current.smaliRange[0] + i,
                      )
                    : []
                }
                onLineClick={(line) => {
                  const hit = anchors.findIndex((a) => line >= a.smaliRange[0] && line <= a.smaliRange[1]);
                  setActive(hit >= 0 ? hit : null);
                }}
              />
            </Card>
          </Col>
        </Row>

        {/* 锚点列表 */}
        <Card title={<Space><LinkOutlined />对照关系</Space>} style={{ marginTop: 16 }}>
          {anchors.length === 0 ? (
            <Empty description="这个示例暂无锚点" />
          ) : (
            <Space orientation="vertical" size={8} style={{ width: '100%' }}>
              {anchors.map((a) => {
                const on = active === a.id;
                return (
                  <div
                    key={a.id}
                    onClick={() => setActive(on ? null : a.id)}
                    style={{
                      padding: '10px 14px',
                      borderRadius: 8,
                      cursor: 'pointer',
                      background: on ? '#f0f5ff' : '#fafafa',
                      border: `1px solid ${on ? '#1890ff' : '#f0f0f0'}`,
                      transition: 'all .2s',
                    }}
                  >
                    <Space wrap size={6}>
                      <Tag color="blue">
                        Java {a.javaRange[0] + 1}
                        {a.javaRange[1] > a.javaRange[0] ? `-${a.javaRange[1] + 1}` : ''} 行
                      </Tag>
                      <Text>↔</Text>
                      <Tag color="green">
                        Smali {a.smaliRange[0] + 1}
                        {a.smaliRange[1] > a.smaliRange[0] ? `-${a.smaliRange[1] + 1}` : ''} 行
                      </Tag>
                      <Text strong>{a.title}</Text>
                    </Space>
                    {on && (
                      <div style={{ marginTop: 8 }}>
                        <Paragraph style={{ marginBottom: a.demo ? 6 : 0, fontSize: 13 }}>
                          {a.why}
                        </Paragraph>
                        {a.demo && (
                          <div
                            style={{
                              fontSize: 12,
                              color: '#52c41a',
                              background: '#f6ffed',
                              border: '1px solid #b7eb8f',
                              borderRadius: 6,
                              padding: '6px 10px',
                            }}
                          >
                            ▶ {a.demo}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </Space>
          )}
        </Card>
      </div>
  
      </LessonShell>
    );
};

export default ComparePage;
