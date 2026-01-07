import React, { useState, useEffect } from 'react';
import { Form, Input, Button, DatePicker, Selector, Stepper, Toast } from 'antd-mobile';
import type { Transaction, Category, IncomeCategory, PaymentPlatform, TransactionType } from '../../types';
import { classifierService } from '../../services/classifier.service';
import dayjs from 'dayjs';
import './TransactionEditor.css';

interface TransactionEditorProps {
  initialData?: Partial<Transaction>;
  onSave: (data: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onCancel?: () => void;
}

const expenseCategories: Category[] = ['餐饮', '交通', '购物', '娱乐', '生活', '医疗', '转账', '其他'];
const incomeCategories: IncomeCategory[] = ['工资', '奖金', '投资', '兼职', '红包', '退款', '其他'];

const platforms: { label: string; value: PaymentPlatform }[] = [
  { label: '支付宝', value: 'alipay' },
  { label: '微信', value: 'wechat' },
  { label: '银行卡', value: 'bank' },
  { label: '其他', value: 'unknown' },
];

export const TransactionEditor: React.FC<TransactionEditorProps> = ({
  initialData,
  onSave,
  onCancel,
}) => {
  const [form] = Form.useForm();
  const [amount, setAmount] = useState(initialData?.amount || 0);
  const [type, setType] = useState<TransactionType>(initialData?.type || 'expense');
  const [merchant, setMerchant] = useState(initialData?.merchant || '');
  const [category, setCategory] = useState<Category | IncomeCategory>(
    initialData?.category || (initialData?.type === 'income' ? '其他' : '其他')
  );
  const [platform, setPlatform] = useState<PaymentPlatform>(
    initialData?.platform || 'unknown'
  );
  const [date, setDate] = useState<Date | undefined>(initialData?.date);
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [suggestedCategories, setSuggestedCategories] = useState<Category[]>([]);

  useEffect(() => {
    if (!initialData) return;
    const nextAmount = initialData.amount ?? 0;
    const nextType = initialData.type ?? 'expense';
    const nextMerchant = initialData.merchant ?? '';
    const nextCategory = initialData.category ?? '其他';
    const nextPlatform = initialData.platform ?? 'unknown';
    const nextDate = initialData.date;

    setAmount(nextAmount);
    setType(nextType);
    setMerchant(nextMerchant);
    setCategory(nextCategory);
    setPlatform(nextPlatform);
    setDate(nextDate);
    form.setFieldsValue({
      amount: nextAmount,
      type: nextType,
      merchant: nextMerchant,
      category: nextCategory,
      platform: nextPlatform,
      date: nextDate,
    });
  }, [
    initialData?.amount,
    initialData?.type,
    initialData?.merchant,
    initialData?.category,
    initialData?.platform,
    initialData?.date,
    form,
  ]);

  // 当备注改变时，更新类别建议（仅支出类型）
  useEffect(() => {
    if (type === 'expense' && merchant) {
      const suggestions = classifierService.getSuggestedCategories(
        merchant,
        initialData?.ocrText || ''
      );
      setSuggestedCategories(suggestions);

      // 如果还没选择类别，自动选择第一个建议
      if (!initialData?.category && suggestions.length > 0) {
        setCategory(suggestions[0]);
      }
    } else {
      setSuggestedCategories([]);
    }
  }, [merchant, type, initialData?.ocrText, initialData?.category]);

  const handleSubmit = () => {
    const transactionData: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'> = {
      amount,
      type,
      merchant,
      category,
      platform,
      date: date || new Date(),
      imageUrl: initialData?.imageUrl,
      ocrText: initialData?.ocrText,
      isManualEdited: initialData?.isManualEdited ?? false,
    };

    onSave(transactionData);
  };

  // 获取当前类型的类别列表
  const currentCategories = type === 'expense' ? expenseCategories : incomeCategories;

  return (
    <div className="transaction-editor">
      <Form
        form={form}
        layout="horizontal"
        footer={
          <div className="form-footer">
            {onCancel && (
              <Button block size="large" onClick={onCancel}>
                取消
              </Button>
            )}
            <Button block type="submit" color="primary" size="large" onClick={handleSubmit}>
              保存
            </Button>
          </div>
        }
      >
        {/* 类型 */}
        <Form.Item label="类型" name="type">
          <Selector
            options={[
              { label: '支出', value: 'expense' },
              { label: '收入', value: 'income' },
            ]}
            value={[type]}
            onChange={(val) => {
              const newType = val[0] as TransactionType;
              setType(newType);
              // 切换类型时重置类别为默认值
              setCategory('其他');
            }}
          />
        </Form.Item>

        {/* 金额 */}
        <Form.Item label="金额" name="amount">
          <Stepper
            value={amount}
            onChange={(value) => setAmount(value || 0)}
            step={0.01}
            min={0}
            max={999999}
            digits={2}
          />
        </Form.Item>

        {/* 备注 */}
        <Form.Item label="备注" name="merchant">
          <Input
            placeholder="请输入商品/备注信息"
            value={merchant}
            onChange={(val) => setMerchant(val)}
          />
        </Form.Item>

        {/* 平台 */}
        <Form.Item label="平台" name="platform">
          <Selector
            options={platforms}
            value={[platform]}
            onChange={(val) => setPlatform(val[0] as PaymentPlatform)}
          />
        </Form.Item>

        {/* 类别 */}
        <Form.Item label="类别" name="category">
          <Selector
            options={currentCategories.map((cat) => ({
              label: cat,
              value: cat,
            }))}
            value={[category]}
            onChange={(val) => setCategory(val[0] as Category | IncomeCategory)}
            columns={4}
          />
        </Form.Item>

        {/* 建议类别 - 仅支出类型显示 */}
        {type === 'expense' && suggestedCategories.length > 0 && (
          <div className="suggested-categories">
            <div className="suggestion-label">智能推荐:</div>
            <div className="suggestion-tags">
              {suggestedCategories.map((cat) => (
                <span
                  key={cat}
                  className={`suggestion-tag ${category === cat ? 'active' : ''}`}
                  onClick={() => setCategory(cat)}
                >
                  {cat}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* 日期 */}
        <Form.Item label="日期" name="date">
          <div
            onClick={() => setDatePickerVisible(true)}
            style={{
              padding: '8px 12px',
              background: '#f5f5f5',
              borderRadius: '4px',
              cursor: 'pointer',
              userSelect: 'none'
            }}
          >
            {date ? dayjs(date).format('YYYY-MM-DD HH:mm') : '点击选择日期'}
          </div>
        </Form.Item>

        <DatePicker
          visible={datePickerVisible}
          value={date}
          onClose={() => setDatePickerVisible(false)}
          onConfirm={(val) => {
            setDate(val);
            form.setFieldValue('date', val);
            setDatePickerVisible(false);
          }}
          precision="minute"
        />

        {/* OCR原文（只读） */}
        {initialData?.ocrText && (
          <Form.Item label="识别原文">
            <div className="ocr-header">
              <Button
                size="mini"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(initialData.ocrText || '');
                    Toast.show({ icon: 'success', content: '已复制到剪贴板' });
                  } catch (error) {
                    console.error('复制失败:', error);
                    Toast.show({ icon: 'fail', content: '复制失败，请手动选择' });
                  }
                }}
              >
                复制
              </Button>
            </div>
            <div className="ocr-text">{initialData.ocrText}</div>
          </Form.Item>
        )}
      </Form>
    </div>
  );
};
