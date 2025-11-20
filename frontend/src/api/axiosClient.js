/**
 * Axios client configuration
 */
import axios from 'axios';

const axiosClient = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: thêm token
axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor: xử lý lỗi
axiosClient.interceptors.response.use(
  (response) => {
    // Chỉ kiểm tra HTML nếu status code không phải 2xx
    if (response.status < 200 || response.status >= 300) {
      const contentType = response.headers['content-type'] || '';
      if (contentType.includes('text/html')) {
        // Response là HTML với status code lỗi, có thể là error page
        console.warn('Received HTML response with error status:', response.status);
        // KHÔNG redirect ngay, để error handler xử lý
        return Promise.reject(new Error('Invalid response format - HTML received'));
      }
    }
    
    // Nếu response.data là string, thử parse JSON
    if (typeof response.data === 'string') {
      // Kiểm tra nếu là HTML (chỉ khi có dấu hiệu rõ ràng)
      if (response.data.trim().startsWith('<!DOCTYPE') || response.data.trim().startsWith('<html')) {
        console.warn('Received HTML string in response.data');
        // KHÔNG redirect ngay, chỉ reject để error handler xử lý
        return Promise.reject(new Error('Invalid response format - HTML string received'));
      }
      // Nếu là string JSON hợp lệ, parse nó
      try {
        const parsed = JSON.parse(response.data);
        return parsed;
      } catch (e) {
        // Không phải JSON hợp lệ, nhưng không chắc là HTML
        // Trả về string gốc để component tự xử lý
        return response.data;
      }
    }
    
    // Response.data là object hợp lệ
    return response.data;
  },
  async (error) => {
    // Retry logic cho connection errors
    const config = error.config;
    if (
      !error.response &&
      error.code === 'ECONNREFUSED' &&
      config &&
      !config.__isRetryRequest
    ) {
      config.__isRetryRequest = true;
      // Retry sau 1 giây
      await new Promise((resolve) => setTimeout(resolve, 1000));
      return axiosClient(config);
    }

    // CHỈ redirect khi thực sự là 401 Unauthorized
    if (error.response?.status === 401) {
      console.warn('401 Unauthorized - redirecting to login');
      localStorage.removeItem('token');
      // Chỉ redirect nếu không đang ở trang login
      if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
        window.location.href = '/login';
      }
      return Promise.reject(error);
    }

    // Xử lý khi response là HTML với status code lỗi (có thể là 401 nhưng không có status)
    if (error.response) {
      const contentType = error.response.headers['content-type'] || '';
      // Chỉ redirect nếu là HTML VÀ status code là 401 hoặc 403
      if (
        contentType.includes('text/html') &&
        (error.response.status === 401 || error.response.status === 403)
      ) {
        console.warn('Received HTML response with 401/403 - redirecting to login');
        localStorage.removeItem('token');
        if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
          window.location.href = '/login';
        }
        return Promise.reject(new Error('Unauthorized - redirecting to login'));
      }
    }

    // Log lỗi connection để debug
    if (error.code === 'ECONNREFUSED' || error.message?.includes('Network Error')) {
      console.warn('Backend connection error. Make sure backend is running on port 5001');
    }

    return Promise.reject(error);
  }
);

export default axiosClient;

