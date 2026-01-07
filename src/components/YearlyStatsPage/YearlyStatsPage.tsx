import React, { useEffect, useState } from 'react';
import { Card, Divider, SpinLoading, List, Collapse } from 'antd-mobile';
import { PieChart, BarChart } from '../../components/Charts';
import { CategoryTransactions } from '../../components/CategoryTransactions';
import { statsService, type YearlyStats } from '../../services/stats.service';
import type { TransactionType } from '../../types';
import dayjs from 'dayjs';
import './YearlyStatsPage.css';

interface YearlyStatsPageProps {
  year: number;
  type?: TransactionType;
}

export const YearlyStatsPage: React.FC<YearlyStatsPageProps> = ({ year, type = 'expense' }) => {
  const [stats, setStats] = useState<YearlyStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, [year, type]);

  const loadStats = async () => {
    setLoading(true);
    try {
      const data = await statsService.getYearlyStats(year, type);
      setStats(data);
    } catch (error) {
      console.error('加载年度统计失败:', error);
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

  // 准备月度对比条形图数据 - 始终显示12个月
  const allMonths = Array.from({ length: 12 }, (_, i) => {
    const monthKey = `${year}-${String(i + 1).padStart(2, '0')}`;
    const existingData = stats.monthlyComparison.find(item => item.month === monthKey);
    return {
      name: `${i + 1}月`,
      value: existingData?.amount || 0,
    };
  });

  // 计算服饰类开销 - 只在支出类型时显示
  const clothingKeywords = ['衣', '裙', '裤', '外套', '上衣', 'T恤', 't恤', '衬衫', '大衣', '棉衣', '羽绒服', '风衣', '夹克', '牛仔裤', '短裤', '长裤', '半身裙', '连衣裙', '短裙', '运动服', '内衣', '袜子', '帽子', '围巾', '手套', '服装', '鞋', '靴', '凉鞋', '运动鞋', '皮鞋', '高跟鞋', '拖鞋', '布鞋', '包包'];

  const clothingTransactions = type === 'expense' ? stats.categoryStats
    .flatMap(cat => cat.transactions)
    .filter(transaction => {
      const text = `${transaction.merchant} ${transaction.ocrText || ''}`.toLowerCase();
      return clothingKeywords.some(keyword => text.includes(keyword.toLowerCase()));
    })
    .sort((a, b) => b.amount - a.amount) : []; // 按金额降序排序

  const clothingAmount = clothingTransactions.reduce((sum, t) => sum + t.amount, 0);
  const clothingCount = clothingTransactions.length;

  return (
    <div className="yearly-stats-page">
      {/* 年份标题 */}
      <div className="stats-title">
        {year}年{type === 'expense' ? '支出' : '收入'}分析
      </div>

      {/* 合计 */}
      <Card className="total-card">
        <div className="total-label">全年合计{type === 'expense' ? '支出' : '收入'}</div>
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

      {/* 月度对比条形图 */}
      <Card className="chart-card">
        <div className="card-title">月度{type === 'expense' ? '支出' : '收入'}对比</div>
        <BarChart data={allMonths} color="#667eea" />
      </Card>

      <Divider />

      {/* 排行榜 */}
      <Card className="chart-card">
        <div className="card-title">{type === 'expense' ? '支出' : '收入'}排行榜 TOP 10</div>
        {stats.topTransactions.length > 0 ? (
          <List className="top-list">
            {stats.topTransactions.map((transaction, index) => (
              <List.Item
                key={transaction.id}
                prefix={
                  <div className={`rank-badge rank-${index + 1}`}>
                    {index + 1}
                  </div>
                }
                description={
                  <div className="transaction-meta">
                    <span>{dayjs(transaction.date).format('YYYY-MM-DD')}</span>
                    <span className="transaction-category">{transaction.category}</span>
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
        ) : (
          <div className="empty-chart">暂无数据</div>
        )}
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

      {/* 服饰开销统计 - 仅支出类型显示，放在最后 */}
      {type === 'expense' && clothingCount > 0 && (
        <>
          <Divider />

          <Card className="clothing-card">
            <div className="clothing-header">
              <div className="clothing-icon">👗</div>
              <div className="clothing-info">
                <div className="clothing-label">服饰开销</div>
                <div className="clothing-count">{clothingCount}笔</div>
              </div>
              <div className="clothing-amount-container">
                <div className="clothing-amount">¥{clothingAmount.toFixed(2)}</div>
                <div className="clothing-percentage">
                  占总支出 {((clothingAmount / stats.totalAmount) * 100).toFixed(1)}%
                </div>
              </div>
            </div>
          </Card>

          {/* 服饰交易列表 - 可折叠 */}
          <Card className="chart-card category-transactions clothing-list-card">
            <Collapse>
              <Collapse.Panel key="clothing" title="查看服饰消费明细">
                <List className="transaction-detail-list">
                  {clothingTransactions.map((transaction) => (
                    <List.Item
                      key={transaction.id}
                      description={
                        <div className="transaction-meta">
                          <span>{dayjs(transaction.date).format('MM-DD')}</span>
                          <span className="transaction-category">{transaction.category}</span>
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
            </Collapse>
          </Card>
        </>
      )}
    </div>
  );
};
