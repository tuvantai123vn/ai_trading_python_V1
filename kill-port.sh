#!/bin/bash

# Script để kill process đang dùng port 5000 hoặc 3000
# Usage: ./kill-port.sh [port]

PORT=${1:-5000}

echo "🔍 Checking port $PORT..."

# Tìm process đang dùng port
PID=$(lsof -ti:$PORT)

if [ -z "$PID" ]; then
    echo "✅ No process found on port $PORT"
    exit 0
fi

echo "⚠️  Found process $PID on port $PORT"
echo "Killing process..."

# Kill process
kill -9 $PID 2>/dev/null

if [ $? -eq 0 ]; then
    echo "✅ Process killed successfully"
else
    echo "❌ Failed to kill process. Try with sudo:"
    echo "   sudo kill -9 $PID"
fi

