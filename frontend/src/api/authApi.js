import axiosClient from './axiosClient';

export const authApi = {
  register: (email, password) => {
    return axiosClient.post('/auth/register', { email, password });
  },
  
  login: (email, password) => {
    return axiosClient.post('/auth/login', { email, password });
  },
  
  me: () => {
    return axiosClient.get('/auth/me');
  },
};

