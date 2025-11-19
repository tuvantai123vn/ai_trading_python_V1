import { Spin } from 'antd';

const LoadingSpinner = ({ size = 'large' }) => {
  return (
    <div style={{ textAlign: 'center', padding: '50px' }}>
      <Spin size={size} />
    </div>
  );
};

export default LoadingSpinner;

