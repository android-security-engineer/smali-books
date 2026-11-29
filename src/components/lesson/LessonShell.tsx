import React, { useMemo } from 'react';
import { Typography, Card, Tag, Space, Breadcrumb, Button, Divider, Progress } from 'antd';
import {
  BulbOutlined,
  CheckCircleOutlined,
  LeftOutlined,
  RightOutlined,
  RightCircleOutlined,
  HomeOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { chapterOf, findLesson, prevNext, flatLessons } from '../../data/curriculum';

const { Title, Paragraph, Text } = Typography;

export interface LessonShellProps {
  /** 课时 id，必须是 curriculum 里注册过的 */
  lessonId: string;
  /** 学完这一课，你能做到什么（1~3 条） */
  goals: string[];
  /** 留给"先修知识已掌握"的说明，可选 */
  prereq?: string;
  /** 页面主体 */
  children: React.ReactNode;
  /** 课末自测题，可选 */
  quiz?: React.ReactNode;
  /**
   * 'full'：渲染课时标题（新写的课程页用）
   * 'breadcrumb'：只渲染面包屑 + 目标 + 导航（已有页面自带大标题时用，避免重复）
   */
  headerMode?: 'full' | 'breadcrumb';
}

/**
 * 每一课的统一外壳：
 *  顶部面包屑 + 课时号 → 学习目标 → 正文 → 自测 → 上一课/下一课
 * 这样无论点进哪个页面，用户都知道"我在哪、这一课要干嘛、学完后去哪"。
 */
const LessonShell: React.FC<LessonShellProps> = ({
  lessonId,
  goals,
  prereq,
  children,
  quiz,
  headerMode = 'full',
}) => {
  const navigate = useNavigate();
  const lesson = findLesson(lessonId);
  const chapter = chapterOf(lessonId);
  const { prev, next } = prevNext(lessonId);

  const progress = useMemo(() => {
    const idx = flatLessons.findIndex((l) => l.id === lessonId);
    return Math.round(((idx + 1) / flatLessons.length) * 100);
  }, [lessonId]);

  if (!lesson) {
    return (
      <div>
        <Text type="danger">课时 {lessonId} 未在课程表里注册</Text>
        {children}
      </div>
    );
  }

  return (
    <div>
      {/* 面包屑：告诉用户当前位置 */}
      <Breadcrumb
        style={{ marginBottom: 12 }}
        items={[
          {
            title: (
              <span onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
                <HomeOutlined /> 课程目录
              </span>
            ),
          },
          { title: `${chapter?.icon ?? ''} ${chapter?.title ?? ''}` },
          { title: `第 ${lesson.no} 课` },
        ]}
      />

      {headerMode === 'full' && (
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <Space size={8} style={{ marginBottom: 6 }}>
            <Tag color={chapter?.color}>{chapter?.title}</Tag>
            <Tag>第 {lesson.no} 课</Tag>
            {lesson.kind === 'tool' && <Tag color="orange">工具</Tag>}
            {lesson.kind === 'reference' && <Tag color="purple">手册</Tag>}
            {lesson.minutes > 0 ? <Tag>约 {lesson.minutes} 分钟</Tag> : <Tag>随时查阅</Tag>}
          </Space>
          <Title level={2} style={{ margin: '0 0 6px' }}>
            {lesson.title}
          </Title>
          <Paragraph type="secondary" style={{ marginBottom: 0 }}>
            {lesson.summary}
          </Paragraph>
        </div>
        <div style={{ minWidth: 120 }}>
          <div style={{ fontSize: 11, color: '#999', marginBottom: 2 }}>课程进度</div>
          <Progress percent={progress} size="small" showInfo={false} />
          <div style={{ fontSize: 11, color: '#999' }}>
            第 {flatLessons.findIndex((l) => l.id === lessonId) + 1} / {flatLessons.length} 课
          </div>
        </div>
      </div>
      )}

      {/* 学习目标 */}
      <Card
        size="small"
        title={
          <Space>
            <RightCircleOutlined style={{ color: '#1890ff' }} />
            <Text strong>学完这一课，你能做到</Text>
          </Space>
        }
        style={{ marginTop: 16, marginBottom: 20, borderLeft: '4px solid #1890ff' }}
      >
        <ul style={{ margin: 0, paddingLeft: 20 }}>
          {goals.map((g, i) => (
            <li key={i} style={{ marginBottom: 4 }}>
              {g}
            </li>
          ))}
        </ul>
        {prereq && (
          <div style={{ marginTop: 8, fontSize: 12, color: '#8c8c8c' }}>
            <BulbOutlined style={{ marginRight: 4 }} />
            先修：{prereq}
          </div>
        )}
      </Card>

      {/* 正文 */}
      {children}

      {/* 自测 */}
      {quiz && (
        <Card
          title={
            <Space>
              <CheckCircleOutlined style={{ color: '#52c41a' }} />
              <Text strong>自测：真的看懂了吗？</Text>
            </Space>
          }
          style={{ marginTop: 24 }}
        >
          {quiz}
        </Card>
      )}

      <Divider />

      {/* 上一课 / 下一课 */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'stretch',
          gap: 12,
          flexWrap: 'wrap',
          marginBottom: 8,
        }}
      >
        {prev ? (
          <Button
            icon={<LeftOutlined />}
            onClick={() => navigate(prev.path)}
            style={{ height: 'auto', padding: '10px 14px', textAlign: 'left' }}
          >
            <div style={{ fontSize: 11, color: '#999' }}>上一课 · {prev.no}</div>
            <div style={{ fontWeight: 600 }}>{prev.title}</div>
          </Button>
        ) : (
          <div />
        )}
        {next ? (
          <Button
            type="primary"
            onClick={() => navigate(next.path)}
            style={{ height: 'auto', padding: '10px 14px', textAlign: 'right' }}
          >
            <div style={{ fontSize: 11, opacity: 0.85 }}>下一课 · {next.no}</div>
            <div style={{ fontWeight: 600 }}>
              {next.title} <RightOutlined />
            </div>
          </Button>
        ) : (
          <Button type="primary" onClick={() => navigate('/')} style={{ height: 'auto', padding: '10px 14px' }}>
            <div style={{ fontSize: 11, opacity: 0.85 }}>全部学完</div>
            <div style={{ fontWeight: 600 }}>回到课程目录</div>
          </Button>
        )}
      </div>
    </div>
  );
};

export default LessonShell;
