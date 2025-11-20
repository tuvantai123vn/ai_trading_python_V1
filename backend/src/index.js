/**
 * Main entry point for backend server
 * AI Smart Trading Pro - Backend
 */
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const connectDB = require('./config/db');
const errorHandler = require('./utils/errorHandler');
const logger = require('./utils/logger');
const { port } = require('./config/env');

// Routes
const authRoutes = require('./routes/auth.routes');
const accountRoutes = require('./routes/account.routes');
const marketRoutes = require('./routes/market.routes');
const strategyRoutes = require('./routes/strategy.routes');
const tradeRoutes = require('./routes/trade.routes');
const aiRoutes = require('./routes/ai.routes');

// Initialize app
const app = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/accounts', accountRoutes);
app.use('/api/market', marketRoutes);
app.use('/api/strategies', strategyRoutes);
app.use('/api/trades', tradeRoutes);
app.use('/api/ai', aiRoutes);

// Error handler (phải đặt cuối cùng)
app.use(errorHandler);

// Jobs
const checkAndCloseTradesJob = require('./jobs/checkAndCloseTrades');
const autoTradingJob = require('./jobs/autoTrading');
const aiContinuousLearningJob = require('./jobs/aiContinuousLearning');

// Connect DB và start server
const startServer = async () => {
  try {
    await connectDB();
    
    // Start jobs
    checkAndCloseTradesJob.start();
    autoTradingJob.start();
    aiContinuousLearningJob.start();
    
    app.listen(port, () => {
      logger.info(`Server running on port ${port}`);
      logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
    }).on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        logger.error(`Port ${port} is already in use. Please:`);
        logger.error(`1. Kill the process: lsof -ti:${port} | xargs kill -9`);
        logger.error(`2. Or change PORT in .env file`);
        process.exit(1);
      } else {
        logger.error('Server error:', err);
        process.exit(1);
      }
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

module.exports = app;

