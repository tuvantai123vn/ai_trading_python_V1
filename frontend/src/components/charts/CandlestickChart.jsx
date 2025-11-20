import React from 'react';
import {
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';

/**
 * Candlestick Chart Component với realtime updates
 * Sử dụng Line chart với custom styling để hiển thị OHLC
 * Hiển thị các lệnh (entry, TP, SL) trên chart
 */
const CandlestickChart = ({ data, timeframe, symbol, trades = [] }) => {
  // Format data cho chart
  const chartData = data.slice(-100).map((k) => {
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
      // Để vẽ candlestick, dùng high và low cho wick, close cho giá hiện tại
      price: k.close,
    };
  });

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.95)',
            padding: '10px',
            border: '1px solid #ccc',
            borderRadius: '4px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
          }}
        >
          <p style={{ margin: 0, fontWeight: 'bold' }}>{data.time}</p>
          <p style={{ margin: '5px 0', color: data.isBullish ? '#26a69a' : '#ef5350' }}>
            <strong>O:</strong> {data.open.toFixed(2)} | <strong>H:</strong> {data.high.toFixed(2)}
          </p>
          <p style={{ margin: '5px 0', color: data.isBullish ? '#26a69a' : '#ef5350' }}>
            <strong>L:</strong> {data.low.toFixed(2)} | <strong>C:</strong> {data.close.toFixed(2)}
          </p>
          <p style={{ margin: '5px 0', fontSize: '12px', color: '#666' }}>
            Volume: {data.volume.toFixed(2)}
          </p>
        </div>
      );
    }
    return null;
  };

  // Tính domain cho Y axis
  const prices = chartData.map(d => [d.low, d.high]).flat();
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const padding = (maxPrice - minPrice) * 0.1;

  return (
    <ResponsiveContainer width="100%" height={500}>
      <ComposedChart
        data={chartData}
        margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis
          dataKey="time"
          tick={{ fontSize: 11 }}
          interval={Math.floor(chartData.length / 10)}
        />
        <YAxis
          domain={[minPrice - padding, maxPrice + padding]}
          tick={{ fontSize: 12 }}
          tickFormatter={(value) => value.toFixed(2)}
        />
        <Tooltip content={<CustomTooltip />} />
        {/* Line cho giá close (màu xanh/đỏ tùy bullish/bearish) */}
        <Line
          type="monotone"
          dataKey="close"
          stroke="#8884d8"
          strokeWidth={2}
          dot={false}
          name="Close Price"
        />
        {/* Reference line cho giá hiện tại */}
        {chartData.length > 0 && (
          <ReferenceLine
            y={chartData[chartData.length - 1].close}
            stroke="#52c41a"
            strokeDasharray="3 3"
            label={{ value: `Current: $${chartData[chartData.length - 1].close.toFixed(2)}`, position: 'right' }}
          />
        )}
        
        {/* Vẽ các lệnh đang mở: Entry, TP, SL */}
        {trades.map((trade, index) => (
          <React.Fragment key={trade._id || index}>
            {/* Entry Price */}
            <ReferenceLine
              y={trade.entryPrice}
              stroke={trade.side === 'LONG' ? '#52c41a' : '#ff4d4f'}
              strokeWidth={2}
              strokeDasharray="5 5"
              label={{ 
                value: `Entry (${trade.side}): $${trade.entryPrice.toFixed(2)}`, 
                position: 'right',
                fill: trade.side === 'LONG' ? '#52c41a' : '#ff4d4f'
              }}
            />
            {/* TP Price */}
            {trade.tpPrice && (
              <ReferenceLine
                y={trade.tpPrice}
                stroke="#52c41a"
                strokeWidth={1.5}
                strokeDasharray="3 3"
                label={{ 
                  value: `TP: $${trade.tpPrice.toFixed(2)}`, 
                  position: 'right',
                  fill: '#52c41a'
                }}
              />
            )}
            {/* SL Price */}
            {trade.slPrice && (
              <ReferenceLine
                y={trade.slPrice}
                stroke="#ff4d4f"
                strokeWidth={1.5}
                strokeDasharray="3 3"
                label={{ 
                  value: `SL: $${trade.slPrice.toFixed(2)}`, 
                  position: 'right',
                  fill: '#ff4d4f'
                }}
              />
            )}
          </React.Fragment>
        ))}
      </ComposedChart>
    </ResponsiveContainer>
  );
};

export default CandlestickChart;

