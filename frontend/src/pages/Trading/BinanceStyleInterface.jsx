import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Layout, Card, Select, Switch, Button, Table, Tag, Space, Statistic, message, Popconfirm, InputNumber, Radio, Divider } from 'antd';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import { strategyApi } from '../../api/strategyApi';
import { tradeApi } from '../../api/tradeApi';
import { accountApi } from '../../api/accountApi';
import { aiApi } from '../../api/aiApi';
import { useRealtimeMarketData } from '../../hooks/useRealtimeMarketData';
import TradingViewChart from '../../components/charts/TradingViewChart';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { 
  PlayCircleOutlined, 
  PauseCircleOutlined, 
  CloseCircleOutlined,
  MenuOutlined,
  DashboardOutlined,
  LineChartOutlined,
  FundOutlined,
  ShoppingCartOutlined,
  RobotOutlined,
  BookOutlined,
  UserOutlined,
  SettingOutlined,
  ThunderboltOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  RiseOutlined,
  FallOutlined,
} from '@ant-design/icons';

const { Content, Sider } = Layout;

/**
 * Binance Futures Style Interface
 * Layout:
 * - Trên: Biểu đồ TradingView
 * - Bên phải: Options (bật/tắt auto trading, điều chỉnh)
 * - Dưới cùng: Bảng lệnh đang mở (vị trí, giá, PnL, ngắt lệnh)
 */
