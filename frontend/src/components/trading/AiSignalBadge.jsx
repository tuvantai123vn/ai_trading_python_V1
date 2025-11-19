import { Tag, Space } from 'antd';

const AiSignalBadge = ({ signal }) => {
  const getColor = (direction) => {
    if (direction === 'LONG') return 'green';
    if (direction === 'SHORT') return 'red';
    return 'default';
  };

  const getConfidenceColor = (confidence) => {
    if (confidence >= 0.7) return 'success';
    if (confidence >= 0.5) return 'warning';
    return 'error';
  };

  return (
    <Space>
      <Tag color={getColor(signal.suggestedDirection)}>
        {signal.suggestedDirection}
      </Tag>
      <Tag color={getConfidenceColor(signal.confidence)}>
        Confidence: {(signal.confidence * 100).toFixed(0)}%
      </Tag>
    </Space>
  );
};

export default AiSignalBadge;

