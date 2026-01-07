import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { List, FloatingBubble, Empty, PullToRefresh, Tabs, Button } from 'antd-mobile';
import { AddOutline, PieOutline } from 'antd-mobile-icons';
import { TransactionCard } from '../../components/TransactionCard';
import type { Transaction, Category } from '../../types';
import { dbService } from '../../services/db.service';
import './Home.css';

export const Home: React.FC = () => {
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filteredTransactions, setFilteredTransactions] = useState<Transaction[]>([]);
  const [activeCategory, setActiveCategory] = useState<Category | 'all'>('all');
  const [totalExpense, setTotalExpense] = useState(0);
  const [totalIncome, setTotalIncome] = useState(0);

  const categories: Array<Category | 'all'> = [
    'all',
    '餐饮',
    '交通',
    '购物',
    '娱乐',
    '生活',
    '医疗',
    '转账',
    '其他',
  ];

  // 加载交易记录
  const loadTransactions = async () => {
    try {
      const data = await dbService.getAllTransactions();
      setTransactions(data);
      setFilteredTransactions(data);

      // 计算支出和收入总金额
      const expense = data
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);
      const income = data
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);

      setTotalExpense(expense);
      setTotalIncome(income);
    } catch (error) {
      console.error('加载交易记录失败:', error);
    }
  };

  useEffect(() => {
    loadTransactions();
  }, []);

  // 按类别筛选
  useEffect(() => {
    if (activeCategory === 'all') {
      setFilteredTransactions(transactions);
    } else {
      const filtered = transactions.filter((t) => t.category === activeCategory);
      setFilteredTransactions(filtered);
    }
  }, [activeCategory, transactions]);

  // 下拉刷新
  const handleRefresh = async () => {
    await loadTransactions();
  };

  // 点击卡片查看详情
  const handleCardClick = (id: string) => {
    navigate(`/detail/${id}`);
  };

  // 跳转到拍照页面
  const handleCapture = () => {
    navigate('/capture');
  };

  // 跳转到统计页面
  const handleStats = () => {
    navigate('/stats');
  };

  return (
    <div className="home-page">
      {/* 头部统计 */}
      <div className="home-header">
        <h1 className="app-title">记账本</h1>
        <div className="stats-card">
          <div className="stat-item">
            <div className="stat-label">总支出</div>
            <div className="stat-value">¥{totalExpense.toFixed(2)}</div>
          </div>
          <div className="stat-item">
            <div className="stat-label">总收入</div>
            <div className="stat-value" style={{ color: '#52c41a' }}>¥{totalIncome.toFixed(2)}</div>
          </div>
          <div className="stat-item">
            <div className="stat-label">记录数</div>
            <div className="stat-value">{transactions.length}</div>
          </div>
        </div>
        <Button
          color="primary"
          fill="outline"
          size="small"
          onClick={handleStats}
          className="stats-button"
        >
          <PieOutline /> 收支分析
        </Button>
      </div>

      {/* 类别筛选 */}
      <Tabs
        activeKey={activeCategory}
        onChange={(key) => setActiveCategory(key as Category | 'all')}
        className="category-tabs"
      >
        {categories.map((cat) => (
          <Tabs.Tab title={cat === 'all' ? '全部' : cat} key={cat} />
        ))}
      </Tabs>

      {/* 交易列表 */}
      <PullToRefresh onRefresh={handleRefresh}>
        <div className="transaction-list">
          {filteredTransactions.length === 0 ? (
            <Empty
              description="暂无记录"
              style={{ padding: '64px 0' }}
            />
          ) : (
            <List>
              {filteredTransactions.map((transaction) => (
                <TransactionCard
                  key={transaction.id}
                  transaction={transaction}
                  onClick={() => handleCardClick(transaction.id)}
                />
              ))}
            </List>
          )}
        </div>
      </PullToRefresh>

      {/* 浮动按钮 */}
      <FloatingBubble
        style={{
          '--initial-position-bottom': '24px',
          '--initial-position-right': '24px',
          '--size': '56px',
          '--background': '#1890ff',
        }}
        onClick={handleCapture}
      >
        <AddOutline fontSize={28} color="#fff" />
      </FloatingBubble>
    </div>
  );
};
