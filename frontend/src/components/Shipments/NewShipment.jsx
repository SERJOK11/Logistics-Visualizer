import React, { useState } from 'react';
import { shipmentsAPI } from '../../services/api';
import './NewShipment.css';

const NewShipment = () => {
  const [form, setForm] = useState({
    from: '',
    to: '',
    distance: '',
    price: '',
    client: '',
    vehicle: '',
    cargoType: '',
    startDate: '',
    estimatedDurationHours: '1'
  });

  const [status, setStatus] = useState({ loading: false, error: null, success: null });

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
          ...(form.distance ? { distance: Number(form.distance) } : {})
        },
        price: form.price ? Number(form.price) : undefined,
        client: form.client.trim() || undefined,
        vehicle: form.vehicle.trim() || undefined,
        cargoType: form.cargoType.trim() || undefined,
        status: 'pending',
        startDate: form.startDate ? new Date(form.startDate).toISOString() : new Date().toISOString(),
        estimatedDurationHours: form.estimatedDurationHours ? Number(form.estimatedDurationHours) : 1
      };

      await shipmentsAPI.create(payload);

      setStatus({ loading: false, error: null, success: 'Заказ сохранён. После проверки его можно опубликовать в пул.' });
      setForm({ from: '', to: '', distance: '', price: '', client: '', vehicle: '', cargoType: '', startDate: '', estimatedDurationHours: '1' });
    } catch (err) {
      const errData = err.response?.data;
      const errorMessage =
        errData?.error ||
        (Array.isArray(errData?.errors) ? errData.errors.map(e => e.msg).join(' ') : null) ||
        'Не удалось сохранить заказ';
      setStatus({ loading: false, success: null, error: errorMessage });
    }
  };

  const isSubmitDisabled = !form.from.trim() || !form.to.trim();

  return (
    <div className="new-shipment">
      <h1 className="new-shipment-title">Новый заказ</h1>
      <p className="new-shipment-subtitle">
        После сохранения заказ будет в статусе «Черновик». Опубликуйте его в пул, чтобы водители могли подать запрос.
      </p>

      <form className="new-shipment-form" onSubmit={handleSubmit}>
        <div className="new-shipment-grid">
          <div className="form-group full-width">
            <label htmlFor="from">Откуда (адрес отправления) *</label>
            <input id="from" name="from" type="text" value={form.from} onChange={handleChange}
              placeholder="Санкт-Петербург, Невский пр., 1" required />
          </div>

          <div className="form-group full-width">
            <label htmlFor="to">Куда (адрес доставки) *</label>
            <input id="to" name="to" type="text" value={form.to} onChange={handleChange}
              placeholder="Санкт-Петербург, Московский пр., 190" required />
          </div>

          <div className="form-group">
            <label htmlFor="startDate">Дата и время доставки</label>
            <input id="startDate" name="startDate" type="datetime-local"
              value={form.startDate} onChange={handleChange} />
          </div>

          <div className="form-group">
            <label htmlFor="estimatedDurationHours">Плановое время, ч</label>
            <input id="estimatedDurationHours" name="estimatedDurationHours" type="number"
              min="0.1" step="0.5" value={form.estimatedDurationHours} onChange={handleChange}
              placeholder="1" />
          </div>

          <div className="form-group">
            <label htmlFor="price">Цена доставки, ₽</label>
            <input id="price" name="price" type="number" min="0" step="0.01"
              value={form.price} onChange={handleChange} placeholder="5000" />
          </div>

          <div className="form-group">
            <label htmlFor="distance">Расстояние, км</label>
            <input id="distance" name="distance" type="number" min="0" step="0.1"
              value={form.distance} onChange={handleChange} placeholder="25" />
          </div>

          <div className="form-group">
            <label htmlFor="client">Клиент</label>
            <input id="client" name="client" type="text" value={form.client}
              onChange={handleChange} placeholder="Имя или название компании" />
          </div>

          <div className="form-group">
            <label htmlFor="cargoType">Тип груза</label>
            <input id="cargoType" name="cargoType" type="text" value={form.cargoType}
              onChange={handleChange} placeholder="Продукты, стройматериалы..." />
          </div>

          <div className="form-group full-width">
            <label htmlFor="vehicle">Транспортное средство</label>
            <input id="vehicle" name="vehicle" type="text" value={form.vehicle}
              onChange={handleChange} placeholder="Газель А123ВС78 (заполняется автоматически при назначении водителя)" />
          </div>
        </div>

        <div className="new-shipment-actions">
          <button type="submit" className="new-shipment-submit" disabled={status.loading || isSubmitDisabled}>
            {status.loading ? 'Сохранение...' : 'Сохранить заказ'}
          </button>
        </div>

        {status.error && <div className="new-shipment-message error">{status.error}</div>}
        {status.success && <div className="new-shipment-message success">{status.success}</div>}
      </form>
    </div>
  );
};

export default NewShipment;
