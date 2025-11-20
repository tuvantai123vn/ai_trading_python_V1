import React, { useEffect, useRef } from 'react';
import { notification } from 'antd';
import { BellOutlined } from '@ant-design/icons';
import { useAuth } from '../context/AuthContext';

/**
 * Hook để hiển thị notifications khi AI có signal mới
 * Đã được bảo vệ kỹ lưỡng để tránh lỗi "Unexpected token '<'"
 */
export const useAiNotifications = (aiSignal, symbol) => {
  const prevSignalRef = useRef(null);
  const { user } = useAuth();

  useEffect(() => {
    // BỎ QUA HOÀN TOÀN nếu không có user hoặc aiSignal
    if (!user || !aiSignal || !symbol) {
      prevSignalRef.current = null;
      return;
    }
    
    // BỎ QUA nếu aiSignal là string (có thể là HTML)
    if (typeof aiSignal !== 'object' || aiSignal === null || Array.isArray(aiSignal)) {
      prevSignalRef.current = null;
      return;
    }
    
    // QUAN TRỌNG: Kiểm tra ngay bằng JSON.stringify - nếu có bất kỳ dấu hiệu HTML nào, DỪNG NGAY
    let signalStr = '';
    try {
      signalStr = JSON.stringify(aiSignal);
      // Kiểm tra HTML
      if (
        signalStr.includes('<') || 
        signalStr.includes('html') || 
        signalStr.includes('DOCTYPE') ||
        signalStr.length > 10000
      ) {
        console.warn('useAiNotifications: HTML detected, skipping');
        prevSignalRef.current = null;
        return;
      }
    } catch (e) {
      console.warn('useAiNotifications: Cannot stringify, skipping');
      prevSignalRef.current = null;
      return;
    }
    
    // Kiểm tra properties hợp lệ
    if (
      !aiSignal.suggestedDirection ||
      typeof aiSignal.confidence !== 'number' ||
      typeof aiSignal.suggestedTpPercent !== 'number' ||
      typeof aiSignal.suggestedSlPercent !== 'number' ||
      isNaN(aiSignal.confidence) ||
      aiSignal.confidence < 0 ||
      aiSignal.confidence > 1
    ) {
      return;
    }
    
    // Chỉ notify khi signal thay đổi và confidence cao
    if (
      prevSignalRef.current &&
      prevSignalRef.current.suggestedDirection === aiSignal.suggestedDirection &&
      prevSignalRef.current.confidence === aiSignal.confidence
    ) {
      return;
    }
    
    if (aiSignal.confidence >= 0.7) {
      try {
        // Sanitize tất cả giá trị
        const direction = String(aiSignal.suggestedDirection || 'LONG').replace(/[<>]/g, '').trim();
        const safeSymbol = String(symbol || 'N/A').replace(/[<>]/g, '').trim();
        const confidence = Number(aiSignal.confidence);
        const tpPercent = Number(aiSignal.suggestedTpPercent);
        const slPercent = Number(aiSignal.suggestedSlPercent);
        
        // Validate sau sanitize
        if (
          !direction ||
          !safeSymbol ||
          direction.includes('<') ||
          safeSymbol.includes('<') ||
          isNaN(confidence) ||
          isNaN(tpPercent) ||
          isNaN(slPercent)
        ) {
          return;
        }
        
        // Đảm bảo direction chỉ là LONG hoặc SHORT
        const validDirection = direction === 'LONG' || direction === 'SHORT' ? direction : 'LONG';
        const iconColor = validDirection === 'LONG' ? '#52c41a' : '#ff4d4f';
        
        // Tạo icon bằng React.createElement để tránh lỗi parse
        const NotificationIcon = React.createElement(BellOutlined, {
          style: { color: iconColor }
        });
        
        // Tạo message và description
        const message = `AI Signal: ${validDirection} - ${safeSymbol}`;
        const description = `Confidence: ${(confidence * 100).toFixed(0)}% | TP: ${tpPercent.toFixed(2)}% | SL: ${slPercent.toFixed(2)}%`;
        
        // Final check
        if (message.includes('<') || description.includes('<')) {
          return;
        }
        
        notification.open({
          message,
          description,
          icon: NotificationIcon,
          duration: 5,
          placement: 'topRight',
        });
        
        prevSignalRef.current = aiSignal;
      } catch (error) {
        console.error('Error in useAiNotifications:', error);
      }
    }
  }, [aiSignal, symbol, user]);
};
