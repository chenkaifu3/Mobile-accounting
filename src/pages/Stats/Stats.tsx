import React, { useEffect, useState } from 'react';
import { Tabs, DatePicker, NavBar, Selector } from 'antd-mobile';
import { useNavigate } from 'react-router-dom';
import { MonthlyStatsPage } from '../../components/MonthlyStatsPage';
import { YearlyStatsPage } from '../../components/YearlyStatsPage';
import type { TransactionType } from '../../types';
import dayjs from 'dayjs';
import './Stats.css';

export const Stats: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'monthly' | 'yearly'>('monthly');
  const [transactionType, setTransactionType] = useState<TransactionType>('expense');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [datePickerVisible, setDatePickerVisible] = useState(false);

  const currentYear = dayjs(selectedDate).year();
  const currentMonth = dayjs(selectedDate).month() + 1;

  const handleDateChange = (date: Date) => {
    setSelectedDate(date);
    setDatePickerVisible(false);
  };

  useEffect(() => {
    if (transactionType === 'income' && activeTab === 'monthly') {
      setActiveTab('yearly');
    }
  }, [transactionType, activeTab]);

  return (
    <div className="stats-page">
      <NavBar onBack={() => navigate('/')}>收支分析</NavBar>

      <div className="type-selector">
        <Selector
          options={[
            { label: '支出', value: 'expense' },
            { label: '收入', value: 'income' },
          ]}
          value={[transactionType]}
          onChange={(val) => setTransactionType(val[0] as TransactionType)}
          columns={2}
        />
      </div>

      <div className="date-selector">
        <div
          className="date-display"
          onClick={() => setDatePickerVisible(true)}
        >
          {activeTab === 'monthly'
            ? dayjs(selectedDate).format('YYYY年M月')
            : dayjs(selectedDate).format('YYYY年')}
        </div>
      </div>

      <DatePicker
        visible={datePickerVisible}
        value={selectedDate}
        onClose={() => setDatePickerVisible(false)}
        onConfirm={handleDateChange}
        precision={activeTab === 'monthly' ? 'month' : 'year'}
      />

      <Tabs
        activeKey={activeTab}
        onChange={(key) => setActiveTab(key as 'monthly' | 'yearly')}
        className="stats-tabs"
      >
        {transactionType !== 'income' && (
          <Tabs.Tab title="月度分析" key="monthly">
            <MonthlyStatsPage year={currentYear} month={currentMonth} type={transactionType} />
          </Tabs.Tab>
        )}
        <Tabs.Tab title="年度分析" key="yearly">
          <YearlyStatsPage year={currentYear} type={transactionType} />
        </Tabs.Tab>
      </Tabs>
    </div>
  );
};
