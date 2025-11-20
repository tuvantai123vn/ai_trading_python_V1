import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Form, Input, InputNumber, Button, Card, Space, message, Switch, Select, Alert } from 'antd';
import { strategyApi } from '../../api/strategyApi';
import { accountApi } from '../../api/accountApi';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const StrategyDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [strategy, setStrategy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [simulation, setSimulation] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [form] = Form.useForm();

  useEffect(() => {
    if (id !== 'new') {
      loadStrategy();
    } else {
      setLoading(false);
    }
    loadAccounts();
  }, [id]);

  const loadStrategy = async () => {
    try {
      const res = await strategyApi.getStrategy(id);
      setStrategy(res.data);
      form.setFieldsValue({
        ...res.data,
        autoTradingAccountId: res.data.autoTradingAccountId,
        autoTradingSymbol: res.data.autoTradingSymbol,
        autoTradingTimeframe: res.data.autoTradingTimeframe || '5m',
      });
    } catch (error) {
      console.error('Error loading strategy:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const loadAccounts = async () => {
    try {
      const res = await accountApi.getAccounts();
      setAccounts(res.data || []);
    } catch (error) {
      console.error('Error loading accounts:', error);
    }
  };
  
  const handleToggleAutoTrading = async (enabled) => {
    try {
      const accountId = form.getFieldValue('autoTradingAccountId');
      if (enabled && !accountId) {
        message.error('Please select an account first');
        return;
      }
      
      await strategyApi.toggleAutoTrading(id, {
        enabled,
        accountId,
        symbol: form.getFieldValue('autoTradingSymbol'),
        timeframe: form.getFieldValue('autoTradingTimeframe') || '5m',
      });
      
      const res = await strategyApi.getStrategy(id);
      setStrategy(res.data);
      message.success(enabled ? 'Auto trading enabled' : 'Auto trading disabled');
    } catch (error) {
      message.error('Failed to toggle auto trading');
    }
  };
  
  const handlePauseResume = async (paused) => {
    try {
      await strategyApi.pauseResume(id, paused);
      const res = await strategyApi.getStrategy(id);
      setStrategy(res.data);
      message.success(paused ? 'Auto trading paused' : 'Auto trading resumed');
    } catch (error) {
      message.error('Failed to pause/resume');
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

        {strategy && id !== 'new' && (
          <Card title="Auto Trading" style={{ marginBottom: 16 }}>
            <Alert
              message="Auto Trading"
              description="Khi bật, hệ thống sẽ tự động đặt lệnh dựa trên AI signal với confidence cao. Lệnh sẽ tự động đóng khi đạt TP/SL."
              type="info"
              style={{ marginBottom: 16 }}
            />
            
            <Space direction="vertical" style={{ width: '100%' }}>
              <div>
                <span style={{ marginRight: 16 }}>Enable Auto Trading:</span>
                <Switch
                  checked={strategy.autoTradingEnabled}
                  onChange={handleToggleAutoTrading}
                  disabled={strategy.paused}
                />
              </div>
              
              {strategy.autoTradingEnabled && (
                <>
                  <div>
                    <span style={{ marginRight: 16 }}>Paused:</span>
                    <Switch
                      checked={strategy.paused}
                      onChange={handlePauseResume}
                    />
                  </div>
                  
                  <Form.Item
                    name="autoTradingAccountId"
                    label="Trading Account"
                  >
                    <Select
                      placeholder="Select account"
                      value={form.getFieldValue('autoTradingAccountId') || strategy.autoTradingAccountId}
                      onChange={(value) => {
                        form.setFieldsValue({ autoTradingAccountId: value });
                        if (strategy.autoTradingEnabled) {
                          handleToggleAutoTrading(true);
                        }
                      }}
                    >
                      {accounts.map(acc => (
                        <Select.Option key={acc._id} value={acc._id}>
                          {acc.name} ({acc.mode})
                        </Select.Option>
                      ))}
                    </Select>
                  </Form.Item>
                  
                  <Form.Item
                    name="autoTradingSymbol"
                    label="Symbol (leave empty to trade all)"
                  >
                    <Select
                      placeholder="Select symbol or leave empty"
                      allowClear
                      value={form.getFieldValue('autoTradingSymbol') || strategy.autoTradingSymbol}
                      onChange={(value) => {
                        form.setFieldsValue({ autoTradingSymbol: value });
                        if (strategy.autoTradingEnabled) {
                          handleToggleAutoTrading(true);
                        }
                      }}
                    >
                      {strategy.symbolList?.map(symbol => (
                        <Select.Option key={symbol} value={symbol}>
                          {symbol}
                        </Select.Option>
                      ))}
                    </Select>
                  </Form.Item>
                  
                  <Form.Item
                    name="autoTradingTimeframe"
                    label="Timeframe"
                  >
                    <Select
                      value={form.getFieldValue('autoTradingTimeframe') || strategy.autoTradingTimeframe || '5m'}
                      onChange={(value) => {
                        form.setFieldsValue({ autoTradingTimeframe: value });
                        if (strategy.autoTradingEnabled) {
                          handleToggleAutoTrading(true);
                        }
                      }}
                    >
                      <Select.Option value="1m">1m</Select.Option>
                      <Select.Option value="3m">3m</Select.Option>
                      <Select.Option value="5m">5m</Select.Option>
                      <Select.Option value="15m">15m</Select.Option>
                      <Select.Option value="1h">1h</Select.Option>
                    </Select>
                  </Form.Item>
                </>
              )}
            </Space>
          </Card>
        )}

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

