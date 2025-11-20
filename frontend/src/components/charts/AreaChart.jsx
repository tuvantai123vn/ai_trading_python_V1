import React from 'react';
import {
  AreaChart as RechartsAreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';

/**
 * Area Chart Component
 */
const AreaChart = ({ data, timeframe, symbol, trades = [] }) => {
  const chartData = data.slice(-100).map((k) => ({
    time: new Date(k.openTime).toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit' 
    }),
    timestamp: k.openTime,
    price: k.close,
  }));

  const prices = chartData.map(d => d.price);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const padding = (maxPrice - minPrice) * 0.1;

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div style={{
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          padding: '10px',
          border: '1px solid #ccc',
          borderRadius: '4px',
        }}>
          <p style={{ margin: 0 }}>{data.time}</p>
          <p style={{ margin: '5px 0' }}>Price: ${data.price.toFixed(2)}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <ResponsiveContainer width="100%" height={500}>
      <RechartsAreaChart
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
        <Area
          type="monotone"
          dataKey="price"
          stroke="#1890ff"
          fill="#1890ff"
          fillOpacity={0.3}
        />
        
        {/* Vẽ các lệnh */}
        {trades.map((trade, index) => (
          <React.Fragment key={trade._id || index}>
            <ReferenceLine
              y={trade.entryPrice}
              stroke={trade.side === 'LONG' ? '#52c41a' : '#ff4d4f'}
              strokeWidth={2}
              strokeDasharray="5 5"
            />
            {trade.tpPrice && (
              <ReferenceLine
                y={trade.tpPrice}
                stroke="#52c41a"
                strokeWidth={1.5}
                strokeDasharray="3 3"
              />
            )}
            {trade.slPrice && (
              <ReferenceLine
                y={trade.slPrice}
                stroke="#ff4d4f"
                strokeWidth={1.5}
                strokeDasharray="3 3"
              />
            )}
          </React.Fragment>
        ))}
      </RechartsAreaChart>
    </ResponsiveContainer>
  );
};

export default AreaChart;

