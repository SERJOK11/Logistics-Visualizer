import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { shipmentsAPI } from '../../services/api';
import { formatDateOnly } from '../../utils/dateFormatter';
import './ShipmentCard.css';

const statusLabels = {
  pending: 'Черновик',
  published: 'В пуле',
  assigned: 'Назначен',
  in_transit: 'В пути',
  delivered: 'Доставлен',
  cancelled: 'Отменён'
};

const statusColors = {
  pending: '#f39c12',
  published: '#8b5cf6',
  assigned: '#3498db',
  in_transit: '#2980b9',
  delivered: '#27ae60',
  cancelled: '#e74c3c'
};

const TakeRequestsPanel = ({ shipmentId, onApproved }) => {
  const [requests, setRequests] = useState(null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await shipmentsAPI.getTakeRequests(shipmentId);
      setRequests(res.data);
    } catch {
      setRequests([]);
    } finally {
      setLoading(false);
    }
  };

  const toggle = () => {
    if (!open && requests === null) load();
    setOpen(v => !v);
  };

  const approve = async (requestId) => {
    try {
      await shipmentsAPI.approveTakeRequest(shipmentId, requestId);
      await load();
      onApproved && onApproved();
    } catch (err) {
      alert(err.response?.data?.error || 'Ошибка при одобрении');
    }
  };

  const reject = async (requestId) => {
    try {
      await shipmentsAPI.rejectTakeRequest(shipmentId, requestId);
      await load();
    } catch (err) {
      alert(err.response?.data?.error || 'Ошибка при отклонении');
    }
  };

  const pending = requests?.filter(r => r.status === 'pending') || [];

  return (
    <div className="take-requests-panel">
      <button className="take-requests-toggle" onClick={toggle}>
        Запросы водителей {requests !== null && `(${pending.length})`}
        <span>{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="take-requests-list">
          {loading && <p className="take-requests-msg">Загрузка...</p>}
          {!loading && pending.length === 0 && (
            <p className="take-requests-msg">Нет новых запросов</p>
          )}
          {!loading && pending.map(r => (
            <div key={r.id} className="take-request-item">
              <div className="take-request-driver">
                <span className="take-request-name">{r.driver?.fullName || '—'}</span>
                {r.driver?.phone && (
                  <span className="take-request-phone">{r.driver.phone}</span>
                )}
                {(r.driver?.vehicleBrand || r.driver?.vehiclePlate) && (
                  <span className="take-request-vehicle">
                    {[r.driver.vehicleBrand, r.driver.vehicleModel, r.driver.vehiclePlate]
                      .filter(Boolean).join(' ')}
                  </span>
                )}
              </div>
              <div className="take-request-actions">
                <button className="take-req-btn take-req-btn--approve" onClick={() => approve(r.id)}>
                  Одобрить
                </button>
                <button className="take-req-btn take-req-btn--reject" onClick={() => reject(r.id)}>
                  Отклонить
                </button>
              </div>
            </div>
          ))}
          {!loading && requests?.filter(r => r.status !== 'pending').length > 0 && (
            <details className="take-requests-history">
              <summary className="take-requests-history-toggle">История</summary>
              {requests.filter(r => r.status !== 'pending').map(r => (
                <div key={r.id} className={`take-request-item take-request-item--${r.status}`}>
                  <span>{r.driver?.fullName || '—'}</span>
                  <span className="take-req-status">{r.status === 'approved' ? 'Одобрен' : 'Отклонён'}</span>
                </div>
              ))}
            </details>
          )}
        </div>
      )}
    </div>
  );
};

