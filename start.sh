#!/bin/bash

# Script để chạy dự án AI Smart Trading Pro
# Usage: ./start.sh hoặc bash start.sh

echo "🚀 Starting AI Smart Trading Pro..."
echo ""

# Kiểm tra Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js >= 16"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 16 ]; then
    echo "❌ Node.js version must be >= 16. Current: $(node -v)"
    exit 1
fi

echo "✅ Node.js version: $(node -v)"

# Kiểm tra dependencies
if [ ! -d "node_modules" ] || [ ! -d "backend/node_modules" ] || [ ! -d "frontend/node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm run install:all
    if [ $? -ne 0 ]; then
        echo "❌ Failed to install dependencies"
        exit 1
    fi
    echo "✅ Dependencies installed"
else
    echo "✅ Dependencies already installed"
fi

# Kiểm tra .env file
if [ ! -f "backend/.env" ]; then
    echo "⚠️  No .env file found in backend/"
    echo "   Using default values from env.js"
    echo "   (MongoDB URI is already configured in env.js)"
else
    echo "✅ .env file found"
fi

echo ""
echo "🎯 Starting servers..."
echo "   Backend: http://localhost:5000"
echo "   Frontend: http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop"
echo ""

# Chạy dev
npm run dev

