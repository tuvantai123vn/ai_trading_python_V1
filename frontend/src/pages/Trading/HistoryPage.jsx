import { useEffect, useState } from 'react';
import { Table, Tag } from 'antd';
import { tradeApi } from '../../api/tradeApi';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const HistoryPage = () => {
  const [trades, setTrades] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTrades();
  }, []);

  const loadTrades = async () => {
    try {
      const res = await tradeApi.getHistory();
      setTrades(res.data);
    } catch (error) {
      console.error('Error loading trades:', error);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      title: 'Symbol',
      dataIndex: 'symbol',
      key: 'symbol',
    },
    {
      title: 'Side',
      dataIndex: 'side',
      key: 'side',
      render: (side) => (
        <Tag color={side === 'LONG' ? 'green' : 'red'}>{side}</Tag>
      ),
    },
    {
      title: 'Entry Price',
      dataIndex: 'entryPrice',
      key: 'entryPrice',
      render: (value) => `$${value?.toFixed(2) || '0.00'}`,
    },
    {
      title: 'Quantity',
      dataIndex: 'qty',
      key: 'qty',
      render: (value) => value?.toFixed(4) || '0',
    },
    {
      title: 'PnL',
      dataIndex: 'pnl',
      key: 'pnl',
      render: (value) => (
        <span style={{ 
          color: value >= 0 ? '#52c41a' : '#ff4d4f',
          fontWeight: 'bold',
          fontSize: '14px'
        }}>
          ${value?.toFixed(2) || '0.00'}
        </span>
      ),
    },
    {
      title: 'PnL %',
      dataIndex: 'pnlPercent',
      key: 'pnlPercent',
      render: (value) => (
        <span style={{ 
          color: value >= 0 ? '#52c41a' : '#ff4d4f',
          fontWeight: 'bold'
        }}>
          {value?.toFixed(2) || '0.00'}%
        </span>
      ),
    },
    {
      title: 'Open Time',
      dataIndex: 'openTime',
      key: 'openTime',
      render: (time) => time ? new Date(time).toLocaleString() : '-',
    },
    {
      title: 'Close Time',
      dataIndex: 'closeTime',
      key: 'closeTime',
      render: (time) => time ? new Date(time).toLocaleString() : '-',
    },
    {
      title: 'Duration',
      key: 'duration',
      render: (_, record) => {
        if (!record.openTime || !record.closeTime) return '-';
        const duration = new Date(record.closeTime) - new Date(record.openTime);
        const minutes = Math.floor(duration / 60000);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);
        if (days > 0) return `${days}d ${hours % 24}h`;
        if (hours > 0) return `${hours}h ${minutes % 60}m`;
        return `${minutes}m`;
      },
    },
    {
      title: 'AI Direction',
      dataIndex: 'aiDirection',
      key: 'aiDirection',
      render: (dir) => dir && <Tag>{dir}</Tag>,
    },
    {
      title: 'AI Confidence',
      dataIndex: 'aiConfidence',
      key: 'aiConfidence',
      render: (value) => value ? `${(value * 100).toFixed(0)}%` : '-',
    },
    {
      title: 'AI Correct',
      key: 'aiCorrect',
      render: (_, record) => {
        if (!record.aiDirection || record.aiDirection === 'NO_TRADE' || !record.pnl) {
          return '-';
        }
        const isCorrect = 
          (record.aiDirection === 'LONG' && record.pnl > 0) ||
          (record.aiDirection === 'SHORT' && record.pnl > 0);
        return <Tag color={isCorrect ? 'green' : 'red'}>{isCorrect ? '✓' : '✗'}</Tag>;
      },
    },
    {
      title: 'Mode',
      dataIndex: 'mode',
      key: 'mode',
      render: (mode) => (
        <Tag color={mode === 'LIVE' ? 'red' : 'blue'}>{mode}</Tag>
      ),
    },
  ];

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div>
      <h1>Trade History</h1>
      <Table
        dataSource={trades}
        columns={columns}
        rowKey="_id"
        pagination={{ pageSize: 20 }}
      />
    </div>
  );
};

export default HistoryPage;

