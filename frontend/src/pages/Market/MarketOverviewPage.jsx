import { useEffect, useState } from 'react';
import { Table, Input, Button, Space } from 'antd';
import { useNavigate } from 'react-router-dom';
import { marketApi } from '../../api/marketApi';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const MarketOverviewPage = () => {
  const [symbols, setSymbols] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    loadSymbols();
  }, []);

  const loadSymbols = async () => {
    try {
      const res = await marketApi.getSymbols('DEMO');
      setSymbols(res.data);
    } catch (error) {
      console.error('Error loading symbols:', error);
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
      title: 'Base Asset',
      dataIndex: 'baseAsset',
      key: 'baseAsset',
    },
    {
      title: 'Quote Asset',
      dataIndex: 'quoteAsset',
      key: 'quoteAsset',
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Button onClick={() => navigate(`/market/${record.symbol}`)}>
          View Details
        </Button>
      ),
    },
  ];

  const filteredSymbols = symbols.filter((s) =>
    s.symbol.toLowerCase().includes(searchText.toLowerCase())
  );

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div>
      <h1>Market Overview</h1>
      <Space style={{ marginBottom: 16 }}>
        <Input
          placeholder="Search symbol..."
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          style={{ width: 300 }}
        />
      </Space>
      <Table
        dataSource={filteredSymbols}
        columns={columns}
        rowKey="symbol"
        pagination={{ pageSize: 20 }}
      />
    </div>
  );
};

export default MarketOverviewPage;

