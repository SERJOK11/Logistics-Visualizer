import React, { useEffect, useState, useCallback } from 'react';
import { shipmentsAPI } from '../../services/api';
import StatCards from './StatCards';
import StatusChart from '../Charts/StatusChart';
import RouteChart from '../Charts/RouteChart';
import TimeMetricsChart from '../Charts/TimeMetricsChart';
import './Dashboard.css';

const Dashboard = () => {
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadStatistics = useCallback(async () => {
    try {
      setLoading(true);
      const response = await shipmentsAPI.getStatistics();
      setStatistics(response.data);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.error || 'Не удалось загрузить статистику');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatistics();
  }, [loadStatistics]);

  if (loading) {
    return <div className="dashboard-loading">Загрузка статистики...</div>;
  }

  if (error) {
    return <div className="dashboard-error">Ошибка: {error}</div>;
  }

  if (!statistics) {
    return <div className="dashboard-empty">Нет данных</div>;
  }

  return (
    <div className="dashboard">
      <h1 className="dashboard-title">Панель управления</h1>
      <StatCards statistics={statistics} />
      <div className="dashboard-charts">
        <div className="dashboard-chart">
          <h2>Заказы по статусу</h2>
          <StatusChart data={statistics.statusStats} />
        </div>
        <div className="dashboard-chart">
          <h2>Популярные маршруты</h2>
          <RouteChart data={statistics.routeStats} />
        </div>
        <div className="dashboard-chart">
          <h2>Среднее время доставки</h2>
          <TimeMetricsChart avgDeliveryTime={statistics.avgDeliveryTime} />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

