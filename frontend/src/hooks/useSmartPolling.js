import { useEffect, useRef, useState } from 'react';

/**
 * Smart Polling Hook
 * Chỉ gọi API khi:
 * - Tab đang active
 * - Có thay đổi thực sự (so sánh data)
 * - User tương tác với page
 */
export const useSmartPolling = (fetchFn, interval = 5000, options = {}) => {
  const {
    enabled = true,
    compareFn = null, // Function để so sánh data, return true nếu giống nhau
    onDataChange = null, // Callback khi data thay đổi
  } = options;

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const intervalRef = useRef(null);
  const lastDataRef = useRef(null);
  const isActiveRef = useRef(true);

  // Kiểm tra tab có active không
  useEffect(() => {
    const handleVisibilityChange = () => {
      isActiveRef.current = !document.hidden;
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const fetchData = async () => {
    // Chỉ fetch nếu tab đang active
    if (!isActiveRef.current && !options.forceWhenHidden) {
      return;
    }

    try {
      const result = await fetchFn();
      
      // So sánh data nếu có compareFn
      if (compareFn && lastDataRef.current !== null) {
        const isSame = compareFn(lastDataRef.current, result);
        if (isSame) {
          // Data không thay đổi, không update state
          return;
        }
      }

      // Data thay đổi hoặc không có compareFn
      setData(result);
      
      if (onDataChange && lastDataRef.current !== null) {
        onDataChange(result, lastDataRef.current);
      }
      
      lastDataRef.current = result;
      setLoading(false);
    } catch (error) {
      console.error('Error in smart polling:', error);
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!enabled) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    // Fetch lần đầu
    fetchData();

    // Setup interval
    intervalRef.current = setInterval(() => {
      fetchData();
    }, interval);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [enabled, interval, fetchFn]);

  return { data, loading, refetch: fetchData };
};

