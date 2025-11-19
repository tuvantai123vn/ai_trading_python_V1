import { useState, useEffect } from 'react';
import { Form, Select, InputNumber, Button, Card, Alert, Space } from 'antd';
import { tradeApi } from '../../api/tradeApi';
import { strategyApi } from '../../api/strategyApi';
import { accountApi } from '../../api/accountApi';
import { marketApi } from '../../api/marketApi';
import { aiApi } from '../../api/aiApi';
import AiSignalBadge from '../../components/trading/AiSignalBadge';
import { message } from 'antd';
import { useNavigate } from 'react-router-dom';

const NewOrderPage = () => {
  const [form] = Form.useForm();
  const [strategies, setStrategies] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [symbols, setSymbols] = useState([]);
  const [aiSignal, setAiSignal] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [strategiesRes, accountsRes, symbolsRes] = await Promise.all([
        strategyApi.getStrategies(),
        accountApi.getAccounts(),
        marketApi.getSymbols(),
      ]);
      setStrategies(strategiesRes.data);
      setAccounts(accountsRes.data);
      setSymbols(symbolsRes.data.slice(0, 50)); // Limit to first 50
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const handleGetAiSignal = async () => {
    const values = form.getFieldsValue();
    if (!values.strategyId || !values.symbol) {
      message.warning('Please select strategy and symbol first');
      return;
    }
    try {
      const res = await aiApi.getSimpleSignal(values.strategyId, values.symbol);
      setAiSignal(res.data);
    } catch (error) {
      message.error('Failed to get AI signal');
    }
  };

  const onFinish = async (values) => {
    setLoading(true);
    try {
      const res = await tradeApi.openTrade(values);
      if (res.warning) {
        message.warning(res.warning);
      }
      message.success('Trade opened successfully');
      navigate('/trading/open');
    } catch (error) {
      message.error(error.message || 'Failed to open trade');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1>New Order</h1>
      
      <Form form={form} onFinish={onFinish} layout="vertical">
        <Card title="Order Details" style={{ marginBottom: 16 }}>
          <Form.Item
            name="strategyId"
            label="Strategy"
            rules={[{ required: true }]}
          >
            <Select placeholder="Select strategy">
              {strategies.map((s) => (
                <Select.Option key={s._id} value={s._id}>
                  {s.name}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="exchangeAccountId"
            label="Account"
            rules={[{ required: true }]}
          >
            <Select placeholder="Select account">
              {accounts.map((a) => (
                <Select.Option key={a._id} value={a._id}>
                  {a.type} - {a.type === 'DEMO' ? `$${a.balanceDemo.toFixed(2)}` : 'LIVE'}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="symbol"
            label="Symbol"
            rules={[{ required: true }]}
          >
            <Select
              placeholder="Select symbol"
              showSearch
              filterOption={(input, option) =>
                option.children.toLowerCase().indexOf(input.toLowerCase()) >= 0
              }
            >
              {symbols.map((s) => (
                <Select.Option key={s.symbol} value={s.symbol}>
                  {s.symbol}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="side"
            label="Side"
            rules={[{ required: true }]}
          >
            <Select>
              <Select.Option value="LONG">LONG</Select.Option>
              <Select.Option value="SHORT">SHORT</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="mode"
            label="Mode"
            rules={[{ required: true }]}
          >
            <Select>
              <Select.Option value="DEMO">DEMO</Select.Option>
              <Select.Option value="LIVE">LIVE (CẢNH BÁO: Tiền thật)</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item>
            <Button type="default" onClick={handleGetAiSignal}>
              Get AI Signal
            </Button>
          </Form.Item>
        </Card>

        {aiSignal && (
          <Card title="AI Signal" style={{ marginBottom: 16 }}>
            <AiSignalBadge signal={aiSignal} />
            <div style={{ marginTop: 16 }}>
              <p>Confidence: {(aiSignal.confidence * 100).toFixed(2)}%</p>
              <p>Suggested TP: {aiSignal.suggestedTpPercent.toFixed(2)}%</p>
              <p>Suggested SL: {aiSignal.suggestedSlPercent.toFixed(2)}%</p>
              {form.getFieldValue('side') && 
               aiSignal.suggestedDirection !== form.getFieldValue('side') && 
               aiSignal.suggestedDirection !== 'NO_TRADE' && (
                <Alert
                  message="Warning: AI suggests different direction"
                  description={`AI suggests ${aiSignal.suggestedDirection} but you selected ${form.getFieldValue('side')}`}
                  type="warning"
                  style={{ marginTop: 16 }}
                />
              )}
            </div>
          </Card>
        )}

        <Space>
          <Button type="primary" htmlType="submit" loading={loading}>
            Open Trade
          </Button>
          <Button onClick={() => navigate('/trading/open')}>Cancel</Button>
        </Space>
      </Form>
    </div>
  );
};

export default NewOrderPage;

