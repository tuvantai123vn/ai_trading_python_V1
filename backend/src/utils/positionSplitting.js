/**
 * Position Splitting Utility
 * AI tự động chia nhỏ lệnh để hạn chế mất trắng
 * Phân bổ hợp lý dựa trên confidence, volatility, và risk management
 */

const logger = require('./logger');

/**
 * Tính số lượng lệnh cần chia dựa trên AI confidence và volatility
 * @param {number} confidence - AI confidence (0-1)
 * @param {number} volatility - Market volatility (0-1)
 * @param {number} totalQty - Tổng quantity cần đặt
 * @param {number} minOrders - Số lệnh tối thiểu (mặc định 2)
 * @param {number} maxOrders - Số lệnh tối đa (mặc định 5)
 * @returns {Object} { numOrders, orders: [{ qty, entryPercent, tpPercent, slPercent }] }
 */
function calculateOptimalSplit(confidence, volatility, totalQty, minOrders = 2, maxOrders = 5) {
  try {
    // Tính số lệnh dựa trên confidence và volatility
    // Confidence thấp hoặc volatility cao → chia nhiều lệnh hơn
    let numOrders = minOrders;
    
    if (confidence < 0.6 || volatility > 0.03) {
      // Rủi ro cao → chia nhiều lệnh
      numOrders = Math.min(maxOrders, Math.max(minOrders, Math.ceil(5 - confidence * 5)));
    } else if (confidence >= 0.8 && volatility < 0.01) {
      // Rủi ro thấp → có thể chia ít hơn
      numOrders = Math.max(minOrders, Math.floor(confidence * 3));
    } else {
      // Trung bình
      numOrders = Math.floor((confidence + (1 - volatility * 10)) * 2.5);
      numOrders = Math.max(minOrders, Math.min(maxOrders, numOrders));
    }
    
    // Tính quantity cho mỗi lệnh (có thể chia đều hoặc theo pyramid)
    const orders = [];
    
    // Strategy: Pyramid - lệnh đầu nhỏ, lệnh sau lớn hơn nếu giá đi đúng hướng
    // Hoặc đơn giản: chia đều
    const usePyramid = confidence >= 0.7; // Chỉ dùng pyramid khi confidence cao
    
    if (usePyramid) {
      // Pyramid: 30%, 30%, 40% (hoặc 25%, 35%, 40% nếu 3 lệnh)
      const pyramidRatios = numOrders === 2 
        ? [0.5, 0.5]
        : numOrders === 3
        ? [0.3, 0.3, 0.4]
        : numOrders === 4
        ? [0.2, 0.25, 0.25, 0.3]
        : [0.15, 0.2, 0.2, 0.2, 0.25]; // 5 lệnh
      
      pyramidRatios.forEach((ratio, index) => {
        orders.push({
          qty: totalQty * ratio,
          entryPercent: index * 0.2, // Entry cách nhau 0.2% (có thể điều chỉnh)
          tpPercent: 1.0 + (index * 0.1), // TP tăng dần
          slPercent: 0.8 - (index * 0.05), // SL giảm dần (tighten)
        });
      });
    } else {
      // Chia đều
      const qtyPerOrder = totalQty / numOrders;
      for (let i = 0; i < numOrders; i++) {
        orders.push({
          qty: qtyPerOrder,
          entryPercent: i * 0.15, // Entry cách nhau 0.15%
          tpPercent: 1.0,
          slPercent: 0.8,
        });
      }
    }
    
    logger.info(`Position split: ${numOrders} orders, total qty: ${totalQty.toFixed(4)}`);
    
    return {
      numOrders,
      orders,
      totalQty,
    };
  } catch (error) {
    logger.error('Error calculating optimal split:', error);
    // Fallback: chia đều 2 lệnh
    return {
      numOrders: 2,
      orders: [
        { qty: totalQty / 2, entryPercent: 0, tpPercent: 1.0, slPercent: 0.8 },
        { qty: totalQty / 2, entryPercent: 0.15, tpPercent: 1.0, slPercent: 0.8 },
      ],
      totalQty,
    };
  }
}

/**
 * Tính entry price cho từng lệnh con dựa trên entryPercent
 * @param {number} basePrice - Giá cơ sở
 * @param {number} entryPercent - Phần trăm offset từ base price
 * @param {string} side - 'LONG' hoặc 'SHORT'
 * @returns {number} Entry price cho lệnh con
 */
function calculateEntryPrice(basePrice, entryPercent, side) {
  if (side === 'LONG') {
    // LONG: entry cao hơn một chút (đợi pullback)
    return basePrice * (1 + entryPercent / 100);
  } else {
    // SHORT: entry thấp hơn một chút (đợi bounce)
    return basePrice * (1 - entryPercent / 100);
  }
}

module.exports = {
  calculateOptimalSplit,
  calculateEntryPrice,
};

