import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Form, Input, InputNumber, Button, Card, Space, message } from 'antd';
import { strategyApi } from '../../api/strategyApi';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const StrategyDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [strategy, setStrategy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [simulation, setSimulation] = useState(null);
  const [form] = Form.useForm();

  useEffect(() => {
    if (id !== 'new') {
      loadStrategy();
    } else {
      setLoading(false);
    }
  }, [id]);

  const loadStrategy = async () => {
    try {
      const res = await strategyApi.getStrategy(id);
      setStrategy(res.data);
      form.setFieldsValue(res.data);
    } catch (error) {
      console.error('Error loading strategy:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (values) => {
    try {
      if (id === 'new') {
        await strategyApi.createStrategy(values);
        message.success('Strategy created');
      } else {
        await strategyApi.updateStrategy(id, values);
        message.success('Strategy updated');
      }
      navigate('/strategies');
    } catch (error) {
      message.error('Failed to save strategy');
    }
  };

  const handleSimulate = async () => {
    if (!strategy) return;
    try {
      const res = await strategyApi.simulateCompound(strategy._id, 100, 0.6);
      setSimulation(res.data);
    } catch (error) {
      message.error('Failed to simulate');
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  const chartData = simulation?.trades?.map((t) => ({
    trade: t.tradeNumber,
    capital: t.capitalAfter,
  })) || [];

  return (
    <div>
      <h1>{id === 'new' ? 'New Strategy' : strategy?.name}</h1>
      <Form form={form} onFinish={handleSubmit} layout="vertical">
        <Card title="Basic Settings" style={{ marginBottom: 16 }}>
          <Form.Item name="name" label="Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="description" label="Description">
            <Input.TextArea />
          </Form.Item>
          <Form.Item
            name="initialCapital"
            label="Initial Capital"
            rules={[{ required: true }]}
          >
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
        </Card>

        <Card title="Risk Management" style={{ marginBottom: 16 }}>
          <Form.Item
            name="riskPerTradePercent"
            label="Risk Per Trade (%)"
            rules={[{ required: true }]}
          >
            <InputNumber min={0} max={100} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="tpPercent"
            label="Take Profit (%)"
            rules={[{ required: true }]}
          >
            <InputNumber min={0} max={100} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="slPercent"
            label="Stop Loss (%)"
            rules={[{ required: true }]}
          >
            <InputNumber min={0} max={100} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="leverage"
            label="Leverage"
            rules={[{ required: true }]}
          >
            <InputNumber min={1} max={125} style={{ width: '100%' }} />
          </Form.Item>
        </Card>

        <Card title="AI Configuration" style={{ marginBottom: 16 }}>
          <Form.Item
            name="minConfidenceToTrade"
            label="Min Confidence to Trade"
            rules={[{ required: true }]}
          >
            <InputNumber min={0} max={1} step={0.1} style={{ width: '100%' }} />
          </Form.Item>
          <p style={{ color: '#999' }}>
            Note: AI is always enabled for all strategies (AI-FIRST approach)
          </p>
        </Card>

        <Space>
          <Button type="primary" htmlType="submit">
            Save
          </Button>
          <Button onClick={() => navigate('/strategies')}>Cancel</Button>
          {strategy && (
            <Button onClick={handleSimulate}>Simulate Compound</Button>
          )}
        </Space>
      </Form>

      {simulation && (
        <Card title="Simulation Results" style={{ marginTop: 24 }}>
          <p>Initial Capital: ${simulation.initialCapital.toFixed(2)}</p>
          <p>Final Capital: ${simulation.finalCapital.toFixed(2)}</p>
          <p>Total Return: {simulation.totalReturnPercent.toFixed(2)}%</p>
          <p>Win Rate: {(simulation.winRate * 100).toFixed(2)}%</p>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="trade" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="capital" stroke="#8884d8" name="Capital" />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      )}
    </div>
  );
};

export default StrategyDetailPage;

