import React from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell
} from 'recharts';

const COLORS = ['#667eea', '#764ba2', '#f093fb', '#4facfe', '#43e97b',
                '#fa709a', '#fee140', '#30cfd0', '#a18cd1', '#fda085'];

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload || !payload.length) return null;
  const { fullName, count } = payload[0].payload;
  return (
    <div style={{
      background: '#1e293b',
      color: '#f1f5f9',
      padding: '0.6rem 0.9rem',
      borderRadius: '8px',
      fontSize: '0.85rem',
      maxWidth: '260px',
      boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
      lineHeight: 1.5
    }}>
      <div style={{ fontWeight: 600, marginBottom: '0.25rem', wordBreak: 'break-word' }}>
        {fullName}
      </div>
      <div style={{ color: '#94a3b8' }}>
        Заказов: <span style={{ color: '#fff', fontWeight: 600 }}>{count}</span>
      </div>
    </div>
  );
};

const RouteChart = ({ data }) => {
  const chartData = Object.entries(data || {})
    .map(([name, value]) => ({ name, fullName: name, count: value }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)
    .map((item, idx) => ({ ...item, label: String(idx + 1) }));

  if (chartData.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>
        Нет данных
      </div>
    );
  }

  return (
    <div>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 12, fill: '#9ca3af' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 12, fill: '#9ca3af' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(102,126,234,0.08)' }} />
          <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={48}>
            {chartData.map((_, index) => (
              <Cell key={index} fill={COLORS[index % COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <p style={{ textAlign: 'center', fontSize: '0.78rem', color: '#9ca3af', marginTop: '0.25rem' }}>
        Наведите на столбец, чтобы увидеть маршрут
      </p>
    </div>
  );
};

export default RouteChart;
