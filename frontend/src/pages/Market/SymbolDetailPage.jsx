import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Card, Button, Select, Space, Alert, Switch } from 'antd';
import { aiApi } from '../../api/aiApi';
import { strategyApi } from '../../api/strategyApi';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import CandlestickChart from '../../components/charts/CandlestickChart';
import AiSignalBadge from '../../components/trading/AiSignalBadge';
import { useRealtimeMarketData } from '../../hooks/useRealtimeMarketData';
import { useAiNotifications } from '../../hooks/useAiNotifications';
import { useAuth } from '../../context/AuthContext';

const SymbolDetailPage = () => {
  const { symbol } = useParams();
  const { user } = useAuth();
  const [timeframe, setTimeframe] = useState('5m');
  const [realtimeEnabled, setRealtimeEnabled] = useState(true);
  const [strategies, setStrategies] = useState([]);
  const [selectedStrategy, setSelectedStrategy] = useState(null);
  const [aiSignal, setAiSignal] = useState(null);
  const [loadingSignal, setLoadingSignal] = useState(false);
  const [autoSignal, setAutoSignal] = useState(false);

  // Clear aiSignal khi user logout hoặc không có user
  useEffect(() => {
    if (!user) {
      setAiSignal(null);
      setAutoSignal(false);
      setSelectedStrategy(null);
    }
  }, [user]);

  // Clear aiSignal khi component mount nếu user chưa đăng nhập
  useEffect(() => {
    if (!user) {
      setAiSignal(null);
    }
  }, []); // Chỉ chạy một lần khi mount

  // Helper function để set aiSignal an toàn
  const setAiSignalSafe = (value) => {
    // Nếu null hoặc undefined, set null
    if (!value) {
      setAiSignal(null);
      return;
    }
    
    // Không cho phép string
    if (typeof value === 'string') {
      console.warn('Cannot set aiSignal to string');
      setAiSignal(null);
      return;
    }
    
    // Phải là object hợp lệ
    if (typeof value !== 'object' || Array.isArray(value) || value === null) {
      console.warn('aiSignal must be a valid object');
      setAiSignal(null);
      return;
    }
    
    // Kiểm tra không chứa HTML
    try {
      const str = JSON.stringify(value);
      if (
        str.includes('<html') || 
        str.includes('<!DOCTYPE') || 
        str.includes('<body') ||
        str.includes('<div') ||
        str.length > 10000
      ) {
        console.warn('aiSignal contains HTML, rejecting');
        setAiSignal(null);
        return;
      }
      
      // Validate properties
      if (
        !value.suggestedDirection ||
        typeof value.confidence !== 'number' ||
        typeof value.suggestedTpPercent !== 'number' ||
        typeof value.suggestedSlPercent !== 'number'
      ) {
        console.warn('aiSignal missing required properties');
        setAiSignal(null);
        return;
      }
      
      // Nếu pass tất cả validation, mới set
      setAiSignal(value);
    } catch (e) {
      console.warn('Cannot validate aiSignal:', e);
      setAiSignal(null);
    }
  };

  // Validate và clear aiSignal nếu không hợp lệ
  useEffect(() => {
    if (aiSignal) {
      // Kiểm tra nếu aiSignal là HTML hoặc không hợp lệ
      if (typeof aiSignal === 'string' && (aiSignal.includes('<') || aiSignal.includes('html'))) {
        console.warn('Clearing invalid aiSignal (HTML detected)');
        setAiSignal(null);
        return;
      }
      
      // Kiểm tra nếu aiSignal là object nhưng không có properties hợp lệ
      if (typeof aiSignal === 'object' && aiSignal !== null) {
        try {
          const str = JSON.stringify(aiSignal);
          if (str.includes('<html') || str.includes('<!DOCTYPE') || str.length > 10000) {
            console.warn('Clearing invalid aiSignal (contains HTML or too large)');
            setAiSignal(null);
          }
        } catch (e) {
          console.warn('Clearing invalid aiSignal (cannot stringify)');
          setAiSignal(null);
        }
      }
    }
  }, [aiSignal]);

  // Realtime market data hook
  const { klines, ticker, loading } = useRealtimeMarketData(
    symbol,
    timeframe,
    realtimeEnabled
  );

  // AI notifications - chỉ chạy nếu user đã đăng nhập và aiSignal hợp lệ
  // Kiểm tra KỸ LƯỠNG trước khi truyền vào hook để tránh lỗi "Unexpected token '<'"
  const validAiSignal = React.useMemo(() => {
    // Không có user hoặc aiSignal → return null
    if (!user || !aiSignal) {
      return null;
    }
    
    // Không phải object → return null
    if (typeof aiSignal !== 'object' || Array.isArray(aiSignal) || aiSignal === null) {
      return null;
    }
    
    // Kiểm tra không chứa HTML - QUAN TRỌNG
    try {
      const str = JSON.stringify(aiSignal);
      
      // Kiểm tra HTML
      if (
        str.includes('<') || 
        str.includes('html') || 
        str.includes('DOCTYPE') ||
        str.includes('<body') ||
        str.includes('<div') ||
        str.length > 10000
      ) {
        console.warn('SymbolDetailPage: HTML detected in aiSignal, not passing to hook');
        return null;
      }
      
      // Kiểm tra có properties hợp lệ
      if (
        !aiSignal.suggestedDirection ||
        typeof aiSignal.confidence !== 'number' ||
        typeof aiSignal.suggestedTpPercent !== 'number' ||
        typeof aiSignal.suggestedSlPercent !== 'number' ||
        isNaN(aiSignal.confidence) ||
        isNaN(aiSignal.suggestedTpPercent) ||
        isNaN(aiSignal.suggestedSlPercent)
      ) {
        return null;
      }
      
      // Kiểm tra từng property không chứa HTML
      const props = ['suggestedDirection', 'suggestedTpPercent', 'suggestedSlPercent'];
      for (const prop of props) {
        if (aiSignal[prop] && typeof aiSignal[prop] === 'string') {
          if (aiSignal[prop].includes('<') || aiSignal[prop].includes('html')) {
            console.warn(`SymbolDetailPage: HTML detected in property ${prop}`);
            return null;
          }
        }
      }
      
      return aiSignal;
    } catch (e) {
      console.warn('SymbolDetailPage: Cannot validate aiSignal:', e);
      return null;
    }
  }, [user, aiSignal]);
  
  // CHỈ gọi hook nếu validAiSignal không null
  useAiNotifications(validAiSignal, symbol || '');

  useEffect(() => {
    loadStrategies();
  }, [symbol]);

  // Auto get signal khi có strategy và realtime enabled
  useEffect(() => {
    if (autoSignal && selectedStrategy && realtimeEnabled && klines.length > 0) {
      // Get signal ngay lập tức
      handleGetAiSignal();
      
      const interval = setInterval(() => {
        handleGetAiSignal();
      }, 30000); // Mỗi 30 giây

      return () => clearInterval(interval);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoSignal, selectedStrategy, realtimeEnabled, klines.length]);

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
    if (!selectedStrategy || !user) {
      return;
    }
    setLoadingSignal(true);
    try {
      const res = await aiApi.getSimpleSignal(selectedStrategy, symbol, timeframe);
      
      // Kiểm tra response không phải HTML
      if (typeof res === 'string' && (res.includes('<') || res.includes('html'))) {
        console.error('Received HTML instead of JSON, user may be logged out');
        setAiSignal(null);
        return;
      }
      
      // axiosClient đã return response.data, nên res là data object
      // Validate response data trước khi set
      if (res && res.success && res.data) {
        const data = res.data;
        
        // Kiểm tra data là object hợp lệ
        if (typeof data === 'object' && !Array.isArray(data) && data !== null) {
          // Kiểm tra không phải HTML string
          try {
            const dataStr = JSON.stringify(data);
            if (dataStr.includes('<') || dataStr.includes('html') || dataStr.includes('DOCTYPE')) {
              console.error('Invalid AI signal response: HTML detected in data');
              setAiSignal(null);
              return;
            }
            
            // Validate các properties cần thiết
            if (
              data.suggestedDirection &&
              typeof data.confidence === 'number' &&
              typeof data.suggestedTpPercent === 'number' &&
              typeof data.suggestedSlPercent === 'number'
            ) {
              setAiSignalSafe(data);
            } else {
              console.error('Invalid AI signal: missing required properties');
              setAiSignal(null);
            }
          } catch (e) {
            console.error('Cannot parse AI signal data:', e);
            setAiSignal(null);
          }
        } else {
          console.error('Invalid AI signal response format: not an object');
          setAiSignal(null);
        }
      } else if (res && typeof res === 'object' && res.data && typeof res.data === 'object') {
        // Fallback: nếu res.data tồn tại trực tiếp
        const data = res.data;
        if (typeof data === 'string' && data.includes('<')) {
          setAiSignal(null);
          return;
        }
        setAiSignalSafe(data);
      } else {
        console.error('Invalid AI signal response format');
        setAiSignal(null);
      }
    } catch (error) {
      console.error('Error getting AI signal:', error);
      setAiSignal(null);
      // Nếu là 401 hoặc HTML error, đã được xử lý bởi axios interceptor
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
      
      <Space style={{ marginBottom: 16 }} wrap>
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
        
        <Space>
          <span>Realtime:</span>
          <Switch checked={realtimeEnabled} onChange={setRealtimeEnabled} />
        </Space>
        
        <Space>
          <span>Auto Signal:</span>
          <Switch checked={autoSignal} onChange={setAutoSignal} disabled={!selectedStrategy} />
        </Space>
      </Space>

      {ticker && (
        <Card style={{ marginBottom: 16 }}>
          <h2 style={{ margin: 0 }}>
            Current Price: ${ticker.price.toFixed(2)}
            {realtimeEnabled && <span style={{ marginLeft: 10, fontSize: '14px', color: '#52c41a' }}>● Live</span>}
          </h2>
        </Card>
      )}

      {aiSignal && (
        <Card style={{ marginBottom: 16 }}>
          <h3>AI Signal</h3>
          <AiSignalBadge signal={aiSignal} />
          <div style={{ marginTop: 16 }}>
            <p><strong>Confidence:</strong> {(aiSignal.confidence * 100).toFixed(2)}%</p>
            <p><strong>Suggested TP:</strong> {aiSignal.suggestedTpPercent.toFixed(2)}%</p>
            <p><strong>Suggested SL:</strong> {aiSignal.suggestedSlPercent.toFixed(2)}%</p>
            {aiSignal.confidence < 0.6 && (
              <Alert
                message="Low Confidence"
                description="AI confidence is below 60%. Consider waiting for a better signal."
                type="warning"
                style={{ marginTop: 10 }}
              />
            )}
          </div>
        </Card>
      )}

      <Card title="Candlestick Chart (Realtime)">
        {klines.length > 0 ? (
          <CandlestickChart
            data={klines}
            timeframe={timeframe}
            symbol={symbol}
          />
        ) : (
          <LoadingSpinner />
        )}
      </Card>
    </div>
  );
};

export default SymbolDetailPage;

