import React, { useState } from 'react';
import { Typography, Card, Row, Col, Tag, Space, Button, Progress, Alert, Steps } from 'antd';
import { useNavigate } from 'react-router-dom';
import {
  RightOutlined,
  CheckCircleOutlined,
  BookOutlined,
  ToolOutlined,
  FileTextOutlined,
} from '@ant-design/icons';
import { curriculum, flatLessons, totalLessons } from '../../data/curriculum';

const { Title, Paragraph, Text } = Typography;

const STORAGE_KEY = 'smali-books-progress';

function loadDone(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

function saveDone(done: Set<string>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...done]));
  } catch {
    /* 隐私模式下 localStorage 不可用，不影响页面 */
  }
}


/** 每章一个极简示意图：让用户点进去之前就"看到"这一章学什么 */
const ChapterVisual: React.FC<{ chapterId: string; color: string }> = ({ chapterId, color }) => {
  void color;
  const w = 520;
  const h = 54;
  const common = { width: '100%', maxWidth: w, height: h, display: 'block', margin: '6px 0 2px' } as const;

  if (chapterId === 'intro') {
    // 源 → 字节码 → Smali 的三段箭头
    return (
      <svg viewBox={`0 0 ${w} ${h}`} style={common}>
        {['Java 源码', 'class 字节码', 'dex 二进制', 'Smali'].map((t, i) => (
          <g key={t}>
            <rect x={4 + i * 128} y={10} width={112} height={30} rx={6} fill={i === 3 ? '#f9f0ff' : '#f0f7ff'} stroke={i === 3 ? '#722ed1' : '#bae0ff'} />
            <text x={60 + i * 128} y={30} textAnchor="middle" fontSize={11} fill={i === 3 ? '#722ed1' : '#666'}>{t}</text>
            {i < 3 && <text x={122 + i * 128} y={31} fontSize={11} fill="#bfbfbf">›</text>}
          </g>
        ))}
      </svg>
    );
  }
  if (chapterId === 'file') {
    // 文件骨架：类头 + 方法 + .locals
    return (
      <svg viewBox={`0 0 ${w} ${h}`} style={common}>
                               {[['.class', '#fa8c16'], ['.method', '#1890ff'], ['.locals', '#52c41a'], ['return', '#722ed1']].map(([t, c], i) => (
          <g key={t}>
            <rect x={4 + i * 130} y={10} width={114} height={30} rx={6} fill="#fbfcfe" stroke={c as string} />
            <text x={61 + i * 130} y={30} textAnchor="middle" fontSize={11} fontFamily="monospace" fill={c as string}>{t}</text>
          </g>
        ))}
      </svg>
    );
  }
  if (chapterId === 'instruction') {
    // 三步拆解条
    return (
      <svg viewBox={`0 0 ${w} ${h}`} style={common}>
        <text x={4} y={30} fontSize={12} fontFamily="monospace" fill="#722ed1">add-int v0, v1, v2</text>
        {[['拆名字', '#1890ff'], ['数操作数', '#fa8c16'], ['念成句', '#52c41a']].map(([t, c], i) => (
          <g key={t}>
            <rect x={190 + i * 112} y={14} width={100} height={22} rx={11} fill="#fff" stroke={c as string} />
            <text x={240 + i * 112} y={29} textAnchor="middle" fontSize={10.5} fill={c as string}>{t}</text>
            {i < 2 && <text x={294 + i * 112} y={29} fontSize={11} fill="#bfbfbf">›</text>}
          </g>
        ))}
      </svg>
    );
  }
  // 第 3 章：Java ↔ Smali 双向 + 可执行
  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={common}>
      <rect x={4} y={14} width={140} height={26} rx={6} fill="#e6f7ff" stroke="#1890ff" />
      <text x={74} y={32} textAnchor="middle" fontSize={11} fill="#096dd9">Java 源码</text>
      <text x={158} y={32} fontSize={13} fill="#bfbfbf">⇄</text>
      <rect x={180} y={14} width={140} height={26} rx={6} fill="#f6ffed" stroke="#52c41a" />
      <text x={250} y={32} textAnchor="middle" fontSize={11} fill="#389e0d">Smali 指令</text>
      <text x={334} y={32} fontSize={13} fill="#bfbfbf">⇒</text>
      <rect x={356} y={14} width={152} height={26} rx={6} fill="#fff1f0" stroke="#ff4d4f" />
      <text x={432} y={32} textAnchor="middle" fontSize={11} fill="#cf1322">实际跑一遍看结果</text>
    </svg>
  );
};

const kindBadge = {
  lesson: { icon: <BookOutlined />, label: '课程', color: 'blue' },
  tool: { icon: <ToolOutlined />, label: '工具', color: 'orange' },
  reference: { icon: <FileTextOutlined />, label: '手册', color: 'purple' },
} as const;

