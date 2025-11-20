import { Layout } from 'antd';
import { useTheme } from '../../context/ThemeContext';
import Sidebar from './Sidebar';
import Header from './Header';

const { Content } = Layout;

const MainLayout = ({ children }) => {
  const { isDark } = useTheme();

  return (
    <Layout style={{ minHeight: '100vh', background: isDark ? '#0b0e11' : '#f0f2f5' }}>
      <Sidebar />
      <Layout>
        <Header />
        <Content 
          style={{ 
            margin: '24px 16px', 
            padding: 24, 
            background: isDark ? '#0b0e11' : '#fff',
            color: isDark ? '#fff' : '#000',
          }}
        >
          {children}
        </Content>
      </Layout>
    </Layout>
  );
};

export default MainLayout;

