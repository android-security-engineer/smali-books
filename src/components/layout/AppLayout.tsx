import React from 'react';
import { Layout, Menu, Typography, theme, Grid, Button, Drawer, Space } from 'antd';
import {
  CalculatorOutlined,
  PlayCircleOutlined,
  BranchesOutlined,
  SwapOutlined,
  HomeOutlined,
  ExperimentOutlined,
  TableOutlined,
  CodeOutlined,
  MenuOutlined,
} from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { useState } from 'react';

const { Header, Sider, Content } = Layout;
const { Title } = Typography;

const menuItems = [
  { key: '/', icon: <HomeOutlined />, label: '首页' },
  { key: '/register', icon: <CalculatorOutlined />, label: '寄存器模型' },
  { key: '/playground', icon: <ExperimentOutlined />, label: 'Smali 实验室' },
  { key: '/instruction', icon: <PlayCircleOutlined />, label: '指令执行动画' },
  { key: '/controlflow', icon: <BranchesOutlined />, label: '控制流图' },
  { key: '/compare', icon: <SwapOutlined />, label: 'Java ↔ Smali' },
  { key: '/cheatsheet', icon: <TableOutlined />, label: '指令速查表' },
  { key: '/syntax', icon: <CodeOutlined />, label: '语法与文件结构' },
];

const Brand: React.FC<{ color: string; secondary: string }> = ({ color, secondary }) => (
  <div style={{ padding: '18px 16px', textAlign: 'center' }}>
    <Title level={4} style={{ margin: 0, color }}>
      📖 Smali Books
    </Title>
    <div style={{ fontSize: 12, color: secondary, marginTop: 2 }}>一图抵千言</div>
  </div>
);

const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { token } = theme.useToken();
  const screens = Grid.useBreakpoint();
  const [drawerOpen, setDrawerOpen] = useState(false);

  // md 以下（手机/窄平板）隐藏固定侧边栏，改用抽屉
  const isCompact = screens.md === false;
  const currentLabel = menuItems.find((item) => item.key === location.pathname)?.label ?? 'Smali 教学平台';

  const menu = (
    <Menu
      mode="inline"
      selectedKeys={[location.pathname]}
      items={menuItems}
      onClick={({ key }) => {
        navigate(key);
        setDrawerOpen(false);
      }}
      style={{ borderRight: 'none', marginTop: 6 }}
    />
  );

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {!isCompact && (
        <Sider
          width={220}
          style={{
            background: token.colorBgContainer,
            borderRight: `1px solid ${token.colorBorderSecondary}`,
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
          }}
        >
          {isCompact && (
            <Button
              type="text"
              icon={<MenuOutlined />}
              onClick={() => setDrawerOpen(true)}
              aria-label="打开菜单"
            />
          )}
          <Title level={4} style={{ margin: 0 }} ellipsis>
            {currentLabel}
          </Title>
        </Header>

        <Content
          style={{
            margin: isCompact ? 8 : 24,
            padding: isCompact ? 12 : 24,
            background: token.colorBgContainer,
            borderRadius: token.borderRadiusLG,
            minHeight: 280,
            overflow: 'hidden',
          }}
        >
          {children}
        </Content>
      </Layout>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        placement="left"
        width={240}
        title={<Space>📖 Smali Books</Space>}
        styles={{ body: { padding: 0 } }}
      >
        {menu}
      </Drawer>
    </Layout>
  );
};

export default AppLayout;
