import React from 'react';
import { Card, Row, Col, Typography, Tag, Space, Steps, Divider } from 'antd';
import { useNavigate } from 'react-router-dom';
import {
  ExperimentOutlined,
  CalculatorOutlined,
  PlayCircleOutlined,
  BranchesOutlined,
  SwapOutlined,
  TableOutlined,
  CodeOutlined,
} from '@ant-design/icons';
import { teachingModules } from '../../data/modules';

const { Title, Paragraph, Text } = Typography;

const iconMap: Record<string, React.ReactNode> = {
  register: <CalculatorOutlined />,
  playground: <ExperimentOutlined />,
  instruction: <PlayCircleOutlined />,
  controlflow: <BranchesOutlined />,
  compare: <SwapOutlined />,
  cheatsheet: <TableOutlined />,
  syntax: <CodeOutlined />,
};

const path = [
  { title: '寄存器模型', desc: '先搞懂 v/p 寄存器是什么' },
  { title: 'Smali 实验室', desc: '亲手跑一遍，建立手感' },
  { title: '指令执行动画', desc: '看精选示例的执行细节' },
  { title: '控制流图', desc: '理解 if 与循环的形状' },
  { title: 'Java ↔ Smali', desc: '建立编译对应直觉' },
];

const HomePage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div>
      <div style={{ textAlign: 'center', marginBottom: 40 }}>
        <Title level={1} style={{ marginBottom: 8 }}>📖 Smali Books</Title>
        <Paragraph style={{ fontSize: 18, color: '#666', marginBottom: 12 }}>
          用动画和可视化，让 Smali 不再难懂
        </Paragraph>
        <div style={{ marginBottom: 12 }}>
          <Tag color="blue">Android 逆向</Tag>
          <Tag color="green">Dalvik 字节码</Tag>
          <Tag color="purple">可视化教学</Tag>
          <Tag color="orange">一图抵千言</Tag>
          <Tag color="red">可交互执行</Tag>
        </div>
        <Paragraph type="secondary" style={{ fontSize: 13, maxWidth: 680, margin: '0 auto' }}>
          不是"又一份文档"，而是一个可以动手玩的沙盒：每个概念都能跑、能改、能看到结果。
        </Paragraph>
      </div>

      <Row gutter={[20, 20]}>
        {teachingModules.map((module, idx) => (
          <Col
            xs={24}
            sm={12}
            lg={idx < 4 ? 6 : 8}
            md={12}
            key={module.id}
          >
            <Card
              hoverable
              onClick={() => navigate(module.path)}
              style={{
                borderTop: `3px solid ${module.color}`,
                height: '100%',
              }}
              styles={{ body: { padding: 20, display: 'flex', flexDirection: 'column', height: '100%' } }}
            >
              <div style={{ fontSize: 26, color: module.color, marginBottom: 8 }}>
                {iconMap[module.id] ?? module.icon}
              </div>
              <Title level={4} style={{ margin: '0 0 6px', color: module.color }}>
                {module.title}
              </Title>
              <Paragraph style={{ color: '#666', marginBottom: 0, fontSize: 13, flex: 1 }}>
                {module.description}
              </Paragraph>
            </Card>
          </Col>
        ))}
      </Row>

      <Divider style={{ marginTop: 44, marginBottom: 24 }} />

      <Title level={3} style={{ textAlign: 'center', marginBottom: 6 }}>
        🎯 推荐学习路径
      </Title>
      <Paragraph type="secondary" style={{ textAlign: 'center', marginBottom: 26 }}>
        五个步骤，从零到能独立看懂一份 Smali
      </Paragraph>

      <Card>
        <Steps
          current={-1}
          responsive
          items={path.map((p, i) => ({
            title: p.title,
            description: p.desc,
            icon: <span style={{ fontSize: 18 }}>{['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣'][i]}</span>,
          }))}
        />
        <div style={{ marginTop: 20, textAlign: 'center' }}>
          <Space wrap>
            <Text type="secondary">遇到不认识的指令？翻</Text>
            <a onClick={() => navigate('/cheatsheet')} style={{ fontWeight: 600 }}>📋 指令速查表</a>
            <Text type="secondary">或</Text>
            <a onClick={() => navigate('/syntax')} style={{ fontWeight: 600 }}>📐 语法与文件结构</a>
          </Space>
        </div>
      </Card>

      <Card style={{ marginTop: 20, background: '#fafafa' }}>
        <Title level={5} style={{ marginTop: 0 }}>
          💡 学 Smali 最容易卡住的三个点
        </Title>
        <Space orientation="vertical" size={8} style={{ width: '100%' }}>
          <div>
            <Text strong>① 寄存器算不清</Text>
            <Text type="secondary">
              —— 记住「总数 = .locals + 参数数，实例方法多一个 this，long/double 占两个」。去寄存器模型页手算两遍就通了。
            </Text>
          </div>
          <div>
            <Text strong>② 条件总是反的</Text>
            <Text type="secondary">
              —— Smali 的 if 是「成立才跳」，Java 的 if (a &gt; b) 编译后是 if-le。控制流图页有专门的演示。
            </Text>
          </div>
          <div>
            <Text strong>③ invoke 之后忘了 move-result</Text>
            <Text type="secondary">
              —— 返回值不会自动落到寄存器。实验室里写一次 invoke 不带 move-result，看寄存器就明白了。
            </Text>
          </div>
        </Space>
      </Card>
    </div>
  );
};

export default HomePage;
