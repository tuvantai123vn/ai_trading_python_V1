import axiosClient from './axiosClient';

export const aiApi = {
  getSimpleSignal: (strategyId, symbol, timeframe = '5m') => {
    return axiosClient.get('/ai/simple-signal', {
      params: { strategyId, symbol, timeframe },
    });
  },
  
  createSample: (data) => {
    return axiosClient.post('/ai/samples', data);
  },
  
  retrain: (strategyId) => {
    return axiosClient.post('/ai/retrain', { strategyId });
  },
  
  getMetrics: (strategyId, window = 'all') => {
    return axiosClient.get('/ai/metrics', { params: { strategyId, window } });
  },
  
  getSamples: (strategyId = null, limit = 100, skip = 0) => {
    return axiosClient.get('/ai/samples', {
      params: { strategyId, limit, skip },
    });
  },
  
  getModelConfigs: (strategyId = null) => {
    return axiosClient.get('/ai/models', {
      params: { strategyId },
    });
  },
};

