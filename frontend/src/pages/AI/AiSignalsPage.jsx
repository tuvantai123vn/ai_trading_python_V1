import { useState, useEffect } from 'react';
import { Card, Select, Button, Space } from 'antd';
import { aiApi } from '../../api/aiApi';
import { strategyApi } from '../../api/strategyApi';
import { marketApi } from '../../api/marketApi';
import AiSignalBadge from '../../components/trading/AiSignalBadge';
import { message } from 'antd';

const AiSignalsPage = () => {
  const [strategies, setStrategies] = useState([]);
  const [symbols, setSymbols] = useState([]);
  const [selectedStrategy, setSelectedStrategy] = useState(null);
  const [selectedSymbol, setSelectedSymbol] = useState(null);
  const [timeframe, setTimeframe] = useState('5m');
  const [signal, setSignal] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [strategiesRes, symbolsRes] = await Promise.all([
        strategyApi.getStrategies(),
        marketApi.getSymbols(),
      ]);
      setStrategies(strategiesRes.data);
      setSymbols(symbolsRes.data.slice(0, 50));
      if (strategiesRes.data.length > 0) {
        setSelectedStrategy(strategiesRes.data[0]._id);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const handleGetSignal = async () => {
    if (!selectedStrategy || !selectedSymbol) {
      message.warning('Please select strategy and symbol');
      return;
    }
    setLoading(true);
    try {
      const res = await aiApi.getSimpleSignal(selectedStrategy, selectedSymbol, timeframe);
      setSignal(res.data);
    } catch (error) {
      message.error('Failed to get signal');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1>AI Signals</h1>
      <Card>
        <Space direction="vertical" style={{ width: '100%' }}>
          <Select
            value={selectedStrategy}
            onChange={setSelectedStrategy}
            style={{ width: 200 }}
            placeholder="Select Strategy"
          >
            {strategies.map((s) => (
              <Select.Option key={s._id} value={s._id}>
                {s.name}
              </Select.Option>
            ))}
          </Select>

          <Select
            value={selectedSymbol}
            onChange={setSelectedSymbol}
            style={{ width: 200 }}
            placeholder="Select Symbol"
            showSearch
          >
            {symbols.map((s) => (
              <Select.Option key={s.symbol} value={s.symbol}>
                {s.symbol}
              </Select.Option>
            ))}
          </Select>

          <Select
            value={timeframe}
            onChange={setTimeframe}
            style={{ width: 120 }}
          >
            <Select.Option value="1m">1m</Select.Option>
            <Select.Option value="3m">3m</Select.Option>
            <Select.Option value="5m">5m</Select.Option>
            <Select.Option value="15m">15m</Select.Option>
            <Select.Option value="1h">1h</Select.Option>
          </Select>

          <Button type="primary" onClick={handleGetSignal} loading={loading}>
            Get AI Signal
          </Button>
        </Space>

        {signal && (
          <div style={{ marginTop: 24 }}>
            <h3>Signal Result</h3>
            <AiSignalBadge signal={signal} />
            <div style={{ marginTop: 16 }}>
              <p>Confidence: {(signal.confidence * 100).toFixed(2)}%</p>
              <p>Suggested TP: {signal.suggestedTpPercent.toFixed(2)}%</p>
              <p>Suggested SL: {signal.suggestedSlPercent.toFixed(2)}%</p>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};

export default AiSignalsPage;

