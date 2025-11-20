import React, { useState, useEffect, useMemo } from 'react';
import { Select, Card, Space, Table, Tag, Statistic, Row, Col, Button, Switch, message, Radio, Alert } from 'antd';
import { strategyApi } from '../../api/strategyApi';
import { tradeApi } from '../../api/tradeApi';
import { marketApi } from '../../api/marketApi';
import { accountApi } from '../../api/accountApi';
import { useRealtimeMarketData } from '../../hooks/useRealtimeMarketData';
import CandlestickChart from '../../components/charts/CandlestickChart';
import LineChart from '../../components/charts/LineChart';
import AreaChart from '../../components/charts/AreaChart';
import TradingViewChart from '../../components/charts/TradingViewChart';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { ArrowUpOutlined, ArrowDownOutlined, PlayCircleOutlined, PauseCircleOutlined } from '@ant-design/icons';

/**
 * Trading Interface giống Binance Futures
 * - Chart nến 1m realtime
 * - Chọn strategy
 * - Hiển thị các lệnh đã đánh trên chart
 * - Order list
 */
const TradingInterfacePage = () => {
  const [strategies, setStrategies] = useState([]);
  const [selectedStrategy, setSelectedStrategy] = useState(null);
  const [symbol, setSymbol] = useState('BTCUSDT');
  const [openTrades, setOpenTrades] = useState([]);
  const [closedTrades, setClosedTrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [realtimeEnabled, setRealtimeEnabled] = useState(true);
  
  // Chart type: 'candlestick', 'line', 'area', 'tradingview'
  const [chartType, setChartType] = useState('tradingview');
  
  // Auto trading mode: 'manual', 'ai_signal', 'ai_continuous'
  const [autoTradingMode, setAutoTradingMode] = useState('manual');
  const [autoTradingActive, setAutoTradingActive] = useState(false);
  const [accounts, setAccounts] = useState([]);

  // Realtime market data với timeframe 1m
  const { klines, ticker, loading: marketLoading } = useRealtimeMarketData(
    symbol,
    '1m',
    realtimeEnabled
  );

  useEffect(() => {
    loadStrategies();
    loadAccounts();
    loadTrades();
    
    // Refresh trades mỗi 2 giây để cập nhật realtime
    const interval = setInterval(() => {
      loadTrades();
    }, 2000);
    
    return () => clearInterval(interval);
  }, [symbol, selectedStrategy]);

  const loadStrategies = async () => {
    try {
      const res = await strategyApi.getStrategies();
      setStrategies(res.data);
      if (res.data.length > 0 && !selectedStrategy) {
        setSelectedStrategy(res.data[0]._id);
      }
    } catch (error) {
      console.error('Error loading strategies:', error);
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

  const loadTrades = async () => {
    try {
      const [openRes, historyRes] = await Promise.all([
        tradeApi.getOpenTrades(),
        tradeApi.getHistory({ limit: 50 }),
      ]);
      
      // Debug: log để kiểm tra
      console.log('Open trades response:', openRes);
      console.log('History trades response:', historyRes);
      
      // Filter theo symbol và strategy (nếu có)
      let filteredOpen = openRes.data || [];
      let filteredClosed = historyRes.data || [];
      
      // Nếu có symbol được chọn, filter theo symbol
      if (symbol) {
        filteredOpen = filteredOpen.filter(t => t.symbol === symbol);
        filteredClosed = filteredClosed.filter(t => t.symbol === symbol);
      }
      
      // Nếu có strategy được chọn, filter theo strategy
      if (selectedStrategy) {
        filteredOpen = filteredOpen.filter(t => {
          const strategyId = t.strategyId?._id || t.strategyId;
          return strategyId === selectedStrategy || strategyId?.toString() === selectedStrategy?.toString();
        });
        filteredClosed = filteredClosed.filter(t => {
          const strategyId = t.strategyId?._id || t.strategyId;
          return strategyId === selectedStrategy || strategyId?.toString() === selectedStrategy?.toString();
        });
      }
      
      console.log('Filtered open trades:', filteredOpen);
      console.log('Filtered closed trades:', filteredClosed);
      
      setOpenTrades(filteredOpen);
      setClosedTrades(filteredClosed.slice(0, 20)); // Hiển thị 20 lệnh gần nhất
      setLoading(false);
    } catch (error) {
      console.error('Error loading trades:', error);
      message.error('Không thể tải danh sách lệnh');
      setLoading(false);
    }
  };

  // Chuẩn bị data cho chart với các lệnh
  const chartDataWithTrades = useMemo(() => {
    if (!klines || klines.length === 0) return [];
    
    const chartData = klines.slice(-100).map((k) => {
      const isBullish = k.close >= k.open;
      return {
        time: new Date(k.openTime).toLocaleTimeString('en-US', { 
          hour: '2-digit', 
          minute: '2-digit' 
        }),
        timestamp: k.openTime,
        open: k.open,
        high: k.high,
        low: k.low,
        close: k.close,
        volume: k.volume,
        isBullish,
        price: k.close,
      };
    });
    
    return chartData;
  }, [klines]);

  // Tính toán thống kê
  const stats = useMemo(() => {
    const totalPnL = closedTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
    const wins = closedTrades.filter(t => t.pnl > 0).length;
    const losses = closedTrades.filter(t => t.pnl < 0).length;
    const winRate = closedTrades.length > 0 ? (wins / closedTrades.length) * 100 : 0;
    
    const openPnL = openTrades.reduce((sum, t) => {
      if (!ticker) return sum;
      const currentPrice = ticker.price;
      const pnlPercent = t.side === 'LONG' 
        ? ((currentPrice - t.entryPrice) / t.entryPrice) * 100 * t.leverage
        : ((t.entryPrice - currentPrice) / t.entryPrice) * 100 * t.leverage;
      const pnl = (t.entryPrice * t.qty * pnlPercent) / 100;
      return sum + pnl;
    }, 0);
    
    return {
      totalPnL,
      openPnL,
      wins,
      losses,
      winRate,
      totalTrades: closedTrades.length,
      openTrades: openTrades.length,
    };
  }, [closedTrades, openTrades, ticker]);

  const openTradesColumns = [
    {
      title: 'Side',
      dataIndex: 'side',
      key: 'side',
      width: 80,
      render: (side) => (
        <Tag color={side === 'LONG' ? 'green' : 'red'}>{side}</Tag>
      ),
    },
    {
      title: 'Entry',
      dataIndex: 'entryPrice',
      key: 'entryPrice',
      width: 100,
      render: (value) => `$${value?.toFixed(2) || '0.00'}`,
    },
    {
      title: 'TP',
      dataIndex: 'tpPrice',
      key: 'tpPrice',
      width: 100,
      render: (value) => value ? `$${value.toFixed(2)}` : '-',
    },
    {
      title: 'SL',
      dataIndex: 'slPrice',
      key: 'slPrice',
      width: 100,
      render: (value) => value ? `$${value.toFixed(2)}` : '-',
    },
    {
      title: 'Qty',
      dataIndex: 'qty',
      key: 'qty',
      width: 80,
      render: (value) => value?.toFixed(4) || '0',
    },
    {
      title: 'PnL',
      key: 'pnl',
      width: 120,
      render: (_, record) => {
        if (!ticker) return '-';
        const currentPrice = ticker.price;
        const pnlPercent = record.side === 'LONG' 
          ? ((currentPrice - record.entryPrice) / record.entryPrice) * 100 * record.leverage
          : ((record.entryPrice - currentPrice) / record.entryPrice) * 100 * record.leverage;
        const pnl = (record.entryPrice * record.qty * pnlPercent) / 100;
        return (
          <div>
            <span style={{ 
              color: pnl >= 0 ? '#52c41a' : '#ff4d4f',
              fontWeight: 'bold',
              fontSize: '14px'
            }}>
              ${pnl.toFixed(2)}
            </span>
            <div style={{ 
              color: pnl >= 0 ? '#52c41a' : '#ff4d4f',
              fontSize: '11px'
            }}>
              ({pnlPercent >= 0 ? '+' : ''}{pnlPercent.toFixed(2)}%)
            </div>
          </div>
        );
      },
    },
    {
      title: 'Order',
      key: 'orderInfo',
      width: 80,
      render: (_, record) => {
        if (record.totalOrders > 1) {
          return (
            <Tag color="blue">
              {record.orderIndex + 1}/{record.totalOrders}
            </Tag>
          );
        }
        return '-';
      },
    },
  ];

  const closedTradesColumns = [
    {
      title: 'Side',
      dataIndex: 'side',
      key: 'side',
      width: 80,
      render: (side) => (
        <Tag color={side === 'LONG' ? 'green' : 'red'}>{side}</Tag>
      ),
    },
    {
      title: 'Entry',
      dataIndex: 'entryPrice',
      key: 'entryPrice',
      width: 100,
      render: (value) => `$${value?.toFixed(2) || '0.00'}`,
    },
    {
      title: 'Exit',
      key: 'exitPrice',
      width: 100,
      render: (_, record) => {
        // Exit price có thể tính từ closeTime và PnL
        if (record.closeTime && record.pnl !== undefined) {
          const pnlPercent = record.pnlPercent || 0;
          const exitPrice = record.side === 'LONG'
            ? record.entryPrice * (1 + pnlPercent / 100 / record.leverage)
            : record.entryPrice * (1 - pnlPercent / 100 / record.leverage);
          return `$${exitPrice.toFixed(2)}`;
        }
        return '-';
      },
    },
    {
      title: 'PnL',
      dataIndex: 'pnl',
      key: 'pnl',
      width: 100,
      render: (value) => (
        <span style={{ 
          color: value >= 0 ? '#52c41a' : '#ff4d4f',
          fontWeight: 'bold'
        }}>
          ${value?.toFixed(2) || '0.00'}
        </span>
      ),
    },
    {
      title: 'PnL %',
      dataIndex: 'pnlPercent',
      key: 'pnlPercent',
      width: 80,
      render: (value) => (
        <span style={{ 
          color: value >= 0 ? '#52c41a' : '#ff4d4f'
        }}>
          {value?.toFixed(2) || '0.00'}%
        </span>
      ),
    },
    {
      title: 'Time',
      dataIndex: 'closeTime',
      key: 'closeTime',
      width: 120,
      render: (time) => time ? new Date(time).toLocaleTimeString() : '-',
    },
  ];

  // Handle start/stop auto trading
  const handleStartAutoTrading = async () => {
    if (!selectedStrategy) {
      message.warning('Vui lòng chọn strategy trước');
      return;
    }

    if (autoTradingMode === 'manual') {
      message.warning('Vui lòng chọn chế độ auto trading');
      return;
    }

    try {
      // Tìm account DEMO
      const demoAccount = accounts.find(a => a.type === 'DEMO');
      if (!demoAccount) {
        message.error('Không tìm thấy tài khoản DEMO');
        return;
      }

      // Cập nhật strategy với auto trading settings
      await strategyApi.updateStrategy(selectedStrategy, {
        autoTradingEnabled: true,
        paused: false,
        autoTradingAccountId: demoAccount._id,
        autoTradingSymbol: symbol,
        autoTradingTimeframe: '1m',
        autoTradingMode: autoTradingMode, // Lưu chế độ đã chọn
      });

      setAutoTradingActive(true);
      message.success(`Đã bắt đầu auto trading với chế độ: ${autoTradingMode === 'ai_signal' ? 'AI Signal Based' : 'AI Continuous'}`);
    } catch (error) {
      console.error('Error starting auto trading:', error);
      message.error('Không thể bắt đầu auto trading');
    }
  };

  const handleStopAutoTrading = async () => {
    if (!selectedStrategy) return;

    try {
      await strategyApi.updateStrategy(selectedStrategy, {
        autoTradingEnabled: false,
        paused: true,
      });

      setAutoTradingActive(false);
      message.success('Đã dừng auto trading');
    } catch (error) {
      console.error('Error stopping auto trading:', error);
      message.error('Không thể dừng auto trading');
    }
  };

  // Render chart based on type
  const renderChart = () => {
    if (chartType === 'tradingview') {
      return <TradingViewChart symbol={symbol} trades={openTrades} height={500} />;
    }

    if (klines.length === 0) {
      return <LoadingSpinner />;
    }

    const chartProps = {
      data: klines,
      timeframe: '1m',
      symbol: symbol,
      trades: openTrades,
    };

    switch (chartType) {
      case 'line':
        return <LineChart {...chartProps} />;
      case 'area':
        return <AreaChart {...chartProps} />;
      case 'candlestick':
      default:
        return <CandlestickChart {...chartProps} />;
    }
  };

  if (loading && !klines.length) {
    return <LoadingSpinner />;
  }

  return (
    <div style={{ padding: '16px', background: '#f0f2f5', minHeight: '100vh' }}>
      {/* Header */}
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={16} align="middle">
          <Col span={4}>
            <Select
              value={symbol}
              onChange={setSymbol}
              style={{ width: '100%' }}
              showSearch
            >
              <Select.Option value="BTCUSDT">BTC/USDT</Select.Option>
              <Select.Option value="ETHUSDT">ETH/USDT</Select.Option>
              <Select.Option value="BNBUSDT">BNB/USDT</Select.Option>
              <Select.Option value="SOLUSDT">SOL/USDT</Select.Option>
            </Select>
          </Col>
          <Col span={5}>
            <Select
              value={selectedStrategy}
              onChange={setSelectedStrategy}
              style={{ width: '100%' }}
              placeholder="Chọn Strategy"
            >
              {strategies.map((s) => (
                <Select.Option key={s._id} value={s._id}>
                  {s.name}
                </Select.Option>
              ))}
            </Select>
          </Col>
          <Col span={4}>
            <Select
              value={chartType}
              onChange={setChartType}
              style={{ width: '100%' }}
            >
              <Select.Option value="tradingview">TradingView (Khuyến nghị)</Select.Option>
              <Select.Option value="candlestick">Hình Nến</Select.Option>
              <Select.Option value="line">Line Chart</Select.Option>
              <Select.Option value="area">Area Chart</Select.Option>
            </Select>
          </Col>
          <Col span={6}>
            <Space direction="vertical" size="small" style={{ width: '100%' }}>
              <Radio.Group
                value={autoTradingMode}
                onChange={(e) => setAutoTradingMode(e.target.value)}
                size="small"
              >
                <Radio.Button value="manual">Thủ Công</Radio.Button>
                <Radio.Button value="ai_signal">AI Signal</Radio.Button>
                <Radio.Button value="ai_continuous">AI Continuous</Radio.Button>
              </Radio.Group>
              {autoTradingMode !== 'manual' && (
                <Button
                  type={autoTradingActive ? 'default' : 'primary'}
                  danger={autoTradingActive}
                  icon={autoTradingActive ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
                  onClick={autoTradingActive ? handleStopAutoTrading : handleStartAutoTrading}
                  size="small"
                  block
                >
                  {autoTradingActive ? 'Dừng' : 'Bắt Đầu'}
                </Button>
              )}
            </Space>
          </Col>
          <Col span={5}>
            <Space>
              <span>Realtime:</span>
              <Switch checked={realtimeEnabled} onChange={setRealtimeEnabled} />
            </Space>
            {ticker && (
              <div style={{ textAlign: 'right', marginTop: 8 }}>
                <div style={{ fontSize: '24px', fontWeight: 'bold' }}>
                  ${ticker.price.toFixed(2)}
                </div>
                {realtimeEnabled && (
                  <span style={{ color: '#52c41a', fontSize: '12px' }}>● Live</span>
                )}
              </div>
            )}
          </Col>
        </Row>
      </Card>

      {/* Auto Trading Info */}
      {autoTradingActive && (
        <Alert
          message={`Auto Trading đang chạy: ${autoTradingMode === 'ai_signal' ? 'AI Signal Based' : 'AI Continuous'}`}
          description={autoTradingMode === 'ai_continuous' 
            ? 'AI sẽ phân tích và biến đổi liên tục dựa vào market data, tự động đặt lệnh khi có tín hiệu tốt'
            : 'AI sẽ đặt lệnh dựa trên signal với confidence cao'}
          type="info"
          showIcon
          closable
          style={{ marginBottom: 16 }}
        />
      )}

      {/* Statistics */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="Total PnL"
              value={stats.totalPnL}
              precision={2}
              valueStyle={{ color: stats.totalPnL >= 0 ? '#3f8600' : '#cf1322' }}
              prefix={stats.totalPnL >= 0 ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
              formatter={(value) => `$${value}`}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="Open PnL"
              value={stats.openPnL}
              precision={2}
              prefix="$"
              valueStyle={{ color: stats.openPnL >= 0 ? '#3f8600' : '#cf1322' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="Win Rate"
              value={stats.winRate}
              precision={2}
              suffix="%"
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="Total Trades"
              value={stats.totalTrades}
            />
          </Card>
        </Col>
      </Row>

      {/* Chart và Orders */}
      <Row gutter={16}>
        <Col span={16}>
          <Card 
            title={`${symbol} - 1m Chart`}
            extra={
              <Space>
                <span>Open: {openTrades.length}</span>
                <span>Closed: {closedTrades.length}</span>
              </Space>
            }
          >
            {renderChart()}
          </Card>
        </Col>
        
        <Col span={8}>
          <Card title="Open Positions" style={{ marginBottom: 16 }}>
            <Table
              dataSource={openTrades}
              columns={openTradesColumns}
              rowKey="_id"
              size="small"
              pagination={false}
              scroll={{ y: 300 }}
            />
          </Card>
          
          <Card title="Recent Trades">
            <Table
              dataSource={closedTrades}
              columns={closedTradesColumns}
              rowKey="_id"
              size="small"
              pagination={false}
              scroll={{ y: 300 }}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default TradingInterfacePage;

