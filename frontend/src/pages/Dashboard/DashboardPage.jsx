import { useEffect, useState } from 'react';
import { Row, Col, Card, Statistic, Alert } from 'antd';
import { ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';
import { tradeApi } from '../../api/tradeApi';
import { accountApi } from '../../api/accountApi';
import { aiApi } from '../../api/aiApi';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const DashboardPage = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [aiMetrics, setAiMetrics] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsRes, accountsRes] = await Promise.all([
        tradeApi.getStats(),
        accountApi.getAccounts(),
      ]);

      setStats(statsRes.data);
      setAccounts(accountsRes.data);

      // Load AI metrics if there's a strategy
      // TODO: Load from first strategy or aggregate
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  const demoAccount = accounts.find((a) => a.type === 'DEMO');
  const liveAccount = accounts.find((a) => a.type === 'LIVE');

  return (
    <div>
      <h1>Dashboard</h1>
      
      {liveAccount && liveAccount.isActive && (
        <Alert
          message="CẢNH BÁO: LIVE account đang hoạt động"
          description="Bạn đang sử dụng tài khoản LIVE với tiền thật. Rủi ro mất vốn rất cao!"
          type="warning"
          showIcon
          style={{ marginBottom: 24 }}
        />
      )}

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="Demo Balance"
              value={demoAccount?.balanceDemo || 0}
              precision={2}
              prefix="$"
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="Total PnL"
              value={stats?.totalPnL || 0}
              precision={2}
              prefix={(stats?.totalPnL || 0) >= 0 ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
              valueStyle={{ color: (stats?.totalPnL || 0) >= 0 ? '#3f8600' : '#cf1322' }}
              formatter={(value) => `$${value}`}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="Win Rate"
              value={(stats?.winRate || 0) * 100}
              precision={2}
              suffix="%"
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="Total Trades"
              value={stats?.totalTrades || 0}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={12}>
          <Card title="AI Metrics">
            {aiMetrics ? (
              <div>
                <p>Accuracy: {(aiMetrics.accuracy * 100).toFixed(2)}%</p>
                <p>Total Trades: {aiMetrics.totalTrades}</p>
                <p>Win Rate: {(aiMetrics.winRate * 100).toFixed(2)}%</p>
              </div>
            ) : (
              <p>No AI metrics available yet</p>
            )}
          </Card>
        </Col>
        <Col span={12}>
          <Card title="Open Positions">
            <p>Open Trades: {stats?.openTrades || 0}</p>
            <p>Closed Trades: {stats?.closedTrades || 0}</p>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default DashboardPage;

