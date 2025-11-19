import { Layout, Button, Space } from 'antd';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const { Header: AntHeader } = Layout;

const Header = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <AntHeader style={{ background: '#fff', padding: '0 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <h1 style={{ margin: 0 }}>AI Smart Trading Pro</h1>
      <Space>
        <span>Welcome, {user?.email}</span>
        <Button onClick={handleLogout}>Logout</Button>
      </Space>
    </AntHeader>
  );
};

export default Header;

