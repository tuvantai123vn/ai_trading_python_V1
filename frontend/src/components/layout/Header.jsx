import { Layout, Button, Space } from 'antd';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { MoonOutlined, SunOutlined, LogoutOutlined } from '@ant-design/icons';

const { Header: AntHeader } = Layout;

const Header = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <AntHeader
      style={{
        background: isDark ? '#1e222d' : '#fff',
        borderBottom: isDark ? '1px solid #2b3139' : '1px solid #f0f0f0',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '0 24px',
      }}
    >
      <div style={{ color: isDark ? '#fff' : '#000', fontSize: '18px', fontWeight: 'bold' }}>
        AI Smart Trading Pro
      </div>
      
      <Space>
        <Button
          type="text"
          icon={isDark ? <SunOutlined /> : <MoonOutlined />}
          onClick={toggleTheme}
          style={{ color: isDark ? '#fff' : '#000' }}
        >
          {isDark ? 'Sáng' : 'Tối'}
        </Button>
        
        {user && (
          <>
            <span style={{ color: isDark ? '#8b8b8b' : '#666' }}>
              {user.email}
            </span>
            <Button
              type="text"
              icon={<LogoutOutlined />}
              onClick={handleLogout}
              style={{ color: isDark ? '#fff' : '#000' }}
            >
              Đăng xuất
            </Button>
          </>
        )}
      </Space>
    </AntHeader>
  );
};

export default Header;
