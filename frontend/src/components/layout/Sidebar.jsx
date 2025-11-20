import { Layout, Menu } from 'antd';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import {
  DashboardOutlined,
  LineChartOutlined,
  FundOutlined,
  ShoppingCartOutlined,
  RobotOutlined,
  BookOutlined,
  UserOutlined,
} from '@ant-design/icons';

const { Sider } = Layout;

const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isDark } = useTheme();

  const menuItems = [
    {
      key: '/dashboard',
      icon: <DashboardOutlined />,
      label: 'Dashboard',
    },
    {
      key: '/market',
      icon: <LineChartOutlined />,
      label: 'Market',
    },
    {
      key: '/strategies',
      icon: <FundOutlined />,
      label: 'Strategies',
    },
    {
      key: '/trading',
      icon: <ShoppingCartOutlined />,
      label: 'Trading',
      children: [
        {
          key: '/trading/interface',
          label: 'Trading Interface',
        },
        {
          key: '/trading/open',
          label: 'Open Positions',
        },
        {
          key: '/trading/history',
          label: 'History',
        },
      ],
    },
    {
      key: '/ai',
      icon: <RobotOutlined />,
      label: 'AI Analytics',
    },
    {
      key: '/education',
      icon: <BookOutlined />,
      label: 'Education',
    },
    {
      key: '/statistics',
      icon: <DashboardOutlined />,
      label: 'Thống Kê',
    },
    {
      key: '/account',
      icon: <UserOutlined />,
      label: 'Tài Khoản',
    },
  ];

  return (
    <Sider 
      width={200} 
      style={{ 
        background: isDark ? '#1e222d' : '#fff',
        borderRight: isDark ? '1px solid #2b3139' : '1px solid #f0f0f0',
      }}
    >
      <Menu
        mode="inline"
        selectedKeys={[location.pathname]}
        items={menuItems}
        onClick={({ key }) => navigate(key)}
        style={{ 
          height: '100%', 
          borderRight: 0,
          background: isDark ? '#1e222d' : '#fff',
          color: isDark ? '#fff' : '#000',
        }}
        theme={isDark ? 'dark' : 'light'}
      />
    </Sider>
  );
};

export default Sidebar;

