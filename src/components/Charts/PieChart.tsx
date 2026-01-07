import React, { useState } from 'react';
import { PieChart as RechartsPieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip, Sector } from 'recharts';

interface PieChartProps {
  data: Array<{ name: string; value: number }>;
  colors?: string[];
}

const DEFAULT_COLORS = [
  '#FF6384',
  '#36A2EB',
  '#FFCE56',
  '#4BC0C0',
  '#9966FF',
  '#FF9F40',
  '#FF6384',
  '#C9CBCF',
];

export const PieChart: React.FC<PieChartProps> = ({ data, colors = DEFAULT_COLORS }) => {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const renderLabel = (props: { percent?: number }) => {
    if (props.percent === undefined) return '';
    return `${(props.percent * 100).toFixed(1)}%`;
  };

  const renderActiveShape = (props: any) => {
    const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill } = props;
    return (
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius}
        outerRadius={outerRadius + 6}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
      />
    );
  };

  return (
    <ResponsiveContainer width="100%" height={300}>
      <RechartsPieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          labelLine={false}
          label={renderLabel}
          innerRadius={48}
          outerRadius={86}
          paddingAngle={2}
          fill="#8884d8"
          dataKey="value"
          {...({ activeIndex: activeIndex ?? undefined } as unknown as Record<string, unknown>)}
          activeShape={renderActiveShape}
          onMouseEnter={(_, index) => setActiveIndex(index)}
          onMouseLeave={() => setActiveIndex(null)}
        >
          {data.map((_, index) => (
            <Cell
              key={`cell-${index}`}
              fill={colors[index % colors.length]}
              stroke="#fff"
              strokeWidth={1}
            />
          ))}
        </Pie>
        <Tooltip
          formatter={(value, name) => {
            const numericValue = typeof value === 'number' ? value : Number(value);
            const label = Number.isFinite(numericValue) ? `¥${numericValue.toFixed(2)}` : '';
            return [label, String(name ?? '')];
          }}
        />
        <Legend verticalAlign="bottom" height={36} />
      </RechartsPieChart>
    </ResponsiveContainer>
  );
};
