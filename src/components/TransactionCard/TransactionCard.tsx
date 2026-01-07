import React from 'react';
import { Card, Tag } from 'antd-mobile';
import type { Transaction } from '../../types';
import dayjs from 'dayjs';
import './TransactionCard.css';

interface TransactionCardProps {
  transaction: Transaction;
  onClick?: () => void;
}

// 平台颜色映射
const platformColors = {
  alipay: '#1677FF',
  wechat: '#07C160',
  bank: '#FF6B00',
  unknown: '#999',
};

// 平台图标
const platformIcons = {
  alipay: '💳',
  wechat: '💚',
  bank: '🏦',
  unknown: '❓',
};

// 类别图标
const categoryIcons: Record<string, string> = {
  餐饮: '🍔',
  交通: '🚗',
  购物: '🛒',
  娱乐: '🎮',
  生活: '🏠',
  医疗: '💊',
  教育: '📚',
  其他: '📝',
};

export const TransactionCard: React.FC<TransactionCardProps> = ({
  transaction,
  onClick,
}) => {
  const formatDate = (date: Date) => {
    return dayjs(date).format('MM-DD HH:mm');
  };

  return (
    <Card
      className="transaction-card"
      onClick={onClick}
      style={{ marginBottom: '12px' }}
    >
      <div className="transaction-card-content">
        {/* 左侧：类别图标和信息 */}
        <div className="transaction-left">
          <div className="category-icon">
            {categoryIcons[transaction.category] || '📝'}
          </div>
          <div className="transaction-info">
            <div className="merchant-name">{transaction.merchant || '无备注'}</div>
            <div className="transaction-meta">
              <span className="platform-icon">
                {platformIcons[transaction.platform]}
              </span>
              <span className="transaction-date">{formatDate(transaction.date)}</span>
            </div>
          </div>
        </div>

        {/* 右侧：金额和类别 */}
        <div className="transaction-right">
          <div className="transaction-amount">¥{transaction.amount.toFixed(2)}</div>
          <Tag
            color={platformColors[transaction.platform]}
            className="category-tag"
          >
            {transaction.category}
          </Tag>
        </div>
      </div>

      {/* 手动编辑标记 */}
      {transaction.isManualEdited && (
        <div className="manual-edited-badge">✏️ 已编辑</div>
      )}
    </Card>
  );
};
