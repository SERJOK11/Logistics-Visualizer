import React from 'react';
import { formatAvgDeliveryTime } from '../../utils/formatAvgDeliveryTime';
import './StatCards.css';

const StatCards = ({ statistics }) => {
  const statusLabels = {
    pending: 'Запланирован',
    published: 'В пуле',
    assigned: 'Назначен',
    in_transit: 'В пути',
    delivered: 'Доставлен',
    cancelled: 'Отменён'
  };

  const statusCounts = Object.entries(statistics.statusStats || {}).map(([status, count]) => ({
    label: statusLabels[status] || status,
    value: count,
    status
  }));
  const avgDeliveryTime = formatAvgDeliveryTime(statistics.avgDeliveryTime);

  return (
    <div className="stat-cards">
      <div className="stat-card total">
        <div className="stat-card-label">Всего заказов</div>
        <div className="stat-card-value">{statistics.total || 0}</div>
      </div>
      {statusCounts.map((item) => (
        <div key={item.status} className={`stat-card ${item.status}`}>
          <div className="stat-card-label">{item.label}</div>
          <div className="stat-card-value">{item.value}</div>
        </div>
      ))}
      {statistics.avgDeliveryTime !== undefined && (
        <div className="stat-card delivery">
          <div className="stat-card-label">Среднее время доставки</div>
          <div className="stat-card-value">{avgDeliveryTime.displayValue} {avgDeliveryTime.displayUnit}</div>
        </div>
      )}
    </div>
  );
};

export default StatCards;

