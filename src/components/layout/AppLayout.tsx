import React, { useState } from 'react';
import { Layout, Menu, Typography, theme, Grid, Button, Drawer, Space, Tag } from 'antd';
import {
  HomeOutlined,
  MenuOutlined,
} from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { curriculum } from '../../data/curriculum';

const { Header, Sider, Content } = Layout;
const { Title } = Typography;

/** 侧边栏按章节分组：直接体现课程体系，而不是一堆平铺的功能入口 */
const menuItems = [
  { key: '/', icon: <HomeOutlined />, label: '课程目录' },
  ...curriculum.map((ch) => ({
    key: ch.id,
    type: 'group' as const,
    label: (
      <span style={{ fontSize: 12, color: '#8c8c8c' }}>
        {ch.icon} {ch.title}
      </span>
    ),
    children: ch.lessons.map((l) => ({
      key: l.path,
      icon: <span style={{ fontSize: 12, color: ch.color, fontWeight: 600 }}>{l.no}</span>,
      label: l.title,
    })),
  })),
];

const Brand: React.FC<{ color: string; secondary: string }> = ({ color, secondary }) => (
  <div style={{ padding: '16px 16px', textAlign: 'center' }}>
    <Title level={4} style={{ margin: 0, color }}>
      📖 Smali Books
    </Title>
    <div style={{ fontSize: 11, color: secondary, marginTop: 2 }}>从零开始读懂 Smali</div>
  </div>
);

const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { token } = theme.useToken();
  const screens = Grid.useBreakpoint();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isCompact = screens.md === false;

  // 当前课时名（用于窄屏顶栏）
  const currentLesson = curriculum
    .flatMap((c) => c.lessons)
    .find((l) => l.path === location.pathname);
  const currentLabel = location.pathname === '/' ? '课程目录' : currentLesson?.title ?? 'Smali Books';

  const menu = (
    <Menu
      mode="inline"
      selectedKeys={[location.pathname]}
      defaultOpenKeys={curriculum.map((c) => c.id)}
      items={menuItems}
      onClick={({ key }) => {
        if (key.startsWith('/')) {
          navigate(key);
          setDrawerOpen(false);
        }
      }}
      style={{ borderRight: 'none', paddingBottom: 24 }}
      inlineIndent={16}
    />
  );

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {!isCompact && (
        <Sider
          width={248}
          style={{
            background: token.colorBgContainer,
            borderRight: `1px solid ${token.colorBorderSecondary}`,
            overflowY: 'auto',
            height: '100vh',
            position: 'sticky',
            top: 0,
          }}
        >
          <Brand color="#1890ff" secondary={token.colorTextSecondary} />
          {menu}
        </Sider>
      )}

      <Layout>
        <Header
          style={{
            background: token.colorBgContainer,
            padding: isCompact ? '0 12px' : '0 24px',
            borderBottom: `1px solid ${token.colorBorderSecondary}`,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            position: 'sticky',
            top: 0,
            zIndex: 10,
          }}
        >
          {isCompact && (
            <Button type="text" icon={<MenuOutlined />} onClick={() => setDrawerOpen(true)} aria-label="打开菜单" />
          )}
          <Title level={5} style={{ margin: 0 }} ellipsis>
            {currentLabel}
          </Title>
          {currentLesson && (
            <Tag color="blue" style={{ marginLeft: 'auto' }}>
              第 {currentLesson.no} 课
            </Tag>
          )}
        </Header>

        <Content
          style={{
            margin: isCompact ? 8 : 24,
            padding: isCompact ? 12 : 24,
            background: token.colorBgContainer,
            borderRadius: token.borderRadiusLG,
            minHeight: 280,
          }}
        >
          {children}
        </Content>
      </Layout>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        placement="left"
        width={280}
        title={<Space>📖 Smali Books</Space>}
        styles={{ body: { padding: 0 } }}
      >
        {menu}
      </Drawer>
    </Layout>
  );
};

export default AppLayout;