const ShipmentCard = ({ shipment, onChanged }) => {
  const navigate = useNavigate();
  const [publishing, setPublishing] = useState(false);

  const handlePublish = async () => {
    setPublishing(true);
    try {
      await shipmentsAPI.publish(shipment.id);
      onChanged && onChanged();
    } catch (err) {
      alert(err.response?.data?.error || 'Ошибка при публикации');
    } finally {
      setPublishing(false);
    }
  };

  const handleUnpublish = async () => {
    setPublishing(true);
    try {
      await shipmentsAPI.unpublish(shipment.id);
      onChanged && onChanged();
    } catch (err) {
      alert(err.response?.data?.error || 'Ошибка при снятии с публикации');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="shipment-card">
      <div className="shipment-card-header">
        <div className="shipment-route">
          <span className="route-from">{shipment.route?.from || 'Не указано'}</span>
          <span className="route-arrow">→</span>
          <span className="route-to">{shipment.route?.to || 'Не указано'}</span>
        </div>
        <div className="shipment-card-badges">
          <span
            className="shipment-status"
            style={{ backgroundColor: statusColors[shipment.status] || '#999' }}
          >
            {statusLabels[shipment.status] || shipment.status}
          </span>
          <button
            className="shipment-edit-btn"
            onClick={() => navigate(`/shipments/${shipment.id}/edit`)}
            title="Редактировать"
            aria-label="Редактировать заказ"
          >
            ✏️
          </button>
        </div>
      </div>

      <div className="shipment-card-body">
        <div className="shipment-info-row">
          <div className="info-item">
            <span className="info-label">Тип груза:</span>
            <span className="info-value">{shipment.cargoType || 'Не указан'}</span>
          </div>
          <div className="info-item">
            <span className="info-label">Клиент:</span>
            <span className="info-value">{shipment.client || 'Не указан'}</span>
          </div>
        </div>

        <div className="shipment-info-row">
          <div className="info-item">
            <span className="info-label">Водитель:</span>
            <span className="info-value">
              {shipment.driver || (shipment.assignedDriverId ? 'Назначен' : 'Не назначен')}
            </span>
          </div>
          <div className="info-item">
            <span className="info-label">Транспорт:</span>
            <span className="info-value">{shipment.vehicle || 'Не указан'}</span>
          </div>
        </div>

        <div className="shipment-info-row">
          {shipment.route?.distance && (
            <div className="info-item">
              <span className="info-label">Расстояние:</span>
              <span className="info-value">{shipment.route.distance} км</span>
            </div>
          )}
          {shipment.estimatedDurationHours && (
            <div className="info-item">
              <span className="info-label">Время:</span>
              <span className="info-value">{shipment.estimatedDurationHours} ч</span>
            </div>
          )}
        </div>

        {shipment.price != null && (
          <div className="shipment-info-row">
            <div className="info-item">
              <span className="info-label">Цена:</span>
              <span className="info-value">{shipment.price.toLocaleString('ru-RU')} ₽</span>
            </div>
          </div>
        )}

        <div className="shipment-info-row">
          <div className="info-item">
            <span className="info-label">Дата начала:</span>
            <span className="info-value">{formatDateOnly(shipment.startDate)}</span>
          </div>
          {shipment.endDate && (
            <div className="info-item">
              <span className="info-label">Дата окончания:</span>
              <span className="info-value">{formatDateOnly(shipment.endDate)}</span>
            </div>
          )}
        </div>
      </div>

      {/* Publish controls */}
      {shipment.status === 'pending' && (
        <div className="shipment-pool-actions">
          <button
            className="shipment-publish-btn"
            onClick={handlePublish}
            disabled={publishing}
          >
            {publishing ? '...' : 'Опубликовать в пул'}
          </button>
        </div>
      )}

      {shipment.status === 'published' && (
        <div className="shipment-pool-actions">
          <span className="shipment-in-pool-badge">В пуле</span>
          <button
            className="shipment-unpublish-btn"
            onClick={handleUnpublish}
            disabled={publishing}
          >
            {publishing ? '...' : 'Снять с публикации'}
          </button>
        </div>
      )}

      {/* Take requests (for published / assigned shipments) */}
      {['published', 'assigned'].includes(shipment.status) && (
        <TakeRequestsPanel
          shipmentId={shipment.id}
          onApproved={onChanged}
        />
      )}
    </div>
  );
};

export default ShipmentCard;
