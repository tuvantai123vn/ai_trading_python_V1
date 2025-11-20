import { useState, useEffect, useRef } from 'react';
import { marketApi } from '../api/marketApi';
import { useBinanceWebSocket } from './useBinanceWebSocket';
import { message } from 'antd';

/**
 * Hook để lấy market data realtime
 * Sử dụng WebSocket cho ticker (realtime) và polling cho klines (ít thay đổi hơn)
 */
export const useRealtimeMarketData = (symbol, timeframe = '5m', enabled = true) => {
  const [klines, setKlines] = useState([]);
  const [loading, setLoading] = useState(true);
  const intervalRef = useRef(null);
  const lastKlinesRef = useRef(null);
  const isActiveRef = useRef(true);

  // Sử dụng WebSocket cho ticker (realtime, không cần polling)
  const { ticker: wsTicker, loading: wsLoading } = useBinanceWebSocket(symbol, enabled);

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

  const loadKlines = async () => {
    // Chỉ load nếu tab đang active
    if (!isActiveRef.current) {
      return;
    }

    try {
      const klinesRes = await marketApi.getKlines(symbol, timeframe, 200);
      
      // So sánh với data cũ để tránh update không cần thiết
      const newKlines = klinesRes.data;
      if (lastKlinesRef.current) {
        // Chỉ update nếu có nến mới (so sánh nến cuối cùng)
        const lastOld = lastKlinesRef.current[lastKlinesRef.current.length - 1];
        const lastNew = newKlines[newKlines.length - 1];
        
        if (lastOld && lastNew && lastOld[0] === lastNew[0]) {
          // Nến cuối cùng giống nhau, chỉ update nến cuối (có thể giá đã thay đổi)
          const updatedKlines = [...lastKlinesRef.current];
          updatedKlines[updatedKlines.length - 1] = lastNew;
          setKlines(updatedKlines);
          lastKlinesRef.current = updatedKlines;
          return;
        }
      }
      
      setKlines(newKlines);
      lastKlinesRef.current = newKlines;
      setLoading(false);
    } catch (error) {
      console.error('Error loading klines:', error);
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!symbol || !enabled) return;

    // Load klines lần đầu
    loadKlines();

    // Tính interval dựa trên timeframe (tăng lên để giảm tải server)
    // Klines không cần update quá thường xuyên vì chỉ thay đổi khi có nến mới
    let interval = 30000; // 30 giây mặc định
    if (timeframe === '1m') interval = 60000; // 1 phút cho 1m (chờ nến mới)
    else if (timeframe === '3m') interval = 180000; // 3 phút cho 3m
    else if (timeframe === '5m') interval = 300000; // 5 phút cho 5m
    else if (timeframe === '15m') interval = 900000; // 15 phút cho 15m
    else interval = 1800000; // 30 phút cho timeframe lớn hơn

    // Setup interval để update klines (ít thường xuyên hơn)
    intervalRef.current = setInterval(() => {
      loadKlines();
    }, interval);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [symbol, timeframe, enabled]);

  return { 
    klines, 
    ticker: wsTicker, // Dùng WebSocket ticker (realtime)
    loading: loading || wsLoading, 
    refresh: loadKlines 
  };
};

