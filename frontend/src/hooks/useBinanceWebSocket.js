import { useState, useEffect, useRef } from 'react';

/**
 * Hook sử dụng Binance WebSocket để lấy realtime data
 * Giảm thiểu API calls bằng cách dùng WebSocket stream
 */
export const useBinanceWebSocket = (symbol, enabled = true) => {
  const [ticker, setTicker] = useState(null);
  const [loading, setLoading] = useState(true);
  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const lastPriceRef = useRef(null);

  useEffect(() => {
    if (!symbol || !enabled) {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      return;
    }

    // Binance WebSocket URL cho ticker
    // Format: wss://stream.binance.com:9443/ws/btcusdt@ticker
    const streamName = `${symbol.toLowerCase()}@ticker`;
    const wsUrl = `wss://stream.binance.com:9443/ws/${streamName}`;

    const connect = () => {
      try {
        const ws = new WebSocket(wsUrl);
        
        ws.onopen = () => {
          console.log(`WebSocket connected for ${symbol}`);
          setLoading(false);
          // Clear reconnect timeout
          if (reconnectTimeoutRef.current) {
            clearTimeout(reconnectTimeoutRef.current);
            reconnectTimeoutRef.current = null;
          }
        };

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            
            // Chỉ update nếu giá thay đổi (tránh re-render không cần thiết)
            if (data.c && data.c !== lastPriceRef.current) {
              lastPriceRef.current = data.c;
              
              setTicker({
                symbol: data.s,
                price: parseFloat(data.c), // Current price
                change: parseFloat(data.P), // Price change percent
                high: parseFloat(data.h), // 24h high
                low: parseFloat(data.l), // 24h low
                volume: parseFloat(data.v), // 24h volume
                timestamp: Date.now(),
              });
            }
          } catch (error) {
            console.error('Error parsing WebSocket message:', error);
          }
        };

        ws.onerror = (error) => {
          console.error('WebSocket error:', error);
          setLoading(false);
        };

        ws.onclose = () => {
          console.log(`WebSocket closed for ${symbol}`);
          // Auto reconnect sau 3 giây
          if (enabled) {
            reconnectTimeoutRef.current = setTimeout(() => {
              connect();
            }, 3000);
          }
        };

        wsRef.current = ws;
      } catch (error) {
        console.error('Error creating WebSocket:', error);
        setLoading(false);
        // Fallback: retry sau 5 giây
        reconnectTimeoutRef.current = setTimeout(() => {
          connect();
        }, 5000);
      }
    };

    // Initial connection
    connect();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
    };
  }, [symbol, enabled]);

  return { ticker, loading };
};

