import axiosClient from './axiosClient';

export const accountApi = {
  getAccounts: () => {
    return axiosClient.get('/accounts');
  },
  
  initDemoAccount: () => {
    return axiosClient.post('/accounts/demo/init');
  },
  
  connectLiveAccount: (apiKey, apiSecret) => {
    return axiosClient.post('/accounts/live/connect', { apiKey, apiSecret });
  },
  
  activateAccount: (id) => {
    return axiosClient.patch(`/accounts/${id}/activate`);
  },
  
  deactivateAccount: (id) => {
    return axiosClient.patch(`/accounts/${id}/deactivate`);
  },
};