const BinanceStyleInterface = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isDark } = useTheme();
  const [strategies, setStrategies] = useState([]);
  const [selectedStrategy, setSelectedStrategy] = useState(() => {
    // Restore từ localStorage
    const saved = localStorage.getItem('trading_selectedStrategy');
    return saved || null;
  });
  const [symbol, setSymbol] = useState(() => {
    const saved = localStorage.getItem('trading_symbol');
    return saved || 'BTCUSDT';
  });
  const [openTrades, setOpenTrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [realtimeEnabled, setRealtimeEnabled] = useState(() => {
    const saved = localStorage.getItem('trading_realtimeEnabled');
    return saved !== null ? saved === 'true' : true;
  });
  const [autoTradingMode, setAutoTradingMode] = useState(() => {
    const saved = localStorage.getItem('trading_autoTradingMode');
    return saved || 'manual';
  });
  const [autoTradingActive, setAutoTradingActive] = useState(false);
  const [manualTradingActive, setManualTradingActive] = useState(false); // Track manual trading status
  const [accounts, setAccounts] = useState([]);
  const [initialBalance, setInitialBalance] = useState(10000); // Số dư ban đầu
  const [currentBalance, setCurrentBalance] = useState(10000); // Số dư hiện tại
  const [closedTradesPnL, setClosedTradesPnL] = useState(0); // Tổng PnL từ lệnh đã đóng
  
  // Manual settings
  const [manualTpPercent, setManualTpPercent] = useState(() => {
    const saved = localStorage.getItem('trading_manualTpPercent');
    return saved ? parseFloat(saved) : 2;
  });
  const [manualSlPercent, setManualSlPercent] = useState(() => {
    const saved = localStorage.getItem('trading_manualSlPercent');
    return saved ? parseFloat(saved) : 2;
  });
  const [manualOrderLoading, setManualOrderLoading] = useState(false);
  const [priceChange, setPriceChange] = useState(0); // % thay đổi giá
  const [priceChange24h, setPriceChange24h] = useState(0); // % thay đổi 24h
  
  // AI Auto settings
  const [aiModels, setAiModels] = useState([]);
  const [selectedAiModel, setSelectedAiModel] = useState(() => {
    const saved = localStorage.getItem('trading_selectedAiModel');
    return saved || null;
  });

  // Lưu state vào localStorage khi thay đổi
  useEffect(() => {
    if (selectedStrategy) {
      localStorage.setItem('trading_selectedStrategy', selectedStrategy);
    }
  }, [selectedStrategy]);

  useEffect(() => {
    localStorage.setItem('trading_symbol', symbol);
  }, [symbol]);

  useEffect(() => {
    localStorage.setItem('trading_realtimeEnabled', realtimeEnabled.toString());
  }, [realtimeEnabled]);

  useEffect(() => {
    localStorage.setItem('trading_autoTradingMode', autoTradingMode);
  }, [autoTradingMode]);

  useEffect(() => {
    localStorage.setItem('trading_manualTpPercent', manualTpPercent.toString());
  }, [manualTpPercent]);

  useEffect(() => {
    localStorage.setItem('trading_manualSlPercent', manualSlPercent.toString());
  }, [manualSlPercent]);

  useEffect(() => {
    if (selectedAiModel) {
      localStorage.setItem('trading_selectedAiModel', selectedAiModel);
    }
  }, [selectedAiModel]);

  // Realtime market data
  const { klines, ticker, loading: marketLoading } = useRealtimeMarketData(
    symbol,
    '1m',
    realtimeEnabled
  );

  // Tính xu hướng giá (so sánh với giá trước đó)
  useEffect(() => {
    if (ticker && klines.length > 0) {
      // Tính % thay đổi 24h từ ticker
      if (ticker.change !== undefined) {
        setPriceChange24h(ticker.change);
      }
      
      // Tính % thay đổi so với nến trước (để xem xu hướng ngắn hạn)
      if (klines.length >= 2) {
        const currentPrice = ticker.price;
        const previousPrice = klines[klines.length - 2][4]; // Close price của nến trước
        const change = ((currentPrice - previousPrice) / previousPrice) * 100;
        setPriceChange(change);
      }
    }
  }, [ticker, klines]);

  const lastTradesRef = useRef(null);
  const isActiveRef = useRef(true);

  // Kiểm tra tab có active không
  useEffect(() => {
    const handleVisibilityChange = () => {
      isActiveRef.current = !document.hidden;
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Load accounts chỉ 1 lần khi mount
  useEffect(() => {
    loadAccounts();
  }, []);

  // Load data và trades khi symbol/strategy thay đổi
  useEffect(() => {
    loadData();
    loadTrades();
  }, [symbol, selectedStrategy]);

  // Polling riêng với dependencies đúng
  useEffect(() => {
    if (!loadTradesOnly) return;
    
    // Refresh trades với smart polling - chỉ khi tab active và có thay đổi
    const interval = setInterval(() => {
      // Chỉ load nếu tab đang active
      if (!isActiveRef.current) {
        return;
      }
      
      loadTradesOnly(); // Chỉ load open trades, không load history
    }, 10000); // Tăng lên 10 giây thay vì 5 giây
    
    return () => clearInterval(interval);
  }, [loadTradesOnly]);

  // Kiểm tra và tắt auto trading nếu chưa bấm "Bắt Đầu" khi load page hoặc thay đổi mode
  // Sử dụng ref để tránh gọi nhiều lần
  const checkingRef = useRef(false);
  useEffect(() => {
    if (selectedStrategy && !checkingRef.current) {
      checkingRef.current = true;
      checkAndDisableAutoTrading().finally(() => {
        checkingRef.current = false;
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedStrategy, autoTradingMode]);

  const loadAccounts = async () => {
    try {
      const accountsRes = await accountApi.getAccounts();
      setAccounts(accountsRes.data || []);
      
      // Lấy initialBalance từ database (không thay đổi)
      const demoAccount = accountsRes.data?.find(a => a.type === 'DEMO');
      if (demoAccount) {
        const dbInitialBalance = demoAccount.initialBalance || demoAccount.balanceDemo || 10000;
        setInitialBalance(dbInitialBalance);
      }
    } catch (error) {
      console.error('Error loading accounts:', error);
    }
  };

  // Kiểm tra và tắt auto trading nếu chưa bấm "Bắt Đầu"
  const checkAndDisableAutoTrading = React.useCallback(async () => {
    if (!selectedStrategy) {
      setAutoTradingActive(false);
      setManualTradingActive(false);
      return;
    }
    
    try {
      const strategyRes = await strategyApi.getStrategy(selectedStrategy);
      const strategy = strategyRes.data;
      
      if (!strategy) {
        setAutoTradingActive(false);
        setManualTradingActive(false);
        return;
      }
      
      // Chỉ tắt auto trading nếu frontend state chưa active
      // Tránh tắt khi user đã bấm "Bắt Đầu" nhưng page reload
      if (strategy.autoTradingEnabled && !strategy.paused) {
        // Kiểm tra xem có đang active không (từ state)
        if (!autoTradingActive && !manualTradingActive) {
          // Tắt auto trading ở backend để tránh tự động đặt lệnh
          try {
            await strategyApi.updateStrategy(selectedStrategy, {
              autoTradingEnabled: false,
              paused: true,
            });
            console.log(`Auto trading disabled for strategy ${selectedStrategy} - reset on page load`);
          } catch (updateError) {
            console.error('Error updating strategy:', updateError);
            // Không throw, chỉ log
          }
        } else {
          // Nếu đã active, giữ nguyên state
          if (strategy.autoTradingMode === 'ai_continuous' || strategy.autoTradingMode === 'ai_signal') {
            setAutoTradingActive(true);
          } else if (autoTradingMode === 'manual') {
            setManualTradingActive(true);
          }
        }
      } else {
        // Nếu backend đã tắt, reset state
        setAutoTradingActive(false);
        setManualTradingActive(false);
      }
    } catch (error) {
      console.error('Error checking auto trading status:', error);
      // Nếu có lỗi, vẫn reset state để đảm bảo an toàn
      setAutoTradingActive(false);
      setManualTradingActive(false);
    }
  }, [selectedStrategy, autoTradingActive, manualTradingActive, autoTradingMode]);

  const loadData = async () => {
    try {
      const strategiesRes = await strategyApi.getStrategies();
      setStrategies(strategiesRes.data || []);
      
      if (strategiesRes.data?.length > 0 && !selectedStrategy) {
        const firstStrategy = strategiesRes.data[0];
        setSelectedStrategy(firstStrategy._id);
        // Load manual settings từ strategy
        setManualTpPercent(firstStrategy.tpPercent || 2);
        setManualSlPercent(firstStrategy.slPercent || 2);
        // Load AI models cho strategy này
        loadAiModels(firstStrategy._id);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const loadAiModels = async (strategyId) => {
    if (!strategyId) {
      setAiModels([]);
      return;
    }
    
    try {
      const aiModelsRes = await aiApi.getModelConfigs(strategyId);
      setAiModels(aiModelsRes.data || []);
      
      // Nếu có model, chọn model đầu tiên
      if (aiModelsRes.data?.length > 0 && !selectedAiModel) {
        setSelectedAiModel(aiModelsRes.data[0]._id);
      }
    } catch (error) {
      console.error('Error loading AI models:', error);
      setAiModels([]);
      // Không throw error để không block UI
    }
  };

  // Load history chỉ 1 lần (để tính PnL đã đóng)
  const loadHistoryOnce = async () => {
    try {
      const historyRes = await tradeApi.getHistory({ limit: 100 }); // Chỉ lấy 100 lệnh gần nhất
      const closedPnL = (historyRes.data || []).reduce((sum, t) => sum + (t.pnl || 0), 0);
      setClosedTradesPnL(closedPnL);
    } catch (error) {
      console.error('Error loading history:', error);
    }
  };

  // Load chỉ open trades (nhanh hơn, gọi thường xuyên)
  const loadTradesOnly = React.useCallback(async () => {
    try {
      const openRes = await tradeApi.getOpenTrades();
      
      // Filter open trades theo symbol và strategy
      let filtered = openRes.data || [];
      
      if (symbol) {
        filtered = filtered.filter(t => t.symbol === symbol);
      }
      
      if (selectedStrategy) {
        filtered = filtered.filter(t => {
          const strategyId = t.strategyId?._id || t.strategyId;
          return strategyId === selectedStrategy || strategyId?.toString() === selectedStrategy?.toString();
        });
      }
      
      // So sánh với data cũ để tránh update không cần thiết
      const tradesStr = JSON.stringify(filtered.map(t => ({ id: t._id, status: t.status })));
      const lastTradesStr = lastTradesRef.current ? JSON.stringify(lastTradesRef.current.map(t => ({ id: t._id, status: t.status }))) : null;
      
      // Chỉ update nếu có thay đổi
      if (tradesStr !== lastTradesStr) {
        setOpenTrades(filtered);
        lastTradesRef.current = filtered;
      }
      
      // Cập nhật số dư hiện tại (luôn cập nhật vì PnL thay đổi theo giá)
      const demoAccount = accounts.find(a => a.type === 'DEMO');
      if (demoAccount) {
        // Lấy initialBalance từ database (không thay đổi)
        const dbInitialBalance = demoAccount.initialBalance || demoAccount.balanceDemo || 10000;
        setInitialBalance(prev => {
          if (prev !== dbInitialBalance) {
            return dbInitialBalance;
          }
          return prev;
        });
        
        // Số dư hiện tại = số dư trong account (đã được cập nhật khi đóng lệnh) + PnL đang mở
        if (ticker && ticker.price) {
          const openPnL = filtered.reduce((sum, t) => {
            const currentPrice = ticker.price;
            const pnlPercent = t.side === 'LONG' 
              ? ((currentPrice - t.entryPrice) / t.entryPrice) * 100 * t.leverage
              : ((t.entryPrice - currentPrice) / t.entryPrice) * 100 * t.leverage;
            const pnl = (t.entryPrice * t.qty * pnlPercent) / 100;
            return sum + pnl;
          }, 0);
          setCurrentBalance((demoAccount.balanceDemo || dbInitialBalance) + openPnL);
        } else {
          // Nếu chưa có ticker, chỉ dùng balanceDemo
          setCurrentBalance(demoAccount.balanceDemo || dbInitialBalance);
        }
      }
    } catch (error) {
      console.error('Error loading trades:', error);
    }
  }, [symbol, selectedStrategy, accounts, ticker]);

  // Load cả open trades và history (chỉ gọi lần đầu)
  const loadTrades = async () => {
    await loadHistoryOnce();
    await loadTradesOnly();
    setLoading(false);
  };

  // Tính PnL realtime - sử dụng useMemo để tránh tính toán lại không cần thiết
  const calculatePnL = useMemo(() => {
    return (trade) => {
      if (!ticker || !ticker.price) return { pnl: 0, pnlPercent: 0 };
      
      const currentPrice = ticker.price;
      const pnlPercent = trade.side === 'LONG' 
        ? ((currentPrice - trade.entryPrice) / trade.entryPrice) * 100 * trade.leverage
        : ((trade.entryPrice - currentPrice) / trade.entryPrice) * 100 * trade.leverage;
      const pnl = (trade.entryPrice * trade.qty * pnlPercent) / 100;
      
      return { pnl, pnlPercent };
    };
  }, [ticker]);

  // Tổng PnL
  const totalPnL = useMemo(() => {
    if (!calculatePnL || openTrades.length === 0) return 0;
    return openTrades.reduce((sum, t) => {
      const { pnl } = calculatePnL(t);
      return sum + pnl;
    }, 0);
  }, [openTrades, calculatePnL]);

  // Tổng tiền đã đặt lệnh (tổng margin)
  const totalInvested = useMemo(() => {
    return openTrades.reduce((sum, t) => {
      const margin = (t.entryPrice * t.qty) / t.leverage;
      return sum + margin;
    }, 0);
  }, [openTrades]);

  // Tính số tiền đặt lệnh cho mỗi lệnh
  const calculateInvestedAmount = (trade) => {
    return (trade.entryPrice * trade.qty) / trade.leverage;
  };

  // Handle manual order placement - chỉ cho phép khi đã bấm "Bắt Đầu"
  const handlePlaceManualOrder = async (side) => {
    if (!manualTradingActive) {
      message.warning('Vui lòng bấm "Bắt Đầu Trading" trước khi đặt lệnh');
      return;
    }

    if (!selectedStrategy) {
      message.warning('Vui lòng chọn strategy trước');
      return;
    }

    const strategy = strategies.find(s => s._id === selectedStrategy);
    if (!strategy) {
      message.error('Không tìm thấy chiến lược');
      return;
    }

    const demoAccount = accounts.find(a => a.type === 'DEMO');
    if (!demoAccount) {
      message.error('Không tìm thấy tài khoản DEMO');
      return;
    }

    setManualOrderLoading(true);
    try {
      // Lấy TP/SL từ strategy (tự động, không cần cập nhật)
      const tpPercent = strategy.tpPercent || 2;
      const slPercent = strategy.slPercent || 2;

      // Đặt lệnh (TP/SL sẽ được lấy từ strategy trong backend)
      const res = await tradeApi.openTrade({
        strategyId: selectedStrategy,
        exchangeAccountId: demoAccount._id,
        symbol: symbol,
        side: side, // LONG hoặc SHORT
        mode: 'DEMO',
        timeframe: '1m',
      });

      if (res.data.warning) {
        message.warning(res.data.warning);
      }

      message.success(`Đã đặt lệnh ${side} thành công với TP ${tpPercent}%, SL ${slPercent}% (tự động theo chiến lược)`);
      
      // Refresh trades
      await loadTradesOnly();
    } catch (error) {
      console.error('Error placing manual order:', error);
      message.error(error.response?.data?.message || 'Không thể đặt lệnh');
    } finally {
      setManualOrderLoading(false);
    }
  };

  // Handle start trading
  const handleStartAutoTrading = async () => {
    if (!selectedStrategy) {
      message.warning('Vui lòng chọn strategy trước');
      return;
    }

    if (autoTradingMode === 'ai_auto' && !selectedAiModel && aiModels.length > 0) {
      message.warning('Vui lòng chọn AI model trước');
      return;
    }

    try {
      const demoAccount = accounts.find(a => a.type === 'DEMO');
      if (!demoAccount) {
        message.error('Không tìm thấy tài khoản DEMO');
        return;
      }

      // Manual mode: bật manual trading và TẮT auto trading ở backend
      if (autoTradingMode === 'manual') {
        if (!selectedStrategy) {
          message.warning('Vui lòng chọn chiến lược trước');
          return;
        }
        
        try {
          // Tắt auto trading ở backend để tránh tự động đặt lệnh
          await strategyApi.updateStrategy(selectedStrategy, {
            autoTradingEnabled: false,
            paused: true,
          });
          
          setManualTradingActive(true);
          message.success('Đã bắt đầu Trading thủ công - Bạn có thể đặt lệnh LONG/SHORT');
        } catch (error) {
          console.error('Error starting manual trading:', error);
          message.error('Không thể bắt đầu trading: ' + (error.response?.data?.message || error.message));
        }
        return;
      }

      // Nếu là AI auto: bật auto trading với AI
      if (autoTradingMode === 'ai_auto') {
        const updateData = {
          autoTradingEnabled: true,
          paused: false,
          autoTradingAccountId: demoAccount._id,
          autoTradingSymbol: symbol,
          autoTradingTimeframe: '1m',
          autoTradingMode: 'ai_continuous',
        };
        
        // Chỉ gửi aiModelConfigId nếu không phải default
        if (selectedAiModel && selectedAiModel !== 'default') {
          updateData.aiModelConfigId = selectedAiModel;
        }

        await strategyApi.updateStrategy(selectedStrategy, updateData);

        setAutoTradingActive(true);
        message.success('Đã bắt đầu AI Auto Trading - AI sẽ tự phân tích và đặt lệnh với TP/SL tối ưu');
      }
    } catch (error) {
      console.error('Error starting trading:', error);
      message.error('Không thể bắt đầu trading');
    }
  };

  const handleStopAutoTrading = async () => {
    if (autoTradingMode === 'manual') {
      // Dừng manual trading và đảm bảo auto trading vẫn tắt
      try {
        if (selectedStrategy) {
          await strategyApi.updateStrategy(selectedStrategy, {
            autoTradingEnabled: false,
            paused: true,
          });
        }
        setManualTradingActive(false);
        message.success('Đã dừng Trading thủ công');
      } catch (error) {
        console.error('Error stopping manual trading:', error);
        setManualTradingActive(false); // Vẫn set state để UI update
        message.warning('Đã dừng Trading thủ công (có lỗi khi cập nhật backend)');
      }
      return;
    }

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

  // Ngắt lệnh
  const handleCloseTrade = async (tradeId) => {
    try {
      await tradeApi.closeTrade(tradeId);
      message.success('Đã ngắt lệnh thành công');
      // Refresh cả history và open trades sau khi đóng lệnh
      await loadHistoryOnce();
      await loadTradesOnly();
    } catch (error) {
      console.error('Error closing trade:', error);
      message.error('Không thể ngắt lệnh');
    }
  };

  // Columns cho bảng lệnh
  const columns = [
    {
      title: 'Vị trí',
      key: 'position',
      width: 100,
      render: (_, record) => (
        <Tag color={record.side === 'LONG' ? 'green' : 'red'}>
          {record.side}
        </Tag>
      ),
    },
    {
      title: 'Symbol',
      dataIndex: 'symbol',
      key: 'symbol',
      width: 120,
    },
    {
      title: 'Entry Price',
      dataIndex: 'entryPrice',
      key: 'entryPrice',
      width: 120,
      render: (value) => `$${value?.toFixed(2) || '0.00'}`,
    },
    {
      title: 'Mark Price',
      key: 'markPrice',
      width: 120,
      render: () => ticker ? `$${ticker.price.toFixed(2)}` : '-',
    },
    {
      title: 'Quantity',
      dataIndex: 'qty',
      key: 'qty',
      width: 100,
      render: (value) => value?.toFixed(4) || '0',
    },
    {
      title: 'Số Tiền Đặt Lệnh',
      key: 'invested',
      width: 150,
      render: (_, record) => {
        const invested = calculateInvestedAmount(record);
        return (
          <div style={{ fontWeight: 'bold', color: '#1890ff' }}>
            ${invested.toFixed(2)}
          </div>
        );
      },
    },
    {
      title: 'Lợi nhuận/Thua lỗ',
      key: 'pnl',
      width: 150,
      render: (_, record) => {
        const { pnl, pnlPercent } = calculatePnL(record);
        return (
          <div>
            <div style={{ 
              color: pnl >= 0 ? '#52c41a' : '#ff4d4f',
              fontWeight: 'bold',
              fontSize: '14px'
            }}>
              {pnl >= 0 ? '+' : ''}${pnl.toFixed(2)}
            </div>
            <div style={{ 
              color: pnl >= 0 ? '#52c41a' : '#ff4d4f',
              fontSize: '12px'
            }}>
              ({pnlPercent >= 0 ? '+' : ''}{pnlPercent.toFixed(2)}%)
            </div>
          </div>
        );
      },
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
      title: 'Hành động',
      key: 'action',
      width: 120,
      render: (_, record) => (
        <Popconfirm
          title="Xác nhận ngắt lệnh?"
          onConfirm={() => handleCloseTrade(record._id)}
          okText="Ngắt"
          cancelText="Hủy"
        >
          <Button 
            type="primary" 
            danger 
            size="small"
            icon={<CloseCircleOutlined />}
          >
            Ngắt lệnh
          </Button>
        </Popconfirm>
      ),
    },
  ];

  if (loading && !ticker) {
    return <LoadingSpinner />;
  }

  // Menu items cho navbar
  const menuItems = [
    { key: '/dashboard', icon: <DashboardOutlined />, label: 'Dashboard' },
    { key: '/market', icon: <LineChartOutlined />, label: 'Market' },
    { key: '/strategies', icon: <FundOutlined />, label: 'Strategies' },
    { key: '/trading/open', icon: <ShoppingCartOutlined />, label: 'Open Positions' },
    { key: '/trading/history', icon: <ShoppingCartOutlined />, label: 'History' },
    { key: '/ai/signals', icon: <RobotOutlined />, label: 'AI Signals' },
    { key: '/statistics', icon: <DashboardOutlined />, label: 'Thống Kê' },
    { key: '/account', icon: <UserOutlined />, label: 'Tài Khoản' },
    { key: '/education', icon: <BookOutlined />, label: 'Education' },
  ];

  const bgColor = isDark ? '#0b0e11' : '#f0f2f5';
  const cardBg = isDark ? '#1e222d' : '#fff';
  const borderColor = isDark ? '#2b3139' : '#f0f0f0';
  const textColor = isDark ? '#fff' : '#000';
  const textSecondary = isDark ? '#8b8b8b' : '#666';

  return (
    <Layout style={{ minHeight: '100vh', background: bgColor }}>
      {/* Left Sidebar - Menu ẩn/hiện khi hover */}
      <div
        style={{
          position: 'fixed',
          left: 0,
          top: 0,
          height: '100vh',
          width: '60px',
          zIndex: 1000,
          background: cardBg,
          borderRight: `1px solid ${borderColor}`,
          transition: 'width 0.3s',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.width = '200px';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.width = '60px';
        }}
      >
        <div style={{ padding: '16px 8px' }}>
          {menuItems.map((item) => (
            <div
              key={item.key}
              onClick={() => navigate(item.key)}
              style={{
                padding: '12px',
                cursor: 'pointer',
                borderRadius: '4px',
                marginBottom: '8px',
                background: location.pathname === item.key ? '#1890ff' : 'transparent',
                color: location.pathname === item.key ? '#fff' : textSecondary,
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                transition: 'all 0.2s',
                overflow: 'hidden',
                whiteSpace: 'nowrap',
              }}
              onMouseEnter={(e) => {
                if (location.pathname !== item.key) {
                  e.currentTarget.style.background = isDark ? '#2b3139' : '#f0f0f0';
                  e.currentTarget.style.color = textColor;
                }
              }}
              onMouseLeave={(e) => {
                if (location.pathname !== item.key) {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.color = textSecondary;
                }
              }}
            >
              <span style={{ fontSize: '18px', minWidth: '24px' }}>{item.icon}</span>
              <span style={{ opacity: 0, transition: 'opacity 0.2s' }} className="menu-label">
                {item.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* CSS để hiện label khi hover */}
      <style>{`
        div[style*="position: fixed"][style*="left: 0"]:hover .menu-label {
          opacity: 1 !important;
        }
      `}</style>

      {/* Main Content - Chart */}
      <Content style={{ padding: '16px', background: bgColor, marginLeft: '60px' }}>
        {/* Header với symbol selector và thông tin tiền */}
        <div style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <Select
              value={symbol}
              onChange={setSymbol}
              style={{ width: 200 }}
              size="large"
            >
              <Select.Option value="BTCUSDT">BTC/USDT</Select.Option>
              <Select.Option value="ETHUSDT">ETH/USDT</Select.Option>
              <Select.Option value="BNBUSDT">BNB/USDT</Select.Option>
              <Select.Option value="SOLUSDT">SOL/USDT</Select.Option>
            </Select>
            
            {ticker && (
              <div style={{ textAlign: 'right', color: textColor }}>
                <div style={{ fontSize: '28px', fontWeight: 'bold' }}>
                  ${ticker.price.toFixed(2)}
                </div>
                {realtimeEnabled && (
                  <span style={{ color: '#52c41a', fontSize: '12px' }}>● Live</span>
                )}
              </div>
            )}
          </div>

          {/* Thông tin tiền tổng hợp */}
          <Card 
            size="small"
            style={{ 
              background: cardBg, 
              border: `1px solid ${borderColor}`,
              marginBottom: 16
            }}
            bodyStyle={{ padding: '12px 16px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-around', color: textColor }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '12px', color: textSecondary, marginBottom: 4 }}>Số Dư Ban Đầu</div>
                <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#1890ff' }}>
                  ${initialBalance.toFixed(2)}
                </div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '12px', color: textSecondary, marginBottom: 4 }}>Số Dư Hiện Tại</div>
                <div style={{ 
                  fontSize: '20px', 
                  fontWeight: 'bold',
                  color: currentBalance >= initialBalance ? '#52c41a' : '#ff4d4f'
                }}>
                  ${currentBalance.toFixed(2)}
                </div>
                <div style={{ 
                  fontSize: '12px',
                  color: currentBalance >= initialBalance ? '#52c41a' : '#ff4d4f',
                  marginTop: 4
                }}>
                  {currentBalance >= initialBalance ? '+' : ''}${(currentBalance - initialBalance).toFixed(2)}
                  ({((currentBalance - initialBalance) / initialBalance * 100).toFixed(2)}%)
                </div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '12px', color: textSecondary, marginBottom: 4 }}>Tổng PnL Đang Mở</div>
                <div style={{ 
                  fontSize: '18px', 
                  fontWeight: 'bold',
                  color: totalPnL >= 0 ? '#52c41a' : '#ff4d4f'
                }}>
                  {totalPnL >= 0 ? '+' : ''}${totalPnL.toFixed(2)}
                </div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '12px', color: textSecondary, marginBottom: 4 }}>Tổng Tiền Đặt Lệnh</div>
                <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#1890ff' }}>
                  ${totalInvested.toFixed(2)}
                </div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '12px', color: textSecondary, marginBottom: 4 }}>Số Lệnh</div>
                <div style={{ fontSize: '18px', fontWeight: 'bold', color: textColor }}>
                  {openTrades.length}
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* TradingView Chart */}
        <Card 
          style={{ 
            background: cardBg, 
            border: `1px solid ${borderColor}`,
            marginBottom: 16
          }}
          bodyStyle={{ padding: 0 }}
        >
          <TradingViewChart 
            symbol={symbol} 
            trades={openTrades} 
            height={600}
          />
        </Card>

        {/* Bảng lệnh đang mở - Dưới cùng */}
        <Card 
          title={
            <div style={{ color: textColor, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Lệnh đang mở ({openTrades.length})</span>
              <div style={{ display: 'flex', gap: 24 }}>
                <span style={{ fontSize: '14px', color: textSecondary }}>
                  Tổng đặt: <span style={{ color: '#1890ff', fontWeight: 'bold' }}>${totalInvested.toFixed(2)}</span>
                </span>
                <span style={{ 
                  color: totalPnL >= 0 ? '#52c41a' : '#ff4d4f',
                  fontWeight: 'bold',
                  fontSize: '16px'
                }}>
                  Tổng PnL: {totalPnL >= 0 ? '+' : ''}${totalPnL.toFixed(2)}
                </span>
              </div>
            </div>
          }
          style={{ 
            background: cardBg, 
            border: `1px solid ${borderColor}`,
            color: textColor
          }}
        >
          <Table
            dataSource={openTrades}
            columns={columns}
            rowKey="_id"
            size="small"
            pagination={false}
            scroll={{ x: 1000 }}
            style={{ background: cardBg }}
            rowStyle={{ background: cardBg, color: textColor }}
          />
        </Card>
      </Content>

      {/* Right Sidebar - Options */}
      <Sider 
        width={320} 
        style={{ 
          background: cardBg, 
          borderLeft: `1px solid ${borderColor}`,
          padding: '16px',
          overflowY: 'auto',
          maxHeight: 'calc(100vh - 64px)'
        }}
      >
        <div style={{ color: textColor }}>
          <h3 style={{ color: textColor, marginBottom: 20, fontSize: '18px', fontWeight: 'bold' }}>
            Trading Options
          </h3>
          
          {/* Realtime Toggle */}
          <div style={{ marginBottom: 20 }}>
            <Space style={{ width: '100%', justifyContent: 'space-between' }}>
              <span style={{ color: textColor, fontSize: '13px', fontWeight: 500 }}>Dữ Liệu Realtime</span>
              <Switch 
                checked={realtimeEnabled} 
                onChange={setRealtimeEnabled}
                checkedChildren="Bật"
                unCheckedChildren="Tắt"
              />
            </Space>
          </div>

          <Divider style={{ margin: '20px 0', borderColor: borderColor }} />

          {/* Trading Mode Selection */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ color: textColor, display: 'block', marginBottom: 12, fontSize: '14px', fontWeight: 600 }}>
              Chế Độ Trading
            </label>
            <Radio.Group
              value={autoTradingMode}
              onChange={(e) => setAutoTradingMode(e.target.value)}
              disabled={autoTradingActive}
              style={{ width: '100%' }}
            >
              <Space direction="vertical" style={{ width: '100%' }}>
                <Radio value="manual" style={{ width: '100%', color: textColor }}>
                  <Space>
                    <SettingOutlined />
                    <span>Thủ Công</span>
                  </Space>
                </Radio>
                <Radio value="ai_auto" style={{ width: '100%', color: textColor }}>
                  <Space>
                    <ThunderboltOutlined style={{ color: '#1890ff' }} />
                    <span>AI Tự Động</span>
                  </Space>
                </Radio>
              </Space>
            </Radio.Group>
          </div>

          {/* Manual Settings - Chế độ thủ công với chiến lược */}
          {autoTradingMode === 'manual' && (
            <>
              {/* Strategy Selector - Chỉ hiện trong manual mode */}
              <div style={{ marginBottom: 20 }}>
                <label style={{ color: textColor, display: 'block', marginBottom: 8, fontSize: '14px', fontWeight: 600 }}>
                  Chiến Lược Trading
                </label>
                <Select
                  value={selectedStrategy}
                  onChange={(value) => {
                    setSelectedStrategy(value);
                    const strategy = strategies.find(s => s._id === value);
                    if (strategy) {
                      // Chỉ cập nhật TP/SL nếu chưa có giá trị đã lưu
                      if (!localStorage.getItem('trading_manualTpPercent')) {
                        setManualTpPercent(strategy.tpPercent || 2);
                      }
                      if (!localStorage.getItem('trading_manualSlPercent')) {
                        setManualSlPercent(strategy.slPercent || 2);
                      }
                    }
                  }}
                  style={{ width: '100%' }}
                  placeholder="Chọn Chiến Lược"
                  size="large"
                  showSearch
                  disabled={manualTradingActive}
                  filterOption={(input, option) =>
                    option.children.toLowerCase().indexOf(input.toLowerCase()) >= 0
                  }
                >
                  {strategies.map((s) => (
                    <Select.Option key={s._id} value={s._id}>
                      {s.name} {s.description ? `- ${s.description}` : ''}
                    </Select.Option>
                  ))}
                </Select>
              </div>

              {/* Info về chiến lược đã chọn với TP/SL tự động */}
              {selectedStrategy && (() => {
                const strategy = strategies.find(s => s._id === selectedStrategy);
                if (!strategy) return null;
                
                return (
                  <Card
                    size="small"
                    style={{
                      background: isDark ? '#1a1f2e' : '#e6f7ff',
                      border: `1px solid ${isDark ? '#1890ff' : '#91d5ff'}`,
                      marginBottom: 16
                    }}
                  >
                    <div style={{ color: textColor, fontSize: '12px', lineHeight: '1.6' }}>
                      <div style={{ fontWeight: 600, marginBottom: 8, color: '#1890ff', fontSize: '14px' }}>
                        📋 Chiến Lược: {strategy.name}
                      </div>
                      <div style={{ marginBottom: 8, color: textSecondary }}>
                        Sử dụng chiến lược này để đặt lệnh thủ công theo thị trường lên/xuống
                      </div>
                      <div style={{ 
                        display: 'flex', 
                        gap: 12, 
                        marginTop: 12,
                        padding: '12px',
                        background: isDark ? '#2b3139' : '#f0f0f0',
                        borderRadius: '4px',
                        flexWrap: 'wrap'
                      }}>
                        <div style={{ flex: '1 1 45%' }}>
                          <div style={{ fontSize: '10px', color: textSecondary, marginBottom: 4 }}>Risk</div>
                          <div style={{ fontSize: '16px', fontWeight: 'bold', color: textColor }}>
                            {strategy.riskPerTradePercent}%
                          </div>
                        </div>
                        <div style={{ flex: '1 1 45%' }}>
                          <div style={{ fontSize: '10px', color: textSecondary, marginBottom: 4 }}>Leverage</div>
                          <div style={{ fontSize: '16px', fontWeight: 'bold', color: textColor }}>
                            {strategy.leverage}x
                          </div>
                        </div>
                        <div style={{ flex: '1 1 45%' }}>
                          <div style={{ fontSize: '10px', color: textSecondary, marginBottom: 4 }}>Take Profit</div>
                          <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#52c41a' }}>
                            {strategy.tpPercent || 0.5}%
                          </div>
                        </div>
                        <div style={{ flex: '1 1 45%' }}>
                          <div style={{ fontSize: '10px', color: textSecondary, marginBottom: 4 }}>Stop Loss</div>
                          <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#ff4d4f' }}>
                            {strategy.slPercent || 0.5}%
                          </div>
                        </div>
                      </div>
                      <div style={{ marginTop: 8, fontSize: '11px', color: textSecondary, fontStyle: 'italic' }}>
                        💡 TP/SL tự động theo chiến lược - Lệnh sẽ tự đóng khi đạt mục tiêu
                      </div>
                    </div>
                  </Card>
                );
              })()}

              {/* Market Info */}
              <Card
                size="small"
                style={{
                  background: isDark ? '#2b3139' : '#f5f5f5',
                  border: `1px solid ${borderColor}`,
                  marginBottom: 16
                }}
                title={<span style={{ color: textColor, fontSize: '13px' }}>Thông Tin Thị Trường</span>}
              >
                {ticker ? (
                  <div>
                    <div style={{ marginBottom: 8 }}>
                      <div style={{ fontSize: '20px', fontWeight: 'bold', color: textColor, marginBottom: 4 }}>
                        ${ticker.price.toFixed(2)}
                      </div>
                      <div style={{ display: 'flex', gap: 16, fontSize: '12px' }}>
                        <span style={{ color: priceChange >= 0 ? '#52c41a' : '#ff4d4f' }}>
                          {priceChange >= 0 ? <RiseOutlined /> : <FallOutlined />}
                          {priceChange >= 0 ? '+' : ''}{priceChange.toFixed(2)}% (1m)
                        </span>
                        {priceChange24h !== 0 && (
                          <span style={{ color: priceChange24h >= 0 ? '#52c41a' : '#ff4d4f' }}>
                            {priceChange24h >= 0 ? '+' : ''}{priceChange24h.toFixed(2)}% (24h)
                          </span>
                        )}
                      </div>
                    </div>
                    {ticker.high && ticker.low && (
                      <div style={{ fontSize: '11px', color: textSecondary }}>
                        <div>24h High: <span style={{ color: '#52c41a' }}>${ticker.high.toFixed(2)}</span></div>
                        <div>24h Low: <span style={{ color: '#ff4d4f' }}>${ticker.low.toFixed(2)}</span></div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div style={{ color: textSecondary, fontSize: '12px' }}>Đang tải dữ liệu...</div>
                )}
              </Card>

              {/* Manual Order Buttons - Chỉ hiện khi đã bấm "Bắt Đầu" */}
              {manualTradingActive && (
                <Card
                  size="small"
                  style={{
                    background: isDark ? '#2b3139' : '#f5f5f5',
                    border: `1px solid ${borderColor}`,
                    marginBottom: 16
                  }}
                  title={
                    <span style={{ color: textColor, fontSize: '13px' }}>
                      Đặt Lệnh {selectedStrategy ? `(${strategies.find(s => s._id === selectedStrategy)?.name})` : ''}
                    </span>
                  }
                >
                  <Space direction="vertical" style={{ width: '100%' }} size="middle">
                    <Button
                      type="primary"
                      danger={false}
                      icon={<ArrowUpOutlined />}
                      onClick={() => handlePlaceManualOrder('LONG')}
                      block
                      size="large"
                      loading={manualOrderLoading}
                      disabled={!selectedStrategy || !ticker || manualOrderLoading}
                      style={{
                        height: '48px',
                        fontSize: '16px',
                        fontWeight: 'bold',
                        background: 'linear-gradient(135deg, #52c41a 0%, #389e0d 100%)',
                        border: 'none',
                        boxShadow: '0 2px 8px rgba(82, 196, 26, 0.3)',
                      }}
                    >
                      <Space>
                        <ArrowUpOutlined />
                        <span>Mua LONG (Thị trường tăng)</span>
                      </Space>
                    </Button>
                    
                    <Button
                      type="primary"
                      danger
                      icon={<ArrowDownOutlined />}
                      onClick={() => handlePlaceManualOrder('SHORT')}
                      block
                      size="large"
                      loading={manualOrderLoading}
                      disabled={!selectedStrategy || !ticker || manualOrderLoading}
                      style={{
                        height: '48px',
                        fontSize: '16px',
                        fontWeight: 'bold',
                        background: 'linear-gradient(135deg, #ff4d4f 0%, #cf1322 100%)',
                        border: 'none',
                        boxShadow: '0 2px 8px rgba(255, 77, 79, 0.3)',
                      }}
                    >
                      <Space>
                        <ArrowDownOutlined />
                        <span>Bán SHORT (Thị trường giảm)</span>
                      </Space>
                    </Button>
                  </Space>
                  <div style={{ marginTop: 12, fontSize: '11px', color: textSecondary, textAlign: 'center' }}>
                    ⚠️ Chỉ đặt lệnh khi đã bấm "Bắt Đầu Trading"
                  </div>
                </Card>
              )}

            </>
          )}

          {/* AI Auto Settings */}
          {autoTradingMode === 'ai_auto' && (
            <Card
              size="small"
              style={{
                background: isDark ? '#2b3139' : '#f5f5f5',
                border: `1px solid ${borderColor}`,
                marginBottom: 20
              }}
              title={<span style={{ color: textColor, fontSize: '13px' }}>Cài Đặt AI</span>}
            >
              <div>
                <label style={{ color: textSecondary, display: 'block', marginBottom: 8, fontSize: '12px' }}>
                  Chọn AI Model
                </label>
                <Select
                  value={selectedAiModel || 'default'}
                  onChange={setSelectedAiModel}
                  style={{ width: '100%' }}
                  placeholder="Chọn AI Model"
                  size="large"
                >
                  <Select.Option value="default">Default AI Model (Tự động)</Select.Option>
                  {aiModels.map((model) => (
                    <Select.Option key={model._id} value={model._id}>
                      {model.name} {model.description ? `- ${model.description}` : ''}
                    </Select.Option>
                  ))}
                </Select>
                <div style={{ marginTop: 8, fontSize: '11px', color: textSecondary, lineHeight: '1.5' }}>
                  ⚡ AI sẽ tự phân tích thị trường và đặt lệnh<br/>
                  🎯 Cắt lỗ sớm và lời nhiều hơn theo dự đoán<br/>
                  📊 TP/SL được tối ưu dựa trên volatility
                </div>
              </div>
            </Card>
          )}

          {/* Start/Stop Button */}
          <Button
            type={(autoTradingActive || manualTradingActive) ? 'default' : 'primary'}
            danger={(autoTradingActive || manualTradingActive)}
            icon={(autoTradingActive || manualTradingActive) ? <PauseCircleOutlined /> : autoTradingMode === 'ai_auto' ? <ThunderboltOutlined /> : <SettingOutlined />}
            onClick={(autoTradingActive || manualTradingActive) ? handleStopAutoTrading : handleStartAutoTrading}
            block
            size="large"
            disabled={autoTradingMode === 'manual' ? !selectedStrategy : !selectedStrategy}
            style={{ 
              marginBottom: 16,
              height: '48px',
              fontSize: '16px',
              fontWeight: 'bold',
              borderRadius: '6px',
              boxShadow: (autoTradingActive || manualTradingActive) ? 'none' : autoTradingMode === 'ai_auto' ? '0 2px 8px rgba(24, 144, 255, 0.4)' : '0 2px 8px rgba(82, 196, 26, 0.3)',
              transition: 'all 0.3s',
              background: (autoTradingActive || manualTradingActive) ? undefined : autoTradingMode === 'ai_auto' ? 'linear-gradient(135deg, #1890ff 0%, #096dd9 100%)' : undefined,
              border: autoTradingMode === 'ai_auto' && !autoTradingActive ? 'none' : undefined,
            }}
          >
            {(autoTradingActive || manualTradingActive) ? (
              <Space>
                <PauseCircleOutlined />
                <span>{autoTradingMode === 'ai_auto' ? 'Dừng AI Trading' : 'Dừng Trading'}</span>
              </Space>
            ) : autoTradingMode === 'ai_auto' ? (
              <Space>
                <ThunderboltOutlined />
                <span>Bắt Đầu AI Trading</span>
              </Space>
            ) : (
              <Space>
                <PlayCircleOutlined />
                <span>Bắt Đầu Trading</span>
              </Space>
            )}
          </Button>

          {/* Statistics */}
          <Card 
            size="small" 
            style={{ 
              background: isDark ? '#2b3139' : '#f5f5f5', 
              border: `1px solid ${borderColor}`,
              marginTop: 16
            }}
          >
            <Statistic
              title={<span style={{ color: textSecondary }}>Tổng PnL</span>}
              value={totalPnL}
              precision={2}
              valueStyle={{ 
                color: totalPnL >= 0 ? '#52c41a' : '#ff4d4f',
                fontSize: '20px'
              }}
              prefix="$"
            />
            <Statistic
              title={<span style={{ color: textSecondary }}>Số lệnh mở</span>}
              value={openTrades.length}
              valueStyle={{ color: textColor, fontSize: '16px' }}
              style={{ marginTop: 12 }}
            />
          </Card>
        </div>
      </Sider>
    </Layout>
  );
};

export default BinanceStyleInterface;

