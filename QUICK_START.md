# 🚀 Hướng dẫn chạy dự án nhanh

## Bước 1: Cài đặt Dependencies

Mở terminal ở thư mục gốc của dự án và chạy:

```bash
npm run install:all
```

Lệnh này sẽ cài đặt dependencies cho:
- Root project (concurrently)
- Backend (Express, MongoDB, v.v.)
- Frontend (React, Vite, Ant Design, v.v.)

**Lưu ý:** Nếu gặp lỗi, có thể chạy riêng từng phần:
```bash
# Root
npm install

# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

## Bước 2: Cấu hình Backend (Tùy chọn)

Bạn đã cập nhật MongoDB URI trong `backend/src/config/env.js`. Nếu muốn dùng file `.env` riêng:

1. Tạo file `.env` trong thư mục `backend/`:
```bash
cd backend
touch .env
```

2. Thêm nội dung vào `.env`:
```env
MONGODB_URI=mongodb+srv://admin:admin@node-products.o0dvpt9.mongodb.net/ai-trading-pro?authMechanism=DEFAULT
JWT_SECRET=your-super-secret-jwt-key-change-this
PORT=5000
NODE_ENV=development

# Binance Testnet (cho DEMO - không bắt buộc)
BINANCE_API_KEY_TESTNET=
BINANCE_API_SECRET_TESTNET=

# Binance Live (CẢNH BÁO: Tiền thật - chỉ dùng khi hiểu rõ rủi ro)
BINANCE_API_KEY_LIVE=
BINANCE_API_SECRET_LIVE=
```

**Lưu ý:** Nếu không tạo `.env`, code sẽ dùng giá trị mặc định trong `env.js`.

## Bước 3: Chạy dự án

### Cách 1: Chạy cả Backend và Frontend cùng lúc (Khuyến nghị)

Ở thư mục gốc, chạy:

```bash
npm run dev
```

Lệnh này sẽ:
- Chạy Backend trên http://localhost:5000
- Chạy Frontend trên http://localhost:3000

### Cách 2: Chạy riêng từng phần

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

## Bước 4: Truy cập ứng dụng

1. Mở trình duyệt và vào: **http://localhost:3000**

2. Đăng ký tài khoản mới:
   - Click "Register"
   - Nhập email và password
   - Đăng ký

3. Đăng nhập:
   - Nhập email và password vừa tạo
   - Đăng nhập

4. Tạo Demo Account:
   - Vào Dashboard
   - Tạo Demo account (tự động có $10,000 ảo)

5. Bắt đầu sử dụng:
   - Tạo Strategy
   - Xem Market
   - Đặt lệnh DEMO
   - Xem AI Signals

## ⚠️ Troubleshooting

### Lỗi: "Cannot find module"
```bash
# Xóa node_modules và cài lại
rm -rf node_modules backend/node_modules frontend/node_modules
npm run install:all
```

### Lỗi: "Port already in use"
- Backend (5000): Đổi PORT trong `.env` hoặc `env.js`
- Frontend (3000): Đổi port trong `frontend/vite.config.js`

### Lỗi: MongoDB connection failed
- Kiểm tra MongoDB URI đúng chưa
- Kiểm tra internet connection
- Kiểm tra MongoDB Atlas whitelist IP (nếu dùng Atlas)

### Lỗi: "EADDRINUSE: address already in use"
```bash
# Tìm process đang dùng port
lsof -ti:5000  # Backend
lsof -ti:3000  # Frontend

# Kill process
kill -9 $(lsof -ti:5000)
kill -9 $(lsof -ti:3000)
```

## 📝 Lưu ý quan trọng

1. **MongoDB**: Đảm bảo MongoDB connection string đúng và có quyền truy cập
2. **Node.js**: Cần Node.js >= 16
3. **DEMO Mode**: Mặc định dùng DEMO mode (tiền ảo) - an toàn để test
4. **LIVE Mode**: Chỉ dùng khi hiểu rõ rủi ro - có thể mất tiền thật!

## 🎯 Các bước tiếp theo

Sau khi chạy được:
1. ✅ Đăng ký/Đăng nhập
2. ✅ Tạo Demo account
3. ✅ Tạo Strategy mới
4. ✅ Xem Market và AI Signals
5. ✅ Đặt lệnh DEMO
6. ✅ Xem Dashboard và Metrics

Chúc bạn thành công! 🚀

