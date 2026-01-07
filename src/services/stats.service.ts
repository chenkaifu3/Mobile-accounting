import type { Transaction, Category, IncomeCategory, TransactionType } from '../types';
import { dbService } from './db.service';
import dayjs from 'dayjs';

// 月度统计数据
export interface MonthlyStats {
  totalAmount: number;
  categoryStats: CategoryStat[];
  dailyStats: DailyStat[];
  paymentMethodStats: PaymentMethodStat[];
}

// 年度统计数据
export interface YearlyStats {
  totalAmount: number;
  categoryStats: CategoryStat[];
  monthlyComparison: MonthlyComparison[];
  topTransactions: Transaction[];
  paymentMethodStats: PaymentMethodStat[];
}

// 类别统计
export interface CategoryStat {
  category: Category | IncomeCategory;
  amount: number;
  count: number;
  percentage: number;
  transactions: Transaction[];
}

// 每日统计
export interface DailyStat {
  date: string;
  amount: number;
  count: number;
}

// 月度对比
export interface MonthlyComparison {
  month: string;
  amount: number;
  count: number;
}

// 支付方式统计
export interface PaymentMethodStat {
  platform: string;
  amount: number;
  count: number;
  percentage: number;
}

export const statsService = {
  // 获取月度统计
  async getMonthlyStats(year: number, month: number, type?: TransactionType): Promise<MonthlyStats> {
    // 获取该月份的开始和结束日期
    const startDate = dayjs(`${year}-${month}-01`).startOf('month').toDate();
    const endDate = dayjs(`${year}-${month}-01`).endOf('month').toDate();

    // 获取该月份的所有交易
    const transactions = await dbService.getTransactionsByDateRange(startDate, endDate, type);

    // 计算总金额
    const totalAmount = transactions.reduce((sum, t) => sum + t.amount, 0);

    // 按类别统计
    const categoryMap = new Map<Category | IncomeCategory, Transaction[]>();
    transactions.forEach(t => {
      if (!categoryMap.has(t.category)) {
        categoryMap.set(t.category, []);
      }
      categoryMap.get(t.category)!.push(t);
    });

    const categoryStats: CategoryStat[] = Array.from(categoryMap.entries()).map(([category, trans]) => {
      const amount = trans.reduce((sum, t) => sum + t.amount, 0);
      return {
        category,
        amount,
        count: trans.length,
        percentage: totalAmount > 0 ? (amount / totalAmount) * 100 : 0,
        transactions: trans.sort((a, b) => b.amount - a.amount),
      };
    }).sort((a, b) => b.amount - a.amount);

    // 按日期统计
    const dailyMap = new Map<string, { amount: number; count: number }>();
    transactions.forEach(t => {
      const dateKey = dayjs(t.date).format('YYYY-MM-DD');
      if (!dailyMap.has(dateKey)) {
        dailyMap.set(dateKey, { amount: 0, count: 0 });
      }
      const stat = dailyMap.get(dateKey)!;
      stat.amount += t.amount;
      stat.count += 1;
    });

    const dailyStats: DailyStat[] = Array.from(dailyMap.entries()).map(([date, stat]) => ({
      date,
      amount: stat.amount,
      count: stat.count,
    })).sort((a, b) => a.date.localeCompare(b.date));

    // 按支付方式统计
    const paymentMap = new Map<string, { amount: number; count: number }>();
    transactions.forEach(t => {
      if (!paymentMap.has(t.platform)) {
        paymentMap.set(t.platform, { amount: 0, count: 0 });
      }
      const stat = paymentMap.get(t.platform)!;
      stat.amount += t.amount;
      stat.count += 1;
    });

    const paymentMethodStats: PaymentMethodStat[] = Array.from(paymentMap.entries()).map(([platform, stat]) => ({
      platform,
      amount: stat.amount,
      count: stat.count,
      percentage: totalAmount > 0 ? (stat.amount / totalAmount) * 100 : 0,
    })).sort((a, b) => b.amount - a.amount);

    return {
      totalAmount,
      categoryStats,
      dailyStats,
      paymentMethodStats,
    };
  },

  // 获取年度统计
  async getYearlyStats(year: number, type?: TransactionType): Promise<YearlyStats> {
    // 获取该年的开始和结束日期
    const startDate = dayjs(`${year}-01-01`).startOf('year').toDate();
    const endDate = dayjs(`${year}-12-31`).endOf('year').toDate();

    // 获取该年的所有交易
    const transactions = await dbService.getTransactionsByDateRange(startDate, endDate, type);

    // 计算总金额
    const totalAmount = transactions.reduce((sum, t) => sum + t.amount, 0);

    // 按类别统计
    const categoryMap = new Map<Category | IncomeCategory, Transaction[]>();
    transactions.forEach(t => {
      if (!categoryMap.has(t.category)) {
        categoryMap.set(t.category, []);
      }
      categoryMap.get(t.category)!.push(t);
    });

    const categoryStats: CategoryStat[] = Array.from(categoryMap.entries()).map(([category, trans]) => {
      const amount = trans.reduce((sum, t) => sum + t.amount, 0);
      return {
        category,
        amount,
        count: trans.length,
        percentage: totalAmount > 0 ? (amount / totalAmount) * 100 : 0,
        transactions: trans.sort((a, b) => b.amount - a.amount),
      };
    }).sort((a, b) => b.amount - a.amount);

    // 按月份统计
    const monthlyMap = new Map<string, { amount: number; count: number }>();
    transactions.forEach(t => {
      const monthKey = dayjs(t.date).format('YYYY-MM');
      if (!monthlyMap.has(monthKey)) {
        monthlyMap.set(monthKey, { amount: 0, count: 0 });
      }
      const stat = monthlyMap.get(monthKey)!;
      stat.amount += t.amount;
      stat.count += 1;
    });

    const monthlyComparison: MonthlyComparison[] = Array.from(monthlyMap.entries()).map(([month, stat]) => ({
      month,
      amount: stat.amount,
      count: stat.count,
    })).sort((a, b) => a.month.localeCompare(b.month));

    // 获取支出排行前10
    const topTransactions = [...transactions]
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 10);

    // 按支付方式统计
    const paymentMap = new Map<string, { amount: number; count: number }>();
    transactions.forEach(t => {
      if (!paymentMap.has(t.platform)) {
        paymentMap.set(t.platform, { amount: 0, count: 0 });
      }
      const stat = paymentMap.get(t.platform)!;
      stat.amount += t.amount;
      stat.count += 1;
    });

    const paymentMethodStats: PaymentMethodStat[] = Array.from(paymentMap.entries()).map(([platform, stat]) => ({
      platform,
      amount: stat.amount,
      count: stat.count,
      percentage: totalAmount > 0 ? (stat.amount / totalAmount) * 100 : 0,
    })).sort((a, b) => b.amount - a.amount);

    return {
      totalAmount,
      categoryStats,
      monthlyComparison,
      topTransactions,
      paymentMethodStats,
    };
  },
};
