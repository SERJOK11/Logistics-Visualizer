import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { shipmentsAPI } from '../../services/api';
import './NewShipment.css';

const STATUS_OPTIONS = [
  { value: 'pending',    label: 'Черновик' },
  { value: 'published',  label: 'В пуле' },
  { value: 'assigned',   label: 'Назначен' },
  { value: 'in_transit', label: 'В пути' },
  { value: 'delivered',  label: 'Доставлен' },
  { value: 'cancelled',  label: 'Отменён' }
];

const EditShipment = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState(null);
  const [fetchError, setFetchError] = useState('');
  const [status, setStatus] = useState({ loading: false, error: null, success: null });

  useEffect(() => {
    const loadShipment = async () => {
      try {
        const response = await shipmentsAPI.getById(id);
        const s = response.data;
        setForm({
          from: s.route?.from || '',
          to: s.route?.to || '',
          distance: s.route?.distance ?? '',
          price: s.price ?? '',
          client: s.client || '',
          driver: s.driver || '',
          vehicle: s.vehicle || '',
          cargoType: s.cargoType || '',
          status: s.status || 'pending',
          startDate: s.startDate ? s.startDate.slice(0, 16) : '',
          estimatedDurationHours: s.estimatedDurationHours ?? '1'
        });
      } catch {
        setFetchError('Не удалось загрузить данные заказа.');
      }
    };
    loadShipment();
  }, [id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ loading: true, error: null, success: null });

    try {
      const payload = {
        route: {
          from: form.from.trim(),
          to: form.to.trim(),
          ...(form.distance !== '' ? { distance: Number(form.distance) } : {})
        },
        price: form.price !== '' ? Number(form.price) : undefined,
        client: form.client.trim() || undefined,
        driver: form.driver.trim() || undefined,
        vehicle: form.vehicle.trim() || undefined,
        cargoType: form.cargoType.trim() || undefined,
        status: form.status,
        startDate: form.startDate ? new Date(form.startDate).toISOString() : new Date().toISOString(),
        estimatedDurationHours: form.estimatedDurationHours ? Number(form.estimatedDurationHours) : 1
      };

      await shipmentsAPI.update(id, payload);
      setStatus({ loading: false, error: null, success: 'Заказ обновлён.' });
      setTimeout(() => navigate('/shipments'), 1000);
    } catch (err) {
      const errData = err.response?.data;
      const msg =
        errData?.error ||
        (Array.isArray(errData?.errors) ? errData.errors.map(e => e.msg).join(' ') : null) ||
        'Не удалось сохранить изменения.';
      setStatus({ loading: false, success: null, error: msg });
    }
  };

  if (fetchError) {
    return <div className="new-shipment"><p className="new-shipment-subtitle" style={{ color: '#b91c1c' }}>{fetchError}</p></div>;
  }
  if (!form) {
    return <div className="new-shipment"><p className="new-shipment-subtitle">Загрузка...</p></div>;
  }

  const isDisabled = !form.from.trim() || !form.to.trim();

  return (
    <div className="new-shipment">
      <h1 className="new-shipment-title">Редактирование заказа</h1>
      <p className="new-shipment-subtitle">Измените нужные поля и сохраните.</p>

      <form className="new-shipment-form" onSubmit={handleSubmit}>
        <div className="new-shipment-grid">
          <div className="form-group full-width">
            <label htmlFor="from">Откуда *</label>
            <input id="from" name="from" type="text" value={form.from} onChange={handleChange}
              required placeholder="Санкт-Петербург, Невский пр., 1" />
          </div>

          <div className="form-group full-width">
            <label htmlFor="to">Куда *</label>
            <input id="to" name="to" type="text" value={form.to} onChange={handleChange}
              required placeholder="Санкт-Петербург, Московский пр., 190" />
          </div>

          <div className="form-group">
            <label htmlFor="status">Статус</label>
            <select id="status" name="status" value={form.status} onChange={handleChange} className="form-select">
              {STATUS_OPTIONS.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="startDate">Дата начала</label>
            <input id="startDate" name="startDate" type="datetime-local"
              value={form.startDate} onChange={handleChange} />
          </div>

          <div className="form-group">
            <label htmlFor="estimatedDurationHours">Плановое время, ч</label>
            <input id="estimatedDurationHours" name="estimatedDurationHours" type="number"
              min="0.1" step="0.5" value={form.estimatedDurationHours} onChange={handleChange} />
          </div>

          <div className="form-group">
            <label htmlFor="price">Цена доставки, ₽</label>
            <input id="price" name="price" type="number" min="0" step="0.01"
              value={form.price} onChange={handleChange} />
          </div>

          <div className="form-group">
            <label htmlFor="client">Клиент</label>
            <input id="client" name="client" type="text" value={form.client} onChange={handleChange} />
          </div>

          <div className="form-group">
            <label htmlFor="distance">Расстояние, км</label>
            <input id="distance" name="distance" type="number" min="0" step="0.1"
              value={form.distance} onChange={handleChange} />
          </div>

          <div className="form-group">
            <label htmlFor="driver">Водитель (ФИО)</label>
            <input id="driver" name="driver" type="text" value={form.driver}
              onChange={handleChange} placeholder="Заполняется при назначении" />
          </div>

          <div className="form-group">
            <label htmlFor="vehicle">Транспортное средство</label>
            <input id="vehicle" name="vehicle" type="text" value={form.vehicle}
              onChange={handleChange} placeholder="Газель А123ВС78" />
          </div>

          <div className="form-group">
            <label htmlFor="cargoType">Тип груза</label>
            <input id="cargoType" name="cargoType" type="text" value={form.cargoType}
              onChange={handleChange} />
          </div>
        </div>

        <div className="new-shipment-actions" style={{ gap: '0.75rem' }}>
          <button type="button" className="new-shipment-cancel" onClick={() => navigate('/shipments')}>
            Отмена
          </button>
          <button type="submit" className="new-shipment-submit" disabled={status.loading || isDisabled}>
            {status.loading ? 'Сохранение...' : 'Сохранить изменения'}
          </button>
        </div>

        {status.error && <div className="new-shipment-message error">{status.error}</div>}
        {status.success && <div className="new-shipment-message success">{status.success}</div>}
      </form>
    </div>
  );
};

export default EditShipment;
