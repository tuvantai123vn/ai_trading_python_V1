# Backend TODO

## ✅ Đã hoàn thành

- [x] Cấu trúc project và package.json
- [x] MongoDB models (User, ExchangeAccount, Strategy, Trade, MarketCandle, AiModelConfig, AiSample, AiRunMetric)
- [x] Database connection và config
- [x] AuthService (register, login, JWT)
- [x] BinanceService (tích hợp Binance API cho DEMO và LIVE)
- [x] AiService (rule-based AI với RSI, MA, volatility)
- [x] StrategyService (CRUD strategies, simulate compound)
- [x] TradeService (open/close trades với AI integration)
- [x] Position sizing utility (compound calculation)
- [x] Controllers cho tất cả modules
- [x] Routes và middleware (auth)
- [x] Error handling
- [x] Logger utility
- [x] Job structure cho sync positions (skeleton)

## 🔄 Cần cải thiện / Mở rộng

### High Priority

- [ ] **Encrypt API keys/secrets**: Hiện tại lưu plaintext, cần encrypt trong production
- [ ] **Live trading implementation**: Hoàn thiện logic gọi Binance API cho LIVE orders
- [ ] **Position sync job**: Implement đầy đủ logic sync positions với Binance (check TP/SL, auto-close)
- [ ] **Market data caching**: Cache klines để giảm API calls
- [ ] **Rate limiting**: Thêm rate limiting cho API endpoints
- [ ] **Input validation**: Thêm validation middleware (ví dụ: express-validator)

### Medium Priority

- [ ] **WebSocket support**: Real-time market data updates
- [ ] **Cron jobs**: Setup cron để chạy sync positions định kỳ
- [ ] **Error tracking**: Tích hợp Sentry hoặc tương tự
- [ ] **API documentation**: Swagger/OpenAPI docs
- [ ] **Unit tests**: Viết tests cho services
- [ ] **Integration tests**: Test API endpoints

### AI Improvements

- [ ] **ML Model integration**: Thay rule-based bằng ML model (TensorFlow.js hoặc API)
- [ ] **Feature engineering**: Cải thiện features cho AI (thêm indicators, sentiment, v.v.)
- [ ] **Backtesting**: Tool để backtest strategies với historical data
- [ ] **Ensemble models**: Kết hợp nhiều models để tăng accuracy
- [ ] **Real-time learning**: Online learning từ streaming data

### Low Priority

- [ ] **Multi-exchange support**: Hỗ trợ thêm exchanges khác (Bybit, OKX, v.v.)
- [ ] **Notification system**: Email/SMS alerts cho trades
- [ ] **Advanced analytics**: Thêm metrics và charts
- [ ] **Export data**: Export trades/samples ra CSV/JSON
- [ ] **Admin panel**: Dashboard cho admin

## 🐛 Bugs / Issues

- [ ] Kiểm tra và fix các edge cases trong TradeService
- [ ] Xử lý timeout khi gọi Binance API
- [ ] Handle network errors gracefully

## 📚 Documentation

- [ ] API documentation chi tiết
- [ ] Code comments cho các functions phức tạp
- [ ] Architecture diagram
- [ ] Deployment guide

