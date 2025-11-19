/**
 * Account Controller
 */
const ExchangeAccount = require('../models/ExchangeAccount');
const logger = require('../utils/logger');

class AccountController {
  static async getAccounts(req, res, next) {
    try {
      const accounts = await ExchangeAccount.find({ userId: req.user.userId });
      res.json({
        success: true,
        data: accounts,
      });
    } catch (error) {
      next(error);
    }
  }
  
  static async initDemoAccount(req, res, next) {
    try {
      // Kiểm tra đã có demo account chưa
      const existing = await ExchangeAccount.findOne({
        userId: req.user.userId,
        type: 'DEMO',
      });
      
      if (existing) {
        return res.json({
          success: true,
          data: existing,
          message: 'Demo account already exists',
        });
      }
      
      // Tạo demo account
      const account = await ExchangeAccount.create({
        userId: req.user.userId,
        type: 'DEMO',
        balanceDemo: 10000, // 10,000 USDT demo
        isActive: true,
      });
      
      res.status(201).json({
        success: true,
        data: account,
      });
    } catch (error) {
      next(error);
    }
  }
  
  static async connectLiveAccount(req, res, next) {
    try {
      const { apiKey, apiSecret } = req.body;
      
      if (!apiKey || !apiSecret) {
        return res.status(400).json({
          success: false,
          message: 'API key and secret are required',
        });
      }
      
      // CẢNH BÁO: LIVE account dùng tiền thật
      logger.warn(`User ${req.user.userId} connecting LIVE account - CẢNH BÁO: Rủi ro mất vốn!`);
      
      // Kiểm tra đã có live account chưa
      const existing = await ExchangeAccount.findOne({
        userId: req.user.userId,
        type: 'LIVE',
      });
      
      if (existing) {
        existing.apiKey = apiKey;
        existing.apiSecret = apiSecret;
        existing.isActive = true;
        await existing.save();
        
        return res.json({
          success: true,
          data: existing,
          warning: 'CẢNH BÁO: LIVE account dùng tiền thật, rủi ro mất vốn!',
        });
      }
      
      // Tạo live account
      const account = await ExchangeAccount.create({
        userId: req.user.userId,
        type: 'LIVE',
        apiKey,
        apiSecret,
        isActive: true,
      });
      
      res.status(201).json({
        success: true,
        data: account,
        warning: 'CẢNH BÁO: LIVE account dùng tiền thật, rủi ro mất vốn!',
      });
    } catch (error) {
      next(error);
    }
  }
  
  static async activateAccount(req, res, next) {
    try {
      const account = await ExchangeAccount.findOne({
        _id: req.params.id,
        userId: req.user.userId,
      });
      
      if (!account) {
        return res.status(404).json({
          success: false,
          message: 'Account not found',
        });
      }
      
      account.isActive = true;
      await account.save();
      
      res.json({
        success: true,
        data: account,
      });
    } catch (error) {
      next(error);
    }
  }
  
  static async deactivateAccount(req, res, next) {
    try {
      const account = await ExchangeAccount.findOne({
        _id: req.params.id,
        userId: req.user.userId,
      });
      
      if (!account) {
        return res.status(404).json({
          success: false,
          message: 'Account not found',
        });
      }
      
      account.isActive = false;
      await account.save();
      
      res.json({
        success: true,
        data: account,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = AccountController;