const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [done, setDone] = useState<Set<string>>(loadDone);

  const markDone = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = new Set(done);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setDone(next);
    saveDone(next);
  };

  const percent = Math.round((done.size / totalLessons) * 100);
  const nextLesson = flatLessons.find((l) => !done.has(l.id)) ?? flatLessons[0];

  return (
    <div>
      <div style={{ textAlign: 'center', marginBottom: 28 }}>
        <Title level={1} style={{ marginBottom: 6 }}>📖 Smali Books</Title>
        <Paragraph style={{ fontSize: 17, color: '#666', marginBottom: 10 }}>
          从零开始，一步步看懂 Android 逆向里的 Smali
        </Paragraph>
        <Space wrap>
          <Tag color="blue">4 章 · {totalLessons} 课</Tag>
          <Tag color="green">每课都有自测</Tag>
          <Tag color="orange">可动手执行</Tag>
          <Tag color="purple">从零基础到能读真实代码</Tag>
        </Space>
      </div>

      <Card style={{ marginBottom: 20, background: '#f6ffed', border: '1px solid #b7eb8f' }}>
        <Row align="middle" justify="space-between" gutter={[16, 16]}>
          <Col xs={24} md={14}>
            <Space align="start">
              <div style={{ fontSize: 28 }}>🎯</div>
              <div>
                <Text strong style={{ fontSize: 15 }}>不知道该从哪开始？</Text>
                <Paragraph style={{ margin: '4px 0 0', color: '#595959', fontSize: 13 }}>
                  按顺序从「第 0.1 课 什么是 Smali」一路走下来即可，每课底部都有「下一课」按钮。
                  学过的课可以点卡片右上角的圆圈打勾，进度记在本机浏览器里。
                </Paragraph>
              </div>
            </Space>
          </Col>
          <Col xs={24} md={10} style={{ textAlign: 'right' }}>
            <Button type="primary" size="large" icon={<RightOutlined />} onClick={() => navigate(nextLesson.path)}>
              {done.size === 0 ? '开始学习' : `继续：${nextLesson.no} ${nextLesson.title}`}
            </Button>
            <div style={{ marginTop: 8, fontSize: 12, color: '#8c8c8c' }}>
              已完成 {done.size} / {totalLessons} 课（{percent}%）
            </div>
            <Progress percent={percent} size="small" showInfo={false} strokeColor="#52c41a" />
          </Col>
        </Row>
      </Card>

      {curriculum.map((ch) => (
        <Card
          key={ch.id}
          style={{ marginBottom: 20, borderTop: `3px solid ${ch.color}` }}
          styles={{ body: { padding: 16 } }}
        >
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 4, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 22 }}>{ch.icon}</span>
            <Text strong style={{ fontSize: 17, color: ch.color }}>{ch.title}</Text>
            <Text type="secondary" style={{ fontSize: 13 }}>{ch.subtitle}</Text>
          </div>
          <ChapterVisual chapterId={ch.id} color={ch.color} />

          <Row gutter={[12, 12]} style={{ marginTop: 12 }}>
            {ch.lessons.map((l) => {
              const isDone = done.has(l.id);
              const badge = kindBadge[l.kind];
              return (
                <Col xs={24} md={12} xl={8} key={l.id}>
                  <div
                    onClick={() => navigate(l.path)}
                    style={{
                      border: `1px solid ${isDone ? '#b7eb8f' : '#f0f0f0'}`,
                      background: isDone ? '#f6ffed' : '#fff',
                      borderRadius: 8,
                      padding: '12px 14px',
                      cursor: 'pointer',
                      height: '100%',
                      transition: 'all .2s',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,.08)';
                      e.currentTarget.style.transform = 'translateY(-2px)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.boxShadow = 'none';
                      e.currentTarget.style.transform = 'none';
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Space size={6}>
                        <Tag color={ch.color} style={{ marginInlineEnd: 0 }}>第 {l.no} 课</Tag>
                        <Tag color={badge.color} icon={badge.icon} style={{ marginInlineEnd: 0 }}>
                          {badge.label}
                        </Tag>
                      </Space>
                      <span
                        onClick={(e) => markDone(l.id, e)}
                        title={isDone ? '标记为未完成' : '标记为已完成'}
                        style={{ cursor: 'pointer', color: isDone ? '#52c41a' : '#d9d9d9', fontSize: 16 }}
                      >
                        <CheckCircleOutlined />
                      </span>
                    </div>
                    <div style={{ fontWeight: 600, fontSize: 15, margin: '8px 0 4px' }}>{l.title}</div>
                    <div style={{ fontSize: 12.5, color: '#8c8c8c', minHeight: 34 }}>{l.summary}</div>
                    <div style={{ marginTop: 6, fontSize: 11, color: '#bfbfbf' }}>
                      {l.minutes > 0 ? `约 ${l.minutes} 分钟` : '随时查阅'}
                    </div>
                  </div>
                </Col>
              );
            })}
          </Row>
        </Card>
      ))}

      <Alert
        type="info"
        showIcon
        title="为什么按这个顺序学？"
        description={
          <div style={{ fontSize: 13 }}>
            每一课都依赖前一课：算不清寄存器就读不懂指令，不懂指令就看不懂控制流，不懂控制流就无法理解
            Java 和 Smali 的对应关系。前面几课补上「为什么会这样」，后面几课才能「看得懂真实代码」。
          </div>
        }
      />

      <Card style={{ marginTop: 20 }}>
        <Title level={5} style={{ marginTop: 0 }}>💡 学 Smali 最容易卡住的三个点</Title>
        <Steps
          direction="vertical"
          size="small"
          items={[
            {
              title: '寄存器算不清',
              description:
                '记住「总数 = .locals + 参数数；实例方法多一个 this；long/double 占两个」。去第 1.2 课手算两遍就通了。',
            },
            {
              title: '条件总是反的',
              description:
                'Smali 的 if 是「成立才跳」，Java 的 if (a > b) 编译后是 if-le。第 2.4 课有专门的演示。',
            },
            {
              title: 'invoke 之后忘了 move-result',
              description:
                '返回值不会自动落到寄存器。去实验室写一次不带 move-result 的代码，看寄存器就明白了。',
            },
          ]}
        />
      </Card>

      <div style={{ marginTop: 20, textAlign: 'center' }}>
        <Space wrap>
          <Text type="secondary">只想查词？</Text>
          <Button size="small" onClick={() => navigate('/glossary')}>术语表</Button>
          <Text type="secondary">只想查指令？</Text>
          <Button size="small" onClick={() => navigate('/cheatsheet')}>指令速查表</Button>
        </Space>
      </div>
    </div>
  );
};

export default HomePage;
