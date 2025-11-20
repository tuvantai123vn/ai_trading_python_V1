import { useEffect, useState } from 'react';
import { Table, Button, Space, Popconfirm, Tag } from 'antd';
import { tradeApi } from '../../api/tradeApi';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { message } from 'antd';
import AiSignalBadge from '../../components/trading/AiSignalBadge';

const OpenPositionsPage = () => {
  const [trades, setTrades] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTrades();
  }, []);

  const loadTrades = async () => {
    try {
      const res = await tradeApi.getOpenTrades();
      setTrades(res.data);
    } catch (error) {
      console.error('Error loading trades:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = async (id) => {
    try {
      await tradeApi.closeTrade(id);
      message.success('Trade closed');
      loadTrades();
    } catch (error) {
      message.error('Failed to close trade');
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
      title: 'TP Price',
      dataIndex: 'tpPrice',
      key: 'tpPrice',
      render: (value) => value ? `$${value.toFixed(2)}` : '-',
    },
    {
      title: 'SL Price',
      dataIndex: 'slPrice',
      key: 'slPrice',
      render: (value) => value ? `$${value.toFixed(2)}` : '-',
    },
    {
      title: 'Quantity',
      dataIndex: 'qty',
      key: 'qty',
      render: (value) => value?.toFixed(4) || '0',
    },
    {
      title: 'Leverage',
      dataIndex: 'leverage',
      key: 'leverage',
      render: (value) => `${value}x`,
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
      title: 'Open Time',
      dataIndex: 'openTime',
      key: 'openTime',
      render: (time) => time ? new Date(time).toLocaleString() : '-',
    },
    {
      title: 'Mode',
      dataIndex: 'mode',
      key: 'mode',
      render: (mode) => (
        <Tag color={mode === 'LIVE' ? 'red' : 'blue'}>{mode}</Tag>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Popconfirm
          title="Are you sure you want to close this trade?"
          onConfirm={() => handleClose(record._id)}
        >
          <Button danger>Close</Button>
        </Popconfirm>
      ),
    },
  ];

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div>
      <h1>Open Positions</h1>
      <Table
        dataSource={trades}
        columns={columns}
        rowKey="_id"
      />
    </div>
  );
};

export default OpenPositionsPage;

