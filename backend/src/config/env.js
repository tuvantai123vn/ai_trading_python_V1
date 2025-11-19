/**
 * Environment configuration
 * Load và validate các biến môi trường
 */
require('dotenv').config();

module.exports = {
  // MongoDB
  mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/ai-trading-pro',
  
  // JWT
  jwtSecret: process.env.JWT_SECRET || 'default-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  
  // Server
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  
  // Binance Testnet (DEMO)
  binanceTestnet: {
    apiKey: process.env.BINANCE_API_KEY_TESTNET || '',
    apiSecret: process.env.BINANCE_API_SECRET_TESTNET || '',
    baseUrl: process.env.BINANCE_BASE_URL_TESTNET || 'https://testnet.binancefuture.com',
  },
  
  // Binance Live (CẢNH BÁO: Dùng tiền thật)
  binanceLive: {
    apiKey: process.env.BINANCE_API_KEY_LIVE || '',
    apiSecret: process.env.BINANCE_API_SECRET_LIVE || '',
    baseUrl: process.env.BINANCE_BASE_URL_LIVE || 'https://fapi.binance.com',
  },
};

