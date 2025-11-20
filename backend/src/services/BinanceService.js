/**
 * BinanceService
 * Tích hợp với Binance Futures API (Testnet và Live)
 * CẢNH BÁO: Live trading dùng tiền thật, rủi ro mất vốn
 */
const axios = require('axios');
const crypto = require('crypto');
const { binanceTestnet, binanceLive } = require('../config/env');
const logger = require('../utils/logger');

class BinanceService {
  /**
   * Tạo signature cho Binance API
   */
  static createSignature(queryString, secret) {
    return crypto
      .createHmac('sha256', secret)
      .update(queryString)
      .digest('hex');
  }
  
  /**
   * Lấy config theo mode (DEMO hoặc LIVE)
   */
  static getConfig(mode) {
    if (mode === 'LIVE') {
      return binanceLive;
    }
    return binanceTestnet;
  }
  
  /**
   * Lấy danh sách symbol futures
   */
  static async getSymbols(mode = 'DEMO') {
    try {
      const config = this.getConfig(mode);
      const response = await axios.get(`${config.baseUrl}/fapi/v1/exchangeInfo`);
      
      return response.data.symbols
        .filter(s => s.status === 'TRADING' && s.contractType === 'PERPETUAL')
        .map(s => ({
          symbol: s.symbol,
          baseAsset: s.baseAsset,
          quoteAsset: s.quoteAsset,
          pricePrecision: s.pricePrecision,
          quantityPrecision: s.quantityPrecision,
        }));
    } catch (error) {
      logger.error('Binance getSymbols error:', error.message);
      throw new Error('Failed to fetch symbols from Binance');
    }
  }
  
  /**
   * Lấy klines (candlestick data)
   */
  static async getKlines(symbol, interval, limit = 500, mode = 'DEMO') {
    try {
      const config = this.getConfig(mode);
      const response = await axios.get(`${config.baseUrl}/fapi/v1/klines`, {
        params: {
          symbol,
          interval,
          limit,
        },
      });
      
      return response.data.map(k => ({
        openTime: new Date(k[0]),
        open: parseFloat(k[1]),
        high: parseFloat(k[2]),
        low: parseFloat(k[3]),
        close: parseFloat(k[4]),
        volume: parseFloat(k[5]),
        closeTime: new Date(k[6]),
      }));
    } catch (error) {
      logger.error('Binance getKlines error:', error.message);
      throw new Error(`Failed to fetch klines: ${error.message}`);
    }
  }
  
  /**
   * Lấy ticker price
   */
  static async getTickerPrice(symbol, mode = 'DEMO') {
    try {
      if (!symbol) {
        throw new Error('Symbol is required');
      }
      
      const config = this.getConfig(mode);
      const response = await axios.get(`${config.baseUrl}/fapi/v1/ticker/price`, {
        params: { symbol },
        timeout: 5000, // 5 seconds timeout
      });
      
      if (!response.data || !response.data.price) {
        throw new Error(`Invalid ticker response for ${symbol}`);
      }
      
      const price = parseFloat(response.data.price);
      if (isNaN(price) || price <= 0) {
        throw new Error(`Invalid price for ${symbol}: ${response.data.price}`);
      }
      
      return {
        symbol: response.data.symbol || symbol,
        price: price,
      };
    } catch (error) {
      logger.error(`Binance getTickerPrice error for ${symbol}:`, error.message);
      // Trả về giá mặc định thay vì throw để tránh crash job
      // Job sẽ retry lần sau
      throw new Error(`Failed to fetch ticker for ${symbol}: ${error.message}`);
    }
  }
  
  /**
   * Đặt lệnh (LIVE - cần API key/secret)
   * CẢNH BÁO: Dùng tiền thật
   */
  static async placeOrder(params, apiKey, apiSecret, mode = 'LIVE') {
    try {
      const config = this.getConfig(mode);
      
      // Tạo query string
      const timestamp = Date.now();
      const queryString = new URLSearchParams({
        ...params,
        timestamp,
      }).toString();
      
      // Tạo signature
      const signature = this.createSignature(queryString, apiSecret);
      
      // Gọi API
      const response = await axios.post(
        `${config.baseUrl}/fapi/v1/order`,
        null,
        {
          params: {
            ...params,
            timestamp,
            signature,
          },
          headers: {
            'X-MBX-APIKEY': apiKey,
          },
        }
      );
      
      logger.warn(`LIVE ORDER PLACED: ${params.symbol} ${params.side} - CẢNH BÁO: Dùng tiền thật!`);
      
      return response.data;
    } catch (error) {
      logger.error('Binance placeOrder error:', error.response?.data || error.message);
      throw new Error(`Failed to place order: ${error.response?.data?.msg || error.message}`);
    }
  }
  
  /**
   * Đóng lệnh
   */
  static async closeOrder(symbol, orderId, apiKey, apiSecret, mode = 'LIVE') {
    try {
      const config = this.getConfig(mode);
      
      const timestamp = Date.now();
      const queryString = new URLSearchParams({
        symbol,
        orderId,
        timestamp,
      }).toString();
      
      const signature = this.createSignature(queryString, apiSecret);
      
      const response = await axios.delete(`${config.baseUrl}/fapi/v1/order`, {
        params: {
          symbol,
          orderId,
          timestamp,
          signature,
        },
        headers: {
          'X-MBX-APIKEY': apiKey,
        },
      });
      
      return response.data;
    } catch (error) {
      logger.error('Binance closeOrder error:', error.message);
      throw new Error(`Failed to close order: ${error.message}`);
    }
  }
  
  /**
   * Lấy số dư tài khoản
   */
  static async getBalance(apiKey, apiSecret, mode = 'LIVE') {
    try {
      const config = this.getConfig(mode);
      
      const timestamp = Date.now();
      const queryString = `timestamp=${timestamp}`;
      const signature = this.createSignature(queryString, apiSecret);
      
      const response = await axios.get(`${config.baseUrl}/fapi/v2/balance`, {
        params: {
          timestamp,
          signature,
        },
        headers: {
          'X-MBX-APIKEY': apiKey,
        },
      });
      
      // Tìm USDT balance
      const usdtBalance = response.data.find(b => b.asset === 'USDT');
      return usdtBalance ? parseFloat(usdtBalance.balance) : 0;
    } catch (error) {
      logger.error('Binance getBalance error:', error.message);
      throw new Error(`Failed to get balance: ${error.message}`);
    }
  }
}

module.exports = BinanceService;

