/**
 * Environment configuration
 * Load và validate các biến môi trường
 */
require('dotenv').config();

// Debug: Log MongoDB URI source
const mongodbUriFromEnv = process.env.MONGODB_URI;
const mongodbUriDefault = 'mongodb+srv://admin:admin@node-products.o0dvpt9.mongodb.net/ai-trading-pro?authMechanism=DEFAULT';
const mongodbUri = mongodbUriFromEnv || mongodbUriDefault;

// Log để debug (ẩn password)
if (mongodbUriFromEnv) {
  console.log('[ENV] Using MONGODB_URI from .env file');
} else {
  console.log('[ENV] Using default MONGODB_URI from env.js');
}
console.log('[ENV] MongoDB URI:', mongodbUri.replace(/\/\/[^:]+:[^@]+@/, '//***:***@'));

module.exports = {
  // MongoDB
  mongodbUri,
  
  // JWT
  jwtSecret: process.env.JWT_SECRET || 'default-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  
  // Server
  port: process.env.PORT || 5001,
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

