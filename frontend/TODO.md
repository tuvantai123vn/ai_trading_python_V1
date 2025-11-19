# Frontend TODO

## ✅ Đã hoàn thành

- [x] Cấu trúc project với Vite
- [x] Ant Design setup
- [x] React Router configuration
- [x] AuthContext và ProtectedRoute
- [x] API clients (axios) cho tất cả modules
- [x] Layout components (MainLayout, Sidebar, Header)
- [x] Auth pages (Login, Register)
- [x] Dashboard page với stats
- [x] Market pages (Overview, Symbol Detail)
- [x] Strategy pages (List, Detail)
- [x] Trading pages (New Order, Open Positions, History)
- [x] AI pages (Signals, Metrics)
- [x] Education page
- [x] Common components (LoadingSpinner, ErrorBoundary)
- [x] Charts components (PriceChart)
- [x] Trading components (AiSignalBadge)

## 🔄 Cần cải thiện / Mở rộng

### High Priority

- [ ] **Real-time updates**: WebSocket để update market data và positions
- [ ] **Better error handling**: Hiển thị lỗi rõ ràng hơn cho user
- [ ] **Loading states**: Thêm loading states cho tất cả async operations
- [ ] **Form validation**: Cải thiện validation messages
- [ ] **Responsive design**: Tối ưu cho mobile/tablet
- [ ] **Chart improvements**: 
  - [ ] Thêm indicators (MA, RSI) trên chart
  - [ ] Candlestick chart thay vì line chart
  - [ ] Zoom và pan
  - [ ] Multiple timeframes

### Medium Priority

- [ ] **State management**: Cân nhắc dùng Zustand hoặc Redux cho complex state
- [ ] **Caching**: Cache API responses để giảm requests
- [ ] **Pagination**: Cải thiện pagination cho tables
- [ ] **Filters**: Thêm filters cho trade history, strategies
- [ ] **Search**: Global search functionality
- [ ] **Notifications**: Toast notifications cho các events quan trọng
- [ ] **Dark mode**: Theme switcher
- [ ] **Internationalization**: i18n support (nếu cần)

### UI/UX Improvements

- [ ] **Better charts**: 
  - [ ] Equity curve chart
  - [ ] PnL distribution chart
  - [ ] AI confidence over time
- [ ] **Dashboard widgets**: 
  - [ ] Customizable dashboard
  - [ ] More metrics và visualizations
- [ ] **Trading interface**:
  - [ ] Order book visualization
  - [ ] Depth chart
  - [ ] Recent trades feed
- [ ] **Strategy builder**: Visual strategy builder với drag-drop

### AI Features

- [ ] **AI Training page**: 
  - [ ] View và filter training samples
  - [ ] Visualize feature importance
  - [ ] Manual retrain trigger
- [ ] **AI Metrics dashboard**:
  - [ ] Accuracy trends over time
  - [ ] Confusion matrix
  - [ ] Feature correlation
- [ ] **Signal history**: Lịch sử signals và kết quả

### Low Priority

- [ ] **Export/Import**: Export strategies, trades
- [ ] **Print reports**: PDF reports cho performance
- [ ] **Keyboard shortcuts**: Hotkeys cho trading
- [ ] **Tutorial/Onboarding**: Guide cho new users
- [ ] **Help/Support**: FAQ, help center

## 🐛 Bugs / Issues

- [ ] Fix lỗi trong AiMetricsPage (Row/Col import)
- [ ] Handle API errors gracefully
- [ ] Fix memory leaks trong charts
- [ ] Optimize re-renders

## 📱 Mobile

- [ ] Mobile-first design
- [ ] Touch gestures
- [ ] Mobile navigation
- [ ] PWA support

## 🧪 Testing

- [ ] Unit tests cho components
- [ ] Integration tests cho pages
- [ ] E2E tests với Cypress/Playwright
- [ ] Visual regression tests

## 📚 Documentation

- [ ] Component documentation
- [ ] API usage examples
- [ ] User guide
- [ ] Developer guide

