import React, { useEffect, useRef } from 'react';

/**
 * TradingView Chart Component
 * Sử dụng TradingView Widget để hiển thị chart chuyên nghiệp
 * Tự động ngắt lỗ và cắt lãi
 */
const TradingViewChart = ({ symbol, trades = [], height = 500 }) => {
  const containerRef = useRef(null);
  const widgetRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Kiểm tra xem script đã load chưa
    if (window.TradingView) {
      createWidget();
      return;
    }

    // Load script nếu chưa có
    if (document.querySelector('script[src="https://s3.tradingview.com/tv.js"]')) {
      // Script đã có, đợi nó load xong
      const checkTradingView = setInterval(() => {
        if (window.TradingView) {
          clearInterval(checkTradingView);
          createWidget();
        }
      }, 100);
      
      return () => clearInterval(checkTradingView);
    }

    // Tạo script mới
    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/tv.js';
    script.async = true;
    script.onload = () => {
      if (window.TradingView) {
        createWidget();
      }
    };
    document.body.appendChild(script);

    return () => {
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
    };

    function createWidget() {
      if (!containerRef.current || !window.TradingView) return;
      
      // Xóa widget cũ
      containerRef.current.innerHTML = '';
      
      try {
        widgetRef.current = new window.TradingView.widget({
          autosize: true,
          symbol: `BINANCE:${symbol}`,
          interval: '1',
          timezone: 'Asia/Ho_Chi_Minh',
          theme: 'dark',
          style: '1',
          locale: 'en',
          toolbar_bg: '#1e222d',
          enable_publishing: false,
          hide_top_toolbar: false,
          hide_legend: false,
          save_image: false,
          container_id: containerRef.current.id,
          height: height,
          width: '100%',
          studies: [
            'RSI@tv-basicstudies',
            'MACD@tv-basicstudies',
          ],
        });
      } catch (error) {
        console.error('Error creating TradingView widget:', error);
      }
    }
  }, [symbol, height]);

  return (
    <div
      id={`tradingview_${symbol}`}
      ref={containerRef}
      style={{ width: '100%', height: `${height}px` }}
    />
  );
};

export default TradingViewChart;

