/**
 * Script để seed strategies cho các user đã tồn tại
 * Chạy: node src/scripts/seedExistingUsers.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const { seedStrategies } = require('./seedStrategies');
const { mongodbUri } = require('../config/env');
const logger = require('../utils/logger');

async function seedExistingUsers() {
  try {
    // Kết nối DB
    await mongoose.connect(mongodbUri);
    logger.info('Connected to MongoDB');

    // Lấy tất cả users
    const users = await User.find({});
    logger.info(`Found ${users.length} users`);

    // Seed strategies cho mỗi user
    for (const user of users) {
      try {
        await seedStrategies(user._id);
        logger.info(`✓ Strategies seeded for user: ${user.email}`);
      } catch (error) {
        logger.error(`✗ Failed to seed for user ${user.email}:`, error.message);
      }
    }

    logger.info('Seed completed!');
    process.exit(0);
  } catch (error) {
    logger.error('Seed failed:', error);
    process.exit(1);
  }
}

seedExistingUsers();

