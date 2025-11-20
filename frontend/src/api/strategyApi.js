import axiosClient from './axiosClient';

export const strategyApi = {
  getStrategies: () => {
    return axiosClient.get('/strategies');
  },
  
  getStrategy: (id) => {
    return axiosClient.get(`/strategies/${id}`);
  },
  
  createStrategy: (data) => {
    return axiosClient.post('/strategies', data);
  },
  
  updateStrategy: (id, data) => {
    return axiosClient.put(`/strategies/${id}`, data);
  },
  
  deleteStrategy: (id) => {
    return axiosClient.delete(`/strategies/${id}`);
  },
  
  simulateCompound: (id, numTrades = 100, winRate = 0.6) => {
    return axiosClient.post(`/strategies/${id}/simulate-compound`, {
      numTrades,
      winRate,
    });
  },
  toggleAutoTrading: (id, data) => {
    return axiosClient.put(`/strategies/${id}/auto-trading`, data);
  },
  pauseResume: (id, paused) => {
    return axiosClient.put(`/strategies/${id}/pause`, { paused });
  },
};

