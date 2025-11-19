import axiosClient from './axiosClient';

export const marketApi = {
  getSymbols: (mode = 'DEMO') => {
    return axiosClient.get('/market/symbols', { params: { mode } });
  },
  
  getKlines: (symbol, timeframe = '15m', limit = 500, mode = 'DEMO') => {
    return axiosClient.get('/market/klines', {
      params: { symbol, timeframe, limit, mode },
    });
  },
  
  getTicker: (symbol, mode = 'DEMO') => {
    return axiosClient.get('/market/ticker', { params: { symbol, mode } });
  },
};

