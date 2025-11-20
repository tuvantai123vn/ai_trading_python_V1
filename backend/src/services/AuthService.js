/**
 * AuthService
 * Xử lý authentication: register, login, JWT
 */
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ExchangeAccount = require('../models/ExchangeAccount');
const { jwtSecret, jwtExpiresIn } = require('../config/env');
const logger = require('../utils/logger');
const { seedStrategies } = require('../scripts/seedStrategies');

class AuthService {
  /**
   * Đăng ký user mới
   */
  static async register(email, password) {
    // Kiểm tra user đã tồn tại
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw new Error('Email already exists');
    }
    
    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);
    
    // Tạo user
    const user = await User.create({
      email,
      passwordHash,
    });
    
    logger.info(`User registered: ${email}`);
    
    // Tự động tạo demo account với $10,000
    try {
      await ExchangeAccount.create({
        userId: user._id,
        type: 'DEMO',
        balanceDemo: 10000, // $10,000 USDT demo
        initialBalance: 10000, // Số dư ban đầu (không thay đổi)
        isActive: true,
      });
      logger.info(`Demo account created for user ${email} with $10,000`);
    } catch (error) {
      logger.error(`Failed to create demo account for user ${email}:`, error);
      // Không throw error để không block registration
    }
    
    // Tự động tạo strategies mặc định
    try {
      await seedStrategies(user._id);
      logger.info(`Default strategies created for user ${email}`);
    } catch (error) {
      logger.error(`Failed to seed strategies for user ${email}:`, error);
      // Không throw error để không block registration
    }
    
    return {
      id: user._id,
      email: user.email,
      role: user.role,
    };
  }
  
  /**
   * Đăng nhập
   */
  static async login(email, password) {
    // Tìm user
    const user = await User.findOne({ email });
    if (!user) {
      throw new Error('Invalid credentials');
    }
    
    // Verify password
    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      throw new Error('Invalid credentials');
    }
    
    // Tạo JWT
    const token = jwt.sign(
      { userId: user._id, email: user.email, role: user.role },
      jwtSecret,
      { expiresIn: jwtExpiresIn }
    );
    
    logger.info(`User logged in: ${email}`);
    
    return {
      token,
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
      },
    };
  }
  
  /**
   * Verify JWT token
   */
  static verifyToken(token) {
    try {
      return jwt.verify(token, jwtSecret);
    } catch (error) {
      throw new Error('Invalid token');
    }
  }
}

module.exports = AuthService;

