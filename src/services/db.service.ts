import Dexie from 'dexie';
import type { Table } from 'dexie';
import type { Transaction, TransactionType } from '../types';

class AccountingDB extends Dexie {
  transactions!: Table<Transaction, string>;

  constructor() {
    super('AccountingDatabase');

    this.version(1).stores({
      transactions: '++id, date, platform, category, amount, createdAt'
    });

    this.version(2)
      .stores({
        transactions: 'id, date, platform, category, amount, createdAt'
      })
      .upgrade(async (tx) => {
        const table = tx.table('transactions');
        const records = await table.toArray();
        const normalizeDate = (value?: Date | string) => {
          if (!value) return undefined;
          const date = new Date(value);
          return isNaN(date.getTime()) ? undefined : date;
        };
        const normalized = records.map((record) => ({
          ...record,
          id: typeof record.id === 'string' ? record.id : String(record.id),
          date: normalizeDate(record.date) ?? new Date(),
          createdAt: normalizeDate(record.createdAt) ?? new Date(),
          updatedAt: normalizeDate(record.updatedAt) ?? new Date(),
        }));
        await table.bulkPut(normalized);
      });

    this.version(3)
      .stores({
        transactions: 'id, date, platform, category, amount, type, createdAt'
      })
      .upgrade(async (tx) => {
        const table = tx.table('transactions');
        const records = await table.toArray();
        const normalized = records.map((record) => ({
          ...record,
          type: record.type || 'expense', // 默认为支出
        }));
        await table.bulkPut(normalized);
      });
  }
}

// 创建数据库实例
export const db = new AccountingDB();

// 数据库操作服务
export const dbService = {
  // 添加交易记录
  async addTransaction(transaction: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const now = new Date();
    const newTransaction: Transaction = {
      ...transaction,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
    };
    await db.transactions.add(newTransaction);
    return newTransaction.id;
  },

  // 获取所有交易记录
  async getAllTransactions(): Promise<Transaction[]> {
    return await db.transactions.orderBy('date').reverse().toArray();
  },

  // 根据ID获取交易记录
  async getTransactionById(id: string): Promise<Transaction | undefined> {
    return await db.transactions.get(id);
  },

  // 更新交易记录
  async updateTransaction(id: string, updates: Partial<Transaction>): Promise<void> {
    await db.transactions.update(id, {
      ...updates,
      updatedAt: new Date(),
    });
  },

  // 删除交易记录
  async deleteTransaction(id: string): Promise<void> {
    await db.transactions.delete(id);
  },

  // 按日期范围查询
  async getTransactionsByDateRange(startDate: Date, endDate: Date, type?: TransactionType): Promise<Transaction[]> {
    const results = await db.transactions
      .where('date')
      .between(startDate, endDate, true, true)
      .toArray();
    return type ? results.filter(t => t.type === type) : results;
  },

  // 按类别查询
  async getTransactionsByCategory(category: string, type?: TransactionType): Promise<Transaction[]> {
    let query = db.transactions.where('category').equals(category);
    const results = await query.toArray();
    return type ? results.filter(t => t.type === type) : results;
  },

  // 按平台查询
  async getTransactionsByPlatform(platform: string, type?: TransactionType): Promise<Transaction[]> {
    let query = db.transactions.where('platform').equals(platform);
    const results = await query.toArray();
    return type ? results.filter(t => t.type === type) : results;
  },

  // 按类型查询
  async getTransactionsByType(type: TransactionType): Promise<Transaction[]> {
    const all = await db.transactions.toArray();
    return all.filter(t => t.type === type);
  },

  // 统计总金额
  async getTotalAmount(): Promise<number> {
    const transactions = await db.transactions.toArray();
    return transactions.reduce((sum, t) => sum + t.amount, 0);
  },

  // 按类别统计
  async getAmountByCategory(): Promise<Record<string, number>> {
    const transactions = await db.transactions.toArray();
    return transactions.reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {} as Record<string, number>);
  },

  // 导出数据为JSON
  async exportToJSON(): Promise<string> {
    const transactions = await db.transactions.toArray();
    return JSON.stringify(transactions, null, 2);
  },

  // 导入数据from JSON
  async importFromJSON(jsonData: string): Promise<number> {
    try {
      const transactions = JSON.parse(jsonData) as Array<Partial<Transaction>>;
      const normalizeDate = (value?: Date | string) => {
        if (!value) return undefined;
        const date = new Date(value);
        return isNaN(date.getTime()) ? undefined : date;
      };
      const normalized = transactions.map((transaction) => ({
        ...transaction,
        id: transaction.id || crypto.randomUUID(),
        amount: transaction.amount ?? 0,
        type: transaction.type ?? 'expense',
        platform: transaction.platform ?? 'unknown',
        merchant: transaction.merchant ?? '',
        category: transaction.category ?? '其他',
        date: normalizeDate(transaction.date) ?? new Date(),
        createdAt: normalizeDate(transaction.createdAt) ?? new Date(),
        updatedAt: normalizeDate(transaction.updatedAt) ?? new Date(),
        isManualEdited: transaction.isManualEdited ?? false,
      })) as Transaction[];
      await db.transactions.bulkAdd(normalized);
      return normalized.length;
    } catch (error) {
      console.error('导入数据失败:', error);
      throw new Error('无效的JSON数据');
    }
  },

  // 清空所有数据
  async clearAll(): Promise<void> {
    await db.transactions.clear();
  },
};
