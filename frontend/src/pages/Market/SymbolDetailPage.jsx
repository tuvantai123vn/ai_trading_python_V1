import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Card, Button, Select, Space, Alert } from 'antd';
import { marketApi } from '../../api/marketApi';
import { aiApi } from '../../api/aiApi';
import { strategyApi } from '../../api/strategyApi';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PriceChart from '../../components/charts/PriceChart';
import AiSignalBadge from '../../components/trading/AiSignalBadge';

const SymbolDetailPage = () => {
  const { symbol } = useParams();
  const [klines, setKlines] = useState([]);
  const [ticker, setTicker] = useState(null);
  const [timeframe, setTimeframe] = useState('15m');
  const [loading, setLoading] = useState(true);
  const [strategies, setStrategies] = useState([]);
  const [selectedStrategy, setSelectedStrategy] = useState(null);
  const [aiSignal, setAiSignal] = useState(null);
  const [loadingSignal, setLoadingSignal] = useState(false);

  useEffect(() => {
    loadData();
    loadStrategies();
  }, [symbol, timeframe]);

  const loadData = async () => {
    try {
      const [klinesRes, tickerRes] = await Promise.all([
        marketApi.getKlines(symbol, timeframe, 500),
        marketApi.getTicker(symbol),
      ]);
      setKlines(klinesRes.data);
      setTicker(tickerRes.data);
    } catch (error) {
      console.error('Error loading market data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadStrategies = async () => {
    try {
      const res = await strategyApi.getStrategies();
      setStrategies(res.data);
      if (res.data.length > 0) {
        setSelectedStrategy(res.data[0]._id);
      }
    } catch (error) {
      console.error('Error loading strategies:', error);
    }
  };

  const handleGetAiSignal = async () => {
    if (!selectedStrategy) {
      return;
    }
    setLoadingSignal(true);
    try {
      const res = await aiApi.getSimpleSignal(selectedStrategy, symbol, timeframe);
      setAiSignal(res.data);
    } catch (error) {
      console.error('Error getting AI signal:', error);
    } finally {
      setLoadingSignal(false);
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div>
      <h1>{symbol}</h1>
      <Space style={{ marginBottom: 16 }}>
        <Select
          value={timeframe}
          onChange={setTimeframe}
          style={{ width: 120 }}
        >
          <Select.Option value="15m">15m</Select.Option>
          <Select.Option value="1h">1h</Select.Option>
          <Select.Option value="4h">4h</Select.Option>
          <Select.Option value="1d">1d</Select.Option>
        </Select>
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
        <Button type="primary" onClick={handleGetAiSignal} loading={loadingSignal}>
          Get AI Signal
        </Button>
      </Space>

      {ticker && (
        <Card style={{ marginBottom: 16 }}>
          <h2>Current Price: ${ticker.price.toFixed(2)}</h2>
        </Card>
      )}

      {aiSignal && (
        <Card style={{ marginBottom: 16 }}>
          <h3>AI Signal</h3>
          <AiSignalBadge signal={aiSignal} />
          <div style={{ marginTop: 16 }}>
            <p>Confidence: {(aiSignal.confidence * 100).toFixed(2)}%</p>
            <p>Suggested TP: {aiSignal.suggestedTpPercent.toFixed(2)}%</p>
            <p>Suggested SL: {aiSignal.suggestedSlPercent.toFixed(2)}%</p>
          </div>
        </Card>
      )}

      <Card>
        <PriceChart data={klines} />
      </Card>
    </div>
  );
};

export default SymbolDetailPage;

