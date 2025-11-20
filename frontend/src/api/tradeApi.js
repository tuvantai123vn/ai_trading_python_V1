import axiosClient from './axiosClient';

export const tradeApi = {
  getOpenTrades: () => {
    return axiosClient.get('/trades/open');
  },
  
  getHistory: (limit = 100, skip = 0) => {
    return axiosClient.get('/trades/history', { params: { limit, skip } });
  },
  
  openTrade: (data) => {
    return axiosClient.post('/trades/open', data);
  },
  
  closeTrade: (id, exitPrice = null) => {
    return axiosClient.post(`/trades/${id}/close`, { exitPrice });
  },
  
  getStats: () => {
    return axiosClient.get('/trades/stats/summary');
  },
  
  getDetailedStats: () => {
    return axiosClient.get('/trades/stats/detailed');
  },
};

