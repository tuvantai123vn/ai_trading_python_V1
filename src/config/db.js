/**
 * MongoDB connection
 * Kết nối tới MongoDB sử dụng Mongoose
 */
const mongoose = require('mongoose');
const { mongodbUri } = require('./env');
const logger = require('../utils/logger');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(mongodbUri, {
      // Mongoose 6+ không cần các options này nữa, nhưng giữ lại để tương thích
    });
    
    logger.info(`MongoDB Connected: ${conn.connection.host}`);
    
    // Xử lý lỗi kết nối
    mongoose.connection.on('error', (err) => {
      logger.error('MongoDB connection error:', err);
    });
    
    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected');
    });
    
    return conn;
  } catch (error) {
    logger.error('MongoDB connection failed:', error);
    process.exit(1);
  }
};

module.exports = connectDB;

