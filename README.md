# AI Smart Trading Pro

Một nền tảng web fullstack cho crypto futures trading trên Binance, tập trung vào học tập, phân tích và demo trading với tích hợp AI-FIRST.

## 🎯 Đặc điểm chính

- **AI-FIRST**: Mọi chiến lược trading đều có AI hỗ trợ phía sau
- **Demo Trading**: Giao dịch mô phỏng với tiền ảo để học tập
- **Live Trading**: Hỗ trợ giao dịch thật (có cảnh báo rủi ro)
- **Chiến lược "Ăn ít nhiều lần"**: Tập trung vào nhiều lệnh nhỏ với lãi kép
- **Tự học và tự sửa sai**: AI học từ kết quả và tự điều chỉnh

## ⚠️ CẢNH BÁO QUAN TRỌNG

**LIVE TRADING DÙNG TIỀN THẬT - RỦI RO MẤT VỐN RẤT CAO!**

- Chỉ sử dụng LIVE mode khi bạn hiểu rõ rủi ro
- Luôn bắt đầu với DEMO mode để học tập
- AI không phải thánh - luôn có sai số
- Bạn tự chịu trách nhiệm cho mọi quyết định trading

## 🚀 Cài đặt và Chạy

### Yêu cầu

- Node.js >= 16
- MongoDB (local hoặc cloud)
- npm hoặc yarn

### Bước 1: Clone và cài đặt dependencies

```bash
# Cài đặt dependencies cho root, backend và frontend
npm run install:all
```

### Bước 2: Cấu hình Backend

1. Copy file `.env.example` thành `.env` trong thư mục `backend/`:

```bash
cd backend
cp .env.example .env
```

2. Chỉnh sửa `.env` với các giá trị của bạn:

```env
MONGODB_URI=mongodb://localhost:27017/ai-trading-pro
JWT_SECRET=your-super-secret-jwt-key
PORT=5000
NODE_ENV=development

# Binance Testnet (cho DEMO)
BINANCE_API_KEY_TESTNET=
BINANCE_API_SECRET_TESTNET=
BINANCE_BASE_URL_TESTNET=https://testnet.binancefuture.com

# Binance Live (CẢNH BÁO: Tiền thật)
BINANCE_API_KEY_LIVE=
BINANCE_API_SECRET_LIVE=
BINANCE_BASE_URL_LIVE=https://fapi.binance.com
```

### Bước 3: Chạy ứng dụng

**Chạy cả backend và frontend cùng lúc:**

```bash
npm run dev
```

**Hoặc chạy riêng:**

```bash
# Backend (port 5000)
npm run dev:backend

# Frontend (port 3000)
npm run dev:frontend
```

### Bước 4: Truy cập

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

## 📁 Cấu trúc Dự án

```
ai-smart-trading-pro/
├── backend/
│   ├── src/
│   │   ├── config/          # Cấu hình (DB, env)
│   │   ├── models/          # MongoDB models
│   │   ├── routes/          # API routes
│   │   ├── controllers/     # Controllers
│   │   ├── services/       # Business logic
│   │   ├── utils/          # Utilities
│   │   ├── jobs/           # Background jobs
│   │   └── index.js        # Entry point
│   ├── package.json
│   └── TODO.md
├── frontend/
│   ├── src/
│   │   ├── api/            # API clients
│   │   ├── pages/          # Pages
│   │   ├── components/     # React components
│   │   ├── context/        # Context providers
│   │   ├── hooks/          # Custom hooks
│   │   ├── styles/         # CSS
│   │   └── App.jsx        # Main app
│   ├── package.json
│   └── TODO.md
└── README.md
```

## 🔑 Tính năng chính

### 1. Authentication
- Đăng ký / Đăng nhập
- JWT-based authentication

### 2. Exchange Accounts
- **DEMO Account**: Tự động tạo với $10,000 ảo
- **LIVE Account**: Kết nối với Binance API (cần API key/secret)

### 3. Strategies
- Tạo và quản lý chiến lược trading
- Cấu hình: vốn ban đầu, risk %, TP/SL, leverage
- **AI luôn bật** cho mọi chiến lược
- Mô phỏng compound (lãi kép)

### 4. Trading
- Đặt lệnh với tích hợp AI:
  - AI phân tích và đưa ra signal (LONG/SHORT/NO_TRADE)
  - Confidence score (0-1)
  - Gợi ý TP/SL
  - Cảnh báo nếu user đi ngược AI
- Quản lý lệnh mở
- Lịch sử giao dịch

### 5. AI Analytics
- Xem AI signals cho symbol/timeframe
- Metrics: accuracy, winrate, error
- Training samples
- Self-correction logs

### 6. Market Analysis
- Danh sách symbol futures
- Chart giá với indicators
- Real-time ticker

### 7. Education
- Học về futures trading
- Leverage và risk
- Chiến lược compound
- AI trong trading

## 🤖 AI System

### Hiện tại (Rule-based)
- Sử dụng RSI, MA, volatility
- Rule-based prediction
- Dễ thay thế bằng ML model sau

### Flow AI-FIRST
1. User muốn đặt lệnh → Gọi AI
2. AI phân tích market data → Trả signal + confidence
3. User quyết định (có thể override AI)
4. Lệnh đóng → Log feedback cho AI
5. AI cập nhật metrics và tự điều chỉnh

### Self-correction
- Theo dõi accuracy trong 30 lệnh gần nhất
- Nếu accuracy < 50% → Tăng minConfidence
- Điều chỉnh parameters dựa trên performance

## 📊 API Endpoints

### Auth
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`

### Accounts
- `GET /api/accounts`
- `POST /api/accounts/demo/init`
- `POST /api/accounts/live/connect`

### Market
- `GET /api/market/symbols`
- `GET /api/market/klines`
- `GET /api/market/ticker`

### Strategies
- `GET /api/strategies`
- `POST /api/strategies`
- `POST /api/strategies/:id/simulate-compound`

### Trades
- `GET /api/trades/open`
- `GET /api/trades/history`
- `POST /api/trades/open`
- `POST /api/trades/:id/close`
- `GET /api/trades/stats/summary`

### AI
- `GET /api/ai/simple-signal`
- `GET /api/ai/metrics`
- `GET /api/ai/samples`
- `POST /api/ai/retrain`

## 🛠️ Tech Stack

### Backend
- Node.js + Express
- MongoDB + Mongoose
- JWT authentication
- Binance API integration

### Frontend
- React 18
- Vite
- Ant Design
- Recharts
- React Router

## 📝 TODO

Xem file `backend/TODO.md` và `frontend/TODO.md` để biết:
- Những gì đã hoàn thành
- Những gì còn cần làm
- Các cải tiến đề xuất

## 🔒 Security Notes

- API keys và secrets nên được encrypt trong production
- Sử dụng HTTPS trong production
- Validate và sanitize tất cả inputs
- Rate limiting cho API endpoints
- CORS configuration

## 📄 License

MIT

## 🙏 Disclaimer

Dự án này chỉ dành cho mục đích học tập và demo. Trading crypto futures có rủi ro rất cao và có thể dẫn đến mất vốn. Người dùng tự chịu trách nhiệm cho mọi quyết định trading của mình.

