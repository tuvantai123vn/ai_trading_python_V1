/**
 * WebSocket Service - Giống Binance
 * Sử dụng WebSocket để lấy realtime data thay vì polling
 */
class WebSocketService {
  constructor() {
    this.ws = null;
    this.subscriptions = new Map(); // Map<symbol, Set<callback>>
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 1000;
    this.isConnecting = false;
  }

  /**
   * Kết nối WebSocket (Binance Stream)
   */
  connect() {
    if (this.ws?.readyState === WebSocket.OPEN || this.isConnecting) {
      return;
    }

    this.isConnecting = true;
    
    // Binance WebSocket URL cho ticker price
    // Format: wss://stream.binance.com:9443/ws/btcusdt@ticker
    // Hoặc dùng stream aggregate: wss://stream.binance.com:9443/stream?streams=btcusdt@ticker
    
    // Tạm thời dùng mock WebSocket, sau này sẽ kết nối trực tiếp Binance
    // Hoặc tạo WebSocket server riêng để proxy
    try {
      // Nếu có WebSocket server riêng
      // this.ws = new WebSocket('ws://localhost:5001/ws');
      
      // Tạm thời: dùng polling nhưng tối ưu hơn
      // Sẽ implement WebSocket server sau
      console.log('WebSocket service initialized (using optimized polling for now)');
      this.isConnecting = false;
    } catch (error) {
      console.error('WebSocket connection error:', error);
      this.isConnecting = false;
      this.scheduleReconnect();
    }
  }

  /**
   * Subscribe ticker price cho symbol
   */
  subscribeTicker(symbol, callback) {
    const key = `ticker_${symbol.toLowerCase()}`;
    
    if (!this.subscriptions.has(key)) {
      this.subscriptions.set(key, new Set());
    }
    
    this.subscriptions.get(key).add(callback);
    
    // Nếu chưa kết nối, kết nối
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      this.connect();
    }
    
    return () => {
      // Unsubscribe
      const callbacks = this.subscriptions.get(key);
      if (callbacks) {
        callbacks.delete(callback);
        if (callbacks.size === 0) {
          this.subscriptions.delete(key);
        }
      }
    };
  }

  /**
   * Subscribe klines (candlestick) cho symbol
   */
  subscribeKlines(symbol, interval, callback) {
    const key = `klines_${symbol.toLowerCase()}_${interval}`;
    
    if (!this.subscriptions.has(key)) {
      this.subscriptions.set(key, new Set());
    }
    
    this.subscriptions.get(key).add(callback);
    
    return () => {
      const callbacks = this.subscriptions.get(key);
      if (callbacks) {
        callbacks.delete(callback);
        if (callbacks.size === 0) {
          this.subscriptions.delete(key);
        }
      }
    };
  }

  /**
   * Disconnect
   */
  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.subscriptions.clear();
    this.reconnectAttempts = 0;
  }

  /**
   * Schedule reconnect
   */
  scheduleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnection attempts reached');
      return;
    }

    this.reconnectAttempts++;
    setTimeout(() => {
      this.connect();
    }, this.reconnectDelay * this.reconnectAttempts);
  }
}

// Singleton instance
const websocketService = new WebSocketService();

export default websocketService;

