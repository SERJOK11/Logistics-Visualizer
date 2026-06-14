import React from 'react';
import { formatAvgDeliveryTime } from '../../utils/formatAvgDeliveryTime';

const TimeMetricsChart = ({ avgDeliveryTime }) => {
  const { displayValue, displayUnit, daysForProgress } = formatAvgDeliveryTime(avgDeliveryTime);

  const maxDays = Math.max(daysForProgress * 1.5, 10);
  const percentage = (daysForProgress / maxDays) * 100;

  return (
    <div style={{ padding: '2rem' }}>
      <div style={{ 
        fontSize: '3rem', 
        fontWeight: 'bold', 
        textAlign: 'center',
        color: '#667eea',
        marginBottom: '1rem'
      }}>
        {displayValue}
      </div>
      <div style={{ 
        fontSize: '1.2rem', 
        textAlign: 'center',
        color: '#666',
        marginBottom: '2rem'
      }}>
        {displayUnit}
      </div>
      <div style={{
        width: '100%',
        height: '40px',
        backgroundColor: '#e0e0e0',
        borderRadius: '20px',
        overflow: 'hidden',
        position: 'relative'
      }}>
        <div style={{
          width: `${percentage}%`,
          height: '100%',
          backgroundColor: '#667eea',
          borderRadius: '20px',
          transition: 'width 0.5s ease'
        }} />
      </div>
      <div style={{
        marginTop: '1rem',
        textAlign: 'center',
        color: '#999',
        fontSize: '0.9rem'
      }}>
        Среднее время доставки для завершённых заказов
      </div>
    </div>
  );
};

export default TimeMetricsChart;

