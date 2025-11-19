import { useEffect, useState } from 'react';
import { Card, Select, Space, Row, Col } from 'antd';
import { aiApi } from '../../api/aiApi';
import { strategyApi } from '../../api/strategyApi';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const AiMetricsPage = () => {
  const [strategies, setStrategies] = useState([]);
  const [selectedStrategy, setSelectedStrategy] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStrategies();
  }, []);

  useEffect(() => {
    if (selectedStrategy) {
      loadMetrics();
    }
  }, [selectedStrategy]);

  const loadStrategies = async () => {
    try {
      const res = await strategyApi.getStrategies();
      setStrategies(res.data);
      if (res.data.length > 0) {
        setSelectedStrategy(res.data[0]._id);
      }
    } catch (error) {
      console.error('Error loading strategies:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMetrics = async () => {
    try {
      const res = await aiApi.getMetrics(selectedStrategy, 'all');
      setMetrics(res.data);
    } catch (error) {
      console.error('Error loading metrics:', error);
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div>
      <h1>AI Metrics</h1>
      <Space style={{ marginBottom: 16 }}>
        <Select
          value={selectedStrategy}
          onChange={setSelectedStrategy}
          style={{ width: 200 }}
        >
          {strategies.map((s) => (
            <Select.Option key={s._id} value={s._id}>
              {s.name}
            </Select.Option>
          ))}
        </Select>
      </Space>

      {metrics && (
        <Row gutter={16}>
          <Col span={8}>
            <Card>
              <h3>Accuracy</h3>
              <p>{(metrics.accuracy * 100).toFixed(2)}%</p>
            </Card>
          </Col>
          <Col span={8}>
            <Card>
              <h3>Win Rate</h3>
              <p>{(metrics.winRate * 100).toFixed(2)}%</p>
            </Card>
          </Col>
          <Col span={8}>
            <Card>
              <h3>Total Trades</h3>
              <p>{metrics.totalTrades}</p>
            </Card>
          </Col>
        </Row>
      )}
    </div>
  );
};

export default AiMetricsPage;

