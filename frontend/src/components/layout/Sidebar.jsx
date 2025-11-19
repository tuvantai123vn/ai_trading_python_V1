import { Layout, Menu } from 'antd';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  DashboardOutlined,
  LineChartOutlined,
  FundOutlined,
  ShoppingCartOutlined,
  RobotOutlined,
  BookOutlined,
} from '@ant-design/icons';

const { Sider } = Layout;

const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();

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
  ];

  return (
    <Sider width={200} style={{ background: '#fff' }}>
      <Menu
        mode="inline"
        selectedKeys={[location.pathname]}
        items={menuItems}
        onClick={({ key }) => navigate(key)}
        style={{ height: '100%', borderRight: 0 }}
      />
    </Sider>
  );
};

export default Sidebar;

