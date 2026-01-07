import React, { useState } from 'react';
import { Collapse, List } from 'antd-mobile';
import type { Transaction } from '../../types';
import dayjs from 'dayjs';
import './CategoryTransactions.css';

interface CategoryTransactionsProps {
  categoryStats: Array<{
    category: string;
    amount: number;
    count: number;
    percentage: number;
    transactions: Transaction[];
  }>;
}

export const CategoryTransactions: React.FC<CategoryTransactionsProps> = ({ categoryStats }) => {
  const [activeKeys, setActiveKeys] = useState<string[]>([]);

  const getPlatformName = (platform: string): string => {
    const platformMap: Record<string, string> = {
      alipay: '支付宝',
      wechat: '微信支付',
      bank: '银行卡',
      unknown: '未知',
    };
    return platformMap[platform] || platform;
  };

  return (
    <div className="category-transactions">
      <Collapse
        activeKey={activeKeys}
        onChange={(keys) => setActiveKeys(keys as string[])}
      >
        {categoryStats.map((stat) => (
          <Collapse.Panel
            key={stat.category}
            title={
              <div className="category-header">
                <span className="category-name">{stat.category}</span>
                <span className="category-amount">¥{stat.amount.toFixed(2)}</span>
              </div>
            }
          >
            <div className="category-summary">
              <div className="summary-item">
                <span className="summary-label">订单数:</span>
                <span className="summary-value">{stat.count}笔</span>
              </div>
              <div className="summary-item">
                <span className="summary-label">占比:</span>
                <span className="summary-value">{stat.percentage.toFixed(1)}%</span>
              </div>
            </div>
            <List className="transaction-detail-list">
              {stat.transactions.map((transaction) => (
                <List.Item
                  key={transaction.id}
                  description={
                    <div className="transaction-meta">
                      <span>{dayjs(transaction.date).format('YYYY-MM-DD HH:mm')}</span>
                      <span className="transaction-platform">
                        {getPlatformName(transaction.platform)}
                      </span>
                    </div>
                  }
                  extra={
                    <span className="transaction-amount">
                      ¥{transaction.amount.toFixed(2)}
                    </span>
                  }
                >
                  {transaction.merchant || '未知商户'}
                </List.Item>
              ))}
            </List>
          </Collapse.Panel>
        ))}
      </Collapse>
    </div>
  );
};
