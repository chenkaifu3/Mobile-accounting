import React, { useEffect, useState } from 'react';
import { Card, Divider, SpinLoading } from 'antd-mobile';
import { PieChart, CalendarHeatmap } from '../../components/Charts';
import { CategoryTransactions } from '../../components/CategoryTransactions';
import { statsService, type MonthlyStats } from '../../services/stats.service';
import type { TransactionType } from '../../types';
import './MonthlyStatsPage.css';

interface MonthlyStatsPageProps {
  year: number;
  month: number;
  type?: TransactionType;
}

export const MonthlyStatsPage: React.FC<MonthlyStatsPageProps> = ({ year, month, type = 'expense' }) => {
  const [stats, setStats] = useState<MonthlyStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, [year, month, type]);

  const loadStats = async () => {
    setLoading(true);
    try {
      const data = await statsService.getMonthlyStats(year, month, type);
      setStats(data);
    } catch (error) {
      console.error('加载月度统计失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const getPlatformName = (platform: string): string => {
    const platformMap: Record<string, string> = {
      alipay: '支付宝',
      wechat: '微信支付',
      bank: '银行卡',
      unknown: '未知',
    };
    return platformMap[platform] || platform;
  };

  if (loading) {
    return (
      <div className="loading-container">
        <SpinLoading style={{ '--size': '48px' }} />
        <div>加载中...</div>
      </div>
    );
  }

  if (!stats) {
    return <div className="error-container">暂无数据</div>;
  }

  // 准备饼图数据
  const categoryChartData = stats.categoryStats.map(stat => ({
    name: stat.category,
    value: stat.amount,
  }));

  return (
    <div className="monthly-stats-page">
      {/* 月份标题 */}
      <div className="stats-title">
        {year}年{month}月{type === 'expense' ? '支出' : '收入'}分析
      </div>

      {/* 合计 */}
      <Card className="total-card">
        <div className="total-label">合计{type === 'expense' ? '支出' : '收入'}</div>
        <div className="total-amount">¥{stats.totalAmount.toFixed(2)}</div>
        <div className="total-count">共 {stats.categoryStats.reduce((sum, s) => sum + s.count, 0)} 笔订单</div>
      </Card>

      <Divider />

      {/* 类别饼图 */}
      <Card className="chart-card">
        <div className="card-title">类别{type === 'expense' ? '支出' : '收入'}分布</div>
        {categoryChartData.length > 0 ? (
          <>
            <PieChart data={categoryChartData} />
            <CategoryTransactions categoryStats={stats.categoryStats} />
          </>
        ) : (
          <div className="empty-chart">暂无数据</div>
        )}
      </Card>

      <Divider />

      {/* 日历热力图 */}
      <Card className="chart-card">
        <div className="card-title">每日{type === 'expense' ? '支出' : '收入'}日历</div>
        <CalendarHeatmap data={stats.dailyStats} year={year} month={month} />
      </Card>

      <Divider />

      {/* 支付方式统计 */}
      {type === 'expense' && (
        <Card className="chart-card">
          <div className="card-title">支付方式统计</div>
          {stats.paymentMethodStats.length > 0 ? (
            <div className="payment-list">
              {stats.paymentMethodStats.map(stat => (
                <div key={stat.platform} className="payment-item">
                  <div className="payment-info">
                    <span className="payment-name">{getPlatformName(stat.platform)}</span>
                    <span className="payment-count">{stat.count}笔</span>
                  </div>
                  <div className="payment-amount-info">
                    <span className="payment-amount">¥{stat.amount.toFixed(2)}</span>
                    <span className="payment-percentage">{stat.percentage.toFixed(1)}%</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-chart">暂无数据</div>
          )}
        </Card>
      )}
    </div>
  );
};
