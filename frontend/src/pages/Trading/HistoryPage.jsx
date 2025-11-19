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
      render: (value) => `$${value.toFixed(2)}`,
    },
    {
      title: 'PnL',
      dataIndex: 'pnl',
      key: 'pnl',
      render: (value) => (
        <span style={{ color: value >= 0 ? 'green' : 'red' }}>
          ${value?.toFixed(2) || '0.00'}
        </span>
      ),
    },
    {
      title: 'PnL %',
      dataIndex: 'pnlPercent',
      key: 'pnlPercent',
      render: (value) => (
        <span style={{ color: value >= 0 ? 'green' : 'red' }}>
          {value?.toFixed(2) || '0.00'}%
        </span>
      ),
    },
    {
      title: 'AI Direction',
      dataIndex: 'aiDirection',
      key: 'aiDirection',
      render: (dir) => dir && <Tag>{dir}</Tag>,
    },
    {
      title: 'AI Correct',
      key: 'aiCorrect',
      render: (_, record) => {
        if (!record.aiDirection || record.aiDirection === 'NO_TRADE') {
          return '-';
        }
        const isCorrect = 
          (record.aiDirection === 'LONG' && record.pnl > 0) ||
          (record.aiDirection === 'SHORT' && record.pnl > 0);
        return <Tag color={isCorrect ? 'green' : 'red'}>{isCorrect ? 'Yes' : 'No'}</Tag>;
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

