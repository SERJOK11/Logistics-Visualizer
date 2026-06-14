import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { shipmentsAPI, reportsAPI } from '../../services/api';
import ShipmentCard from './ShipmentCard';
import ShipmentFilters from './ShipmentFilters';
import ReportExport from '../Reports/ReportExport';
import './ShipmentList.css';

const normalizeFilters = (filters = {}, page = 1) => {
  const params = {
    page,
    limit: 50,
    ...filters,
    status: filters.status && filters.status.length > 0 ? filters.status : undefined
  };

  Object.keys(params).forEach((key) => {
    if (params[key] === '' || (Array.isArray(params[key]) && params[key].length === 0)) {
      delete params[key];
    }
  });

  return params;
};

const ShipmentList = () => {
  const navigate = useNavigate();
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({});
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 0
  });

  const loadShipments = useCallback(async (currentFilters, page = 1) => {
    try {
      setLoading(true);
      setError(null);

      const params = normalizeFilters(currentFilters, page);
      const response = await shipmentsAPI.getAll(params);
      setShipments(response.data.shipments);
      setPagination(response.data.pagination);
    } catch (err) {
      setError(err.response?.data?.error || 'Не удалось загрузить заказы');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadShipments(filters, 1);
  }, [filters, loadShipments]);

  const handleFilterChange = useCallback((newFilters) => {
    setFilters(newFilters);
  }, []);

  const handlePageChange = useCallback((newPage) => {
    loadShipments(filters, newPage);
  }, [filters, loadShipments]);

  const handleRetry = useCallback(() => {
    loadShipments(filters, pagination.page);
  }, [filters, loadShipments, pagination.page]);

  const handleShipmentChanged = useCallback(() => {
    loadShipments(filters, pagination.page);
  }, [filters, loadShipments, pagination.page]);

  const handleExport = async () => {
    try {
      const params = normalizeFilters(filters);
      const response = await reportsAPI.exportToExcel(params);
      
      // Create blob and download
      const blob = new Blob([response.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `shipments_${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Export error:', err);
      alert('Не удалось экспортировать данные');
    }
  };

  return (
    <div className="shipment-list">
      <div className="shipment-list-header">
        <h1 className="shipment-list-title">Заказы</h1>
        <ReportExport onExport={handleExport} />
      </div>

      <ShipmentFilters onFilterChange={handleFilterChange} initialFilters={filters} />

      {loading && <div className="shipment-list-loading">Загрузка заказов...</div>}
      
      {error && (
        <div className="shipment-list-error">
          <p>Ошибка: {error}</p>
          <button className="shipment-list-retry-btn" onClick={handleRetry}>
            Повторить
          </button>
        </div>
      )}

      {!loading && !error && (
        <>
          <p className="shipment-list-meta">Найдено заказов: {pagination.total}</p>
          {shipments.length === 0 ? (
            <div className="shipment-list-empty">
              <p>Заказы не найдены. Попробуйте изменить фильтры.</p>
              <button
                className="shipment-list-create-btn"
                onClick={() => navigate('/new-shipment')}
              >
                Создать заказ
              </button>
            </div>
          ) : (
            <>
              <div className="shipment-grid">
                {shipments.map(shipment => (
                  <ShipmentCard
                    key={shipment.id}
                    shipment={shipment}
                    onChanged={handleShipmentChanged}
                  />
                ))}
              </div>

              {pagination.totalPages > 1 && (
                <div className="pagination">
                  <button
                    onClick={() => handlePageChange(pagination.page - 1)}
                    disabled={pagination.page === 1}
                    className="pagination-btn"
                  >
                    Назад
                  </button>
                  <span className="pagination-info">
                    Страница {pagination.page} из {pagination.totalPages} (всего {pagination.total})
                  </span>
                  <button
                    onClick={() => handlePageChange(pagination.page + 1)}
                    disabled={pagination.page >= pagination.totalPages}
                    className="pagination-btn"
                  >
                    Вперёд
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
};

export default ShipmentList;

