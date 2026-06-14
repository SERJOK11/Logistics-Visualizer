import React, { useCallback, useEffect, useMemo, useState } from 'react';
import './ShipmentFilters.css';

const createFilters = (source = {}) => ({
  startDate: source.startDate || '',
  endDate: source.endDate || '',
  from: source.from || '',
  to: source.to || '',
  status: source.status || [],
  cargoType: source.cargoType || '',
  client: source.client || '',
  driver: source.driver || ''
});

const statusOptions = [
  { value: 'pending', label: 'Запланирован' },
  { value: 'in_transit', label: 'В пути' },
  { value: 'delivered', label: 'Доставлен' },
  { value: 'cancelled', label: 'Отменён' }
];

const ShipmentFilters = ({ onFilterChange, initialFilters = {} }) => {
  const [filters, setFilters] = useState(() => createFilters(initialFilters));
  const [hasPendingChanges, setHasPendingChanges] = useState(false);

  useEffect(() => {
    setFilters(createFilters(initialFilters));
    setHasPendingChanges(false);
  }, [initialFilters]);

  const activeFiltersCount = useMemo(() => (
    Object.values(filters).reduce((count, value) => {
      if (Array.isArray(value)) return count + (value.length > 0 ? 1 : 0);
      if (typeof value === 'string') return count + (value.trim() ? 1 : 0);
      return count;
    }, 0)
  ), [filters]);

  const handleChange = useCallback((field, value) => {
    setFilters(prev => ({
      ...prev,
      [field]: value
    }));
    setHasPendingChanges(true);
  }, []);

  const handleStatusToggle = useCallback((statusValue) => {
    setFilters(prev => {
      const statusArray = prev.status || [];
      const newStatus = statusArray.includes(statusValue)
        ? statusArray.filter(s => s !== statusValue)
        : [...statusArray, statusValue];
      return { ...prev, status: newStatus };
    });
    setHasPendingChanges(true);
  }, []);

  const handleApply = useCallback(() => {
    onFilterChange(filters);
    setHasPendingChanges(false);
  }, [filters, onFilterChange]);

  const handleReset = useCallback(() => {
    const emptyFilters = createFilters();
    setFilters(emptyFilters);
    onFilterChange(emptyFilters);
    setHasPendingChanges(false);
  }, [onFilterChange]);

  const handleEnterApply = useCallback((event) => {
    if (event.key === 'Enter' && hasPendingChanges) {
      event.preventDefault();
      handleApply();
    }
  }, [handleApply, hasPendingChanges]);

  return (
    <div className="shipment-filters">
      <div className="filters-header">
        <h3>Фильтры</h3>
        <div className="filters-header-actions">
          <span className="filters-active-count">Активно: {activeFiltersCount}</span>
          <button className="reset-button" onClick={handleReset}>Сбросить</button>
          <button
            className="apply-button"
            onClick={handleApply}
            disabled={!hasPendingChanges}
          >
            Применить
          </button>
        </div>
      </div>
      
      <div className="filters-grid">
        <div className="filter-group">
          <label>Дата начала</label>
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => handleChange('startDate', e.target.value)}
          />
        </div>

        <div className="filter-group">
          <label>Дата окончания</label>
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => handleChange('endDate', e.target.value)}
          />
        </div>

        <div className="filter-group">
          <label>Откуда (адрес отправления)</label>
          <input
            type="text"
            placeholder="Город отправления"
            value={filters.from}
            onChange={(e) => handleChange('from', e.target.value)}
            onKeyDown={handleEnterApply}
          />
        </div>

        <div className="filter-group">
          <label>Куда (адрес доставки)</label>
          <input
            type="text"
            placeholder="Город доставки"
            value={filters.to}
            onChange={(e) => handleChange('to', e.target.value)}
            onKeyDown={handleEnterApply}
          />
        </div>

        <div className="filter-group">
          <label>Статус</label>
          <div className="status-checkboxes">
            {statusOptions.map(option => (
              <label key={option.value} className="checkbox-label">
                <input
                  type="checkbox"
                  checked={filters.status.includes(option.value)}
                  onChange={() => handleStatusToggle(option.value)}
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <label>Тип груза</label>
          <input
            type="text"
            placeholder="Тип груза"
            value={filters.cargoType}
            onChange={(e) => handleChange('cargoType', e.target.value)}
            onKeyDown={handleEnterApply}
          />
        </div>

        <div className="filter-group">
          <label>Клиент</label>
          <input
            type="text"
            placeholder="Имя клиента"
            value={filters.client}
            onChange={(e) => handleChange('client', e.target.value)}
            onKeyDown={handleEnterApply}
          />
        </div>

        <div className="filter-group">
          <label>Водитель</label>
          <input
            type="text"
            placeholder="Имя водителя"
            value={filters.driver}
            onChange={(e) => handleChange('driver', e.target.value)}
            onKeyDown={handleEnterApply}
          />
        </div>
      </div>
    </div>
  );
};

export default ShipmentFilters;

