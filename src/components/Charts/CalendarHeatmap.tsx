import React from 'react';
import dayjs from 'dayjs';
import './CalendarHeatmap.css';

interface CalendarHeatmapProps {
  data: Array<{ date: string; amount: number }>;
  year: number;
  month: number;
}

export const CalendarHeatmap: React.FC<CalendarHeatmapProps> = ({ data, year, month }) => {
  // 创建日期到金额的映射
  const dataMap = new Map(data.map(d => [d.date, d.amount]));

  // 获取该月的第一天和最后一天
  const firstDay = dayjs(`${year}-${month}-01`);
  const daysInMonth = firstDay.daysInMonth();

  // 生成日历数据
  const weeks: Array<Array<{ date: string; amount: number; day: number } | null>> = [];
  let currentWeek: Array<{ date: string; amount: number; day: number } | null> = new Array(7).fill(null);

  for (let day = 1; day <= daysInMonth; day++) {
    const date = dayjs(`${year}-${month}-${day}`);
    const weekday = date.day();
    const dateStr = date.format('YYYY-MM-DD');
    const amount = dataMap.get(dateStr) || 0;

    currentWeek[weekday] = { date: dateStr, amount, day };

    if (weekday === 6 || day === daysInMonth) {
      weeks.push([...currentWeek]);
      currentWeek = new Array(7).fill(null);
    }
  }

  const weekDays = ['日', '一', '二', '三', '四', '五', '六'];

  return (
    <div className="calendar-heatmap">
      <div className="heatmap-header">
        <div className="heatmap-weekdays">
          {weekDays.map((day, index) => (
            <div key={index} className="weekday-label">
              {day}
            </div>
          ))}
        </div>
      </div>
      <div className="heatmap-body">
        {weeks.map((week, weekIndex) => (
          <div key={weekIndex} className="heatmap-week">
            {week.map((dayData, dayIndex) => (
              <div
                key={dayIndex}
                className={`heatmap-day ${dayData ? 'has-data' : 'empty'}`}
                title={dayData ? `${dayData.date}: ¥${dayData.amount.toFixed(2)}` : ''}
              >
                {dayData && (
                  <>
                    <span className="day-number">{dayData.day}</span>
                    {dayData.amount > 0 && (
                      <span className="day-amount">¥{dayData.amount.toFixed(0)}</span>
                    )}
                  </>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};
