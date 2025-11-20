import React, { useState, useEffect } from 'react';
import { Row, Col, Card, Statistic, Table, Tag, Tabs } from 'antd';
import { ArrowUpOutlined, ArrowDownOutlined, DollarOutlined } from '@ant-design/icons';
import { tradeApi } from '../../api/tradeApi';
import { accountApi } from '../../api/accountApi';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar } from 'recharts';

const StatisticsPage = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [accounts, setAccounts] = useState([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsRes, accountsRes] = await Promise.all([
        tradeApi.getDetailedStats(),
        accountApi.getAccounts(),
      ]);

      setStats(statsRes.data);
      setAccounts(accountsRes.data || []);
    } catch (error) {
      console.error('Error loading statistics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  if (!stats) {
    return <div>No data available</div>;
  }

  // Chuẩn bị data cho biểu đồ
  const chartData = [
    { name: 'Hôm qua', pnl: stats.yesterday.pnl, trades: stats.yesterday.trades },
    { name: 'Hôm nay', pnl: stats.today.pnl, trades: stats.today.trades },
    { name: 'Tuần qua', pnl: stats.week.pnl, trades: stats.week.trades },
    { name: 'Tháng qua', pnl: stats.month.pnl, trades: stats.month.trades },
  ];

  const comparisonData = [
    {
      period: 'Hôm qua',
      pnl: stats.yesterday.pnl,
      trades: stats.yesterday.trades,
      wins: stats.yesterday.wins,
      losses: stats.yesterday.losses,
      winRate: (stats.yesterday.winRate * 100).toFixed(2) + '%',
    },
    {
      period: 'Hôm nay',
      pnl: stats.today.pnl,
      trades: stats.today.trades,
      wins: stats.today.wins,
      losses: stats.today.losses,
      winRate: (stats.today.winRate * 100).toFixed(2) + '%',
    },
    {
      period: 'Tuần qua',
      pnl: stats.week.pnl,
      trades: stats.week.trades,
      wins: stats.week.wins,
      losses: stats.week.losses,
      winRate: (stats.week.winRate * 100).toFixed(2) + '%',
    },
    {
      period: 'Tháng qua',
      pnl: stats.month.pnl,
      trades: stats.month.trades,
      wins: stats.month.wins,
      losses: stats.month.losses,
      winRate: (stats.month.winRate * 100).toFixed(2) + '%',
    },
  ];

  const comparisonColumns = [
    {
      title: 'Thời gian',
      dataIndex: 'period',
      key: 'period',
    },
    {
      title: 'Số lệnh',
      dataIndex: 'trades',
      key: 'trades',
    },
    {
      title: 'Lời',
      dataIndex: 'wins',
      key: 'wins',
      render: (value) => <Tag color="green">{value}</Tag>,
    },
    {
      title: 'Lỗ',
      dataIndex: 'losses',
      key: 'losses',
      render: (value) => <Tag color="red">{value}</Tag>,
    },
    {
      title: 'Win Rate',
      dataIndex: 'winRate',
      key: 'winRate',
    },
    {
      title: 'Tổng PnL',
      dataIndex: 'pnl',
      key: 'pnl',
      render: (value) => (
        <span style={{ color: value >= 0 ? '#52c41a' : '#ff4d4f', fontWeight: 'bold' }}>
          ${value.toFixed(2)}
        </span>
      ),
    },
  ];

  return (
    <div style={{ padding: '16px' }}>
      <h1>Thống Kê Chi Tiết</h1>

      {/* Tổng tài sản */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="Tổng Tài Sản"
              value={stats.totalBalance}
              precision={2}
              prefix={<DollarOutlined />}
              valueStyle={{ color: '#1890ff', fontSize: '24px' }}
              formatter={(value) => `$${value}`}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="Đã Sử Dụng"
              value={stats.totalUsedMargin}
              precision={2}
              prefix="$"
              valueStyle={{ color: '#faad14' }}
              formatter={(value) => `$${value}`}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="Còn Lại"
              value={stats.availableBalance}
              precision={2}
              prefix="$"
              valueStyle={{ color: '#52c41a' }}
              formatter={(value) => `$${value}`}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="Tổng Đã Đầu Tư"
              value={stats.totalInvested}
              precision={2}
              prefix="$"
              formatter={(value) => `$${value}`}
            />
          </Card>
        </Col>
      </Row>

      {/* Tổng quan */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="Tổng PnL"
              value={stats.totalPnL}
              precision={2}
              prefix={stats.totalPnL >= 0 ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
              valueStyle={{ color: stats.totalPnL >= 0 ? '#3f8600' : '#cf1322' }}
              formatter={(value) => `$${value}`}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="Tổng Lệnh"
              value={stats.totalTrades}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="Lệnh Lời"
              value={stats.wins}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="Lệnh Lỗ"
              value={stats.losses}
              valueStyle={{ color: '#ff4d4f' }}
            />
          </Card>
        </Col>
      </Row>

      {/* Biểu đồ và so sánh */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={12}>
          <Card title="Biểu Đồ PnL Theo Thời Gian">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip formatter={(value) => `$${value.toFixed(2)}`} />
                <Legend />
                <Line type="monotone" dataKey="pnl" stroke="#1890ff" name="PnL ($)" />
              </LineChart>
            </ResponsiveContainer>
          </Card>
        </Col>
        <Col span={12}>
          <Card title="Số Lệnh Theo Thời Gian">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="trades" fill="#52c41a" name="Số lệnh" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Col>
      </Row>

      {/* Bảng so sánh */}
      <Card title="So Sánh Theo Thời Gian">
        <Table
          dataSource={comparisonData}
          columns={comparisonColumns}
          rowKey="period"
          pagination={false}
        />
      </Card>
    </div>
  );
};

export default StatisticsPage;

