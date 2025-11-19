import { useEffect, useState } from 'react';
import { Table, Button, Space, Popconfirm } from 'antd';
import { useNavigate } from 'react-router-dom';
import { PlusOutlined } from '@ant-design/icons';
import { strategyApi } from '../../api/strategyApi';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { message } from 'antd';

const StrategyListPage = () => {
  const [strategies, setStrategies] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadStrategies();
  }, []);

  const loadStrategies = async () => {
    try {
      const res = await strategyApi.getStrategies();
      setStrategies(res.data);
    } catch (error) {
      console.error('Error loading strategies:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await strategyApi.deleteStrategy(id);
      message.success('Strategy deleted');
      loadStrategies();
    } catch (error) {
      message.error('Failed to delete strategy');
    }
  };

  const columns = [
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: 'Initial Capital',
      dataIndex: 'initialCapital',
      key: 'initialCapital',
      render: (value) => `$${value.toFixed(2)}`,
    },
    {
      title: 'Risk %',
      dataIndex: 'riskPerTradePercent',
      key: 'riskPerTradePercent',
      render: (value) => `${value}%`,
    },
    {
      title: 'TP %',
      dataIndex: 'tpPercent',
      key: 'tpPercent',
      render: (value) => `${value}%`,
    },
    {
      title: 'SL %',
      dataIndex: 'slPercent',
      key: 'slPercent',
      render: (value) => `${value}%`,
    },
    {
      title: 'Leverage',
      dataIndex: 'leverage',
      key: 'leverage',
    },
    {
      title: 'AI Enabled',
      dataIndex: 'aiEnabled',
      key: 'aiEnabled',
      render: (value) => (value ? 'Yes' : 'No'),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Space>
          <Button onClick={() => navigate(`/strategies/${record._id}`)}>
            View
          </Button>
          <Popconfirm
            title="Are you sure?"
            onConfirm={() => handleDelete(record._id)}
          >
            <Button danger>Delete</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <h1>Strategies</h1>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => navigate('/strategies/new')}
        >
          New Strategy
        </Button>
      </div>
      <Table
        dataSource={strategies}
        columns={columns}
        rowKey="_id"
      />
    </div>
  );
};

export default StrategyListPage;

