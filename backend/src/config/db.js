/**
 * MongoDB connection
 * Kết nối tới MongoDB sử dụng Mongoose
 */
const mongoose = require('mongoose');
const { mongodbUri } = require('./env');
const logger = require('../utils/logger');

const connectDB = async () => {
  try {
    // Log URI để debug (ẩn password)
    const uriForLog = mongodbUri.replace(/\/\/[^:]+:[^@]+@/, '//***:***@');
    logger.info(`Connecting to MongoDB: ${uriForLog}`);
    
    const conn = await mongoose.connect(mongodbUri, {
      // Options cho MongoDB Atlas
      serverSelectionTimeoutMS: 5000, // Timeout sau 5s
      socketTimeoutMS: 45000,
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
    logger.error(`Attempted URI: ${mongodbUri.replace(/\/\/[^:]+:[^@]+@/, '//***:***@')}`);
    process.exit(1);
  }
};

module.exports = connectDB;

