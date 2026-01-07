// 支付平台
export type PaymentPlatform = 'alipay' | 'wechat' | 'bank' | 'unknown';

// 交易类型
export type TransactionType = 'expense' | 'income';

// 消费类别
export type Category = '餐饮' | '交通' | '购物' | '娱乐' | '生活' | '医疗' | '转账' | '其他';

// 收入类别
export type IncomeCategory = '工资' | '奖金' | '投资' | '兼职' | '红包' | '退款' | '其他';

// 交易记录类型
export interface Transaction {
  id: string;
  amount: number;
  type: TransactionType;
  platform: PaymentPlatform;
  merchant: string;
  category: Category | IncomeCategory;
  date: Date;
  imageUrl?: string;
  ocrText?: string;
  createdAt: Date;
  updatedAt: Date;
  isManualEdited: boolean;
}

// 平台识别规则
export interface PlatformRule {
  keywords: string[];
  amountPattern: RegExp;
  datePattern: RegExp;
  merchantPattern: RegExp;
}

// OCR识别结果
export interface OCRResult {
  text: string;
  confidence: number;
}

// 解析后的交易信息
export interface ParsedTransaction {
  amount?: number;
  type?: TransactionType;
  platform?: PaymentPlatform;
  merchant?: string;
  category?: Category | IncomeCategory;
  date?: Date;
  confidence: number;
}
