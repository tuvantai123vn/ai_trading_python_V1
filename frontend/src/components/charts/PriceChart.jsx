import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const PriceChart = ({ data }) => {
  // Format data for chart
  const chartData = data.map((k) => ({
    time: new Date(k.openTime).toLocaleTimeString(),
    open: k.open,
    high: k.high,
    low: k.low,
    close: k.close,
  }));

  return (
    <ResponsiveContainer width="100%" height={400}>
      <LineChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="time" />
        <YAxis />
        <Tooltip />
        <Legend />
        <Line type="monotone" dataKey="close" stroke="#8884d8" name="Close Price" />
      </LineChart>
    </ResponsiveContainer>
  );
};

export default PriceChart;

