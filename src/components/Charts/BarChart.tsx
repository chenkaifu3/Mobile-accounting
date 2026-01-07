import React from 'react';
import { BarChart as RechartsBarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LabelList } from 'recharts';

interface BarChartProps {
  data: Array<{ name: string; value: number }>;
  color?: string;
}

export const BarChart: React.FC<BarChartProps> = ({ data, color = '#8884d8' }) => {
  // 自定义标签渲染
  const renderCustomLabel = (props: any) => {
    const { x, y, width, value } = props;
    if (value === 0) return null;

    return (
      <text
        x={x + width / 2}
        y={y - 5}
        fill="#666"
        textAnchor="middle"
        fontSize={11}
        fontWeight={500}
      >
        ¥{value.toFixed(0)}
      </text>
    );
  };

  return (
    <ResponsiveContainer width="100%" height={300}>
      <RechartsBarChart
        data={data}
        margin={{ top: 30, right: 20, left: 10, bottom: 5 }}
      >
        <XAxis
          dataKey="name"
          interval={0}
          angle={0}
          textAnchor="middle"
          height={40}
          tick={{ fontSize: 12 }}
          axisLine={{ stroke: '#e8e8e8' }}
          tickLine={false}
        />
        <YAxis hide />
        <Tooltip
          formatter={(value: number | undefined) => value !== undefined ? `¥${value.toFixed(2)}` : ''}
          cursor={{ fill: 'transparent' }}
        />
        <Bar
          dataKey="value"
          fill={color}
          radius={[8, 8, 0, 0]}
          maxBarSize={40}
        >
          <LabelList dataKey="value" content={renderCustomLabel} />
        </Bar>
      </RechartsBarChart>
    </ResponsiveContainer>
  );
};
