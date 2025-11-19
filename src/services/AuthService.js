/**
 * AuthService
 * Xử lý authentication: register, login, JWT
 */
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { jwtSecret, jwtExpiresIn } = require('../config/env');
const logger = require('../utils/logger');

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

