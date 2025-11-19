/**
 * Position sizing utility
 * Tính toán khối lượng lệnh dựa trên:
 * - Vốn hiện tại (compound)
 * - Risk per trade (%)
 * - Stop loss (%)
 * - Leverage
 */

/**
 * Tính khối lượng lệnh (quantity) cho một lệnh
 * @param {number} currentCapital - Vốn hiện tại (sau compound)
 * @param {number} riskPerTradePercent - % rủi ro mỗi lệnh (ví dụ: 2 = 2%)
 * @param {number} entryPrice - Giá vào lệnh
 * @param {number} stopLossPercent - % stop loss (ví dụ: 1 = 1%)
 * @param {number} leverage - Đòn bẩy (ví dụ: 10)
 * @returns {number} Quantity (số lượng coin)
 */
function calculatePositionSize(
  currentCapital,
  riskPerTradePercent,
  entryPrice,
  stopLossPercent,
  leverage = 1
) {
  // Số tiền rủi ro = vốn * risk%
  const riskAmount = currentCapital * (riskPerTradePercent / 100);
  
  // Khoảng cách từ entry đến SL (theo giá)
  const stopLossPriceDistance = entryPrice * (stopLossPercent / 100);
  
  // Khối lượng không đòn bẩy = riskAmount / stopLossPriceDistance
  const quantityWithoutLeverage = riskAmount / stopLossPriceDistance;
  
  // Áp dụng đòn bẩy
  const quantity = quantityWithoutLeverage * leverage;
  
  return Math.max(0, quantity);
}

/**
 * Tính vốn mới sau khi lệnh đóng (compound)
 * @param {number} currentCapital - Vốn hiện tại
 * @param {number} pnl - Lợi nhuận/lỗ của lệnh
 * @returns {number} Vốn mới
 */
function calculateNewCapital(currentCapital, pnl) {
  return currentCapital + pnl;
}

/**
 * Tính % PnL của lệnh
 * @param {number} entryPrice - Giá vào
 * @param {number} exitPrice - Giá ra
 * @param {string} side - LONG hoặc SHORT
 * @param {number} leverage - Đòn bẩy
 * @returns {number} % PnL
 */
function calculatePnLPercent(entryPrice, exitPrice, side, leverage = 1) {
  let percentChange;
  
  if (side === 'LONG') {
    percentChange = ((exitPrice - entryPrice) / entryPrice) * 100;
  } else if (side === 'SHORT') {
    percentChange = ((entryPrice - exitPrice) / entryPrice) * 100;
  } else {
    return 0;
  }
  
  // Áp dụng đòn bẩy
  return percentChange * leverage;
}

module.exports = {
  calculatePositionSize,
  calculateNewCapital,
  calculatePnLPercent,
};

