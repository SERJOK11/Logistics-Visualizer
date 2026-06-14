import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';

const COLORS = {
  pending: '#f39c12',
  published: '#8b5cf6',
  assigned: '#3498db',
  in_transit: '#3498db',
  delivered: '#27ae60',
  cancelled: '#e74c3c'
};

const StatusChart = ({ data }) => {
  const statusLabels = {
    pending: 'Запланирован',
    published: 'В пуле',
    assigned: 'Назначен',
    in_transit: 'В пути',
    delivered: 'Доставлен',
    cancelled: 'Отменён'
  };

  const chartData = Object.entries(data || {}).map(([name, value]) => ({
    name: statusLabels[name] || name.replace('_', ' '),
    value,
    originalName: name
  }));

  if (chartData.length === 0) {
    return <div style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>Нет данных</div>;
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={chartData}
          cx="50%"
          cy="50%"
          labelLine={false}
          label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
          outerRadius={80}
          fill="#8884d8"
          dataKey="value"
        >
          {chartData.map((entry, index) => {
            const statusKey = entry.originalName;
            return <Cell key={`cell-${index}`} fill={COLORS[statusKey] || '#8884d8'} />;
          })}
        </Pie>
        <Tooltip />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
};

export default StatusChart;

