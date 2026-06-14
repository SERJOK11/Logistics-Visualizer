import React, { useState, useEffect, useCallback } from 'react';
import { shipmentsAPI } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { formatDateOnly } from '../../utils/dateFormatter';
import './DriverBoard.css';

const STATUS_LABELS = {
  pending: 'Запланирован',
  published: 'В пуле',
  assigned: 'Назначен',
  in_transit: 'В пути',
  delivered: 'Доставлен',
  cancelled: 'Отменён'
};

const STATUS_COLORS = {
  pending: '#f39c12',
  published: '#8b5cf6',
  assigned: '#3498db',
  in_transit: '#2980b9',
  delivered: '#27ae60',
  cancelled: '#e74c3c'
};

// ─── Pool Card ────────────────────────────────────────────────────────────────

const PoolCard = ({ shipment, myRequestIds, onRequest }) => {
  const [loading, setLoading] = useState(false);
  const already = myRequestIds.includes(shipment.id);

  const handleRequest = async () => {
    setLoading(true);
    await onRequest(shipment.id);
    setLoading(false);
  };

  return (
    <div className="driver-card driver-card--pool">
      <div className="driver-card-header">
        <div className="driver-card-route">
          <span className="driver-route-from">{shipment.route?.from || '—'}</span>
          <span className="driver-route-arrow">→</span>
          <span className="driver-route-to">{shipment.route?.to || '—'}</span>
        </div>
        <span className="driver-card-price">
          {shipment.price != null ? `${shipment.price.toLocaleString('ru-RU')} ₽` : 'Цена не указана'}
        </span>
      </div>

      <div className="driver-card-body">
        {shipment.cargoType && (
          <div className="driver-card-row">
            <span className="driver-info-label">Груз</span>
            <span className="driver-info-value">{shipment.cargoType}</span>
          </div>
        )}
        {shipment.client && (
          <div className="driver-card-row">
            <span className="driver-info-label">Клиент</span>
            <span className="driver-info-value">{shipment.client}</span>
          </div>
        )}
        <div className="driver-card-row">
          <span className="driver-info-label">Дата</span>
          <span className="driver-info-value">{formatDateOnly(shipment.startDate)}</span>
        </div>
        {shipment.estimatedDurationHours && (
          <div className="driver-card-row">
            <span className="driver-info-label">Плановое время</span>
            <span className="driver-info-value">{shipment.estimatedDurationHours} ч</span>
          </div>
        )}
        {shipment.route?.distance && (
          <div className="driver-card-row">
            <span className="driver-info-label">Расстояние</span>
            <span className="driver-info-value">{shipment.route.distance} км</span>
          </div>
        )}
      </div>

      <div className="driver-card-actions">
        {already ? (
          <span className="driver-request-sent">Запрос отправлен</span>
        ) : (
          <button
            className="driver-action-btn driver-action-btn--request"
            onClick={handleRequest}
            disabled={loading}
          >
            {loading ? '...' : 'Запросить заказ'}
          </button>
        )}
      </div>
    </div>
  );
};

// ─── My Trip Card ─────────────────────────────────────────────────────────────

const MyTripCard = ({ shipment, onStatusChange, onCancelRequest }) => {
  const [updating, setUpdating] = useState(false);
  const [showCancelForm, setShowCancelForm] = useState(false);
  const [cancelComment, setCancelComment] = useState('');
  const [cancelLoading, setCancelLoading] = useState(false);

  const handleStatus = async (newStatus) => {
    setUpdating(true);
    await onStatusChange(shipment.id, newStatus);
    setUpdating(false);
  };

  const handleCancelRequest = async () => {
    if (!cancelComment.trim()) return;
    setCancelLoading(true);
    const ok = await onCancelRequest(shipment.id, cancelComment.trim());
    setCancelLoading(false);
    if (ok) {
      setShowCancelForm(false);
      setCancelComment('');
    }
  };

  return (
    <div className={`driver-card driver-card--${shipment.status}`}>
      <div className="driver-card-header">
        <div className="driver-card-route">
          <span className="driver-route-from">{shipment.route?.from || '—'}</span>
          <span className="driver-route-arrow">→</span>
          <span className="driver-route-to">{shipment.route?.to || '—'}</span>
        </div>
        <span
          className="driver-card-status"
          style={{ backgroundColor: STATUS_COLORS[shipment.status] || '#999' }}
        >
          {STATUS_LABELS[shipment.status] || shipment.status}
        </span>
      </div>

      <div className="driver-card-body">
        {shipment.cargoType && (
          <div className="driver-card-row">
            <span className="driver-info-label">Груз</span>
            <span className="driver-info-value">{shipment.cargoType}</span>
          </div>
        )}
        {shipment.client && (
          <div className="driver-card-row">
            <span className="driver-info-label">Клиент</span>
            <span className="driver-info-value">{shipment.client}</span>
          </div>
        )}
        <div className="driver-card-row">
          <span className="driver-info-label">Дата</span>
          <span className="driver-info-value">{formatDateOnly(shipment.startDate)}</span>
        </div>
        {shipment.price != null && (
          <div className="driver-card-row">
            <span className="driver-info-label">Цена</span>
            <span className="driver-info-value">{shipment.price.toLocaleString('ru-RU')} ₽</span>
          </div>
        )}
        {shipment.route?.distance && (
          <div className="driver-card-row">
            <span className="driver-info-label">Расстояние</span>
            <span className="driver-info-value">{shipment.route.distance} км</span>
          </div>
        )}
      </div>

      <div className="driver-card-actions">
        {shipment.status === 'assigned' && (
          <button
            className="driver-action-btn driver-action-btn--in_transit"
            onClick={() => handleStatus('in_transit')}
            disabled={updating}
          >
            {updating ? '...' : 'Взять в работу'}
          </button>
        )}
        {shipment.status === 'in_transit' && (
          <button
            className="driver-action-btn driver-action-btn--delivered"
            onClick={() => handleStatus('delivered')}
            disabled={updating}
          >
            {updating ? '...' : 'Отметить доставленным'}
          </button>
        )}

        {['assigned', 'in_transit'].includes(shipment.status) && (
          <button
            className="driver-action-btn driver-action-btn--cancel-request"
            onClick={() => setShowCancelForm(v => !v)}
            disabled={updating}
          >
            Запросить отмену
          </button>
        )}
      </div>

      {showCancelForm && (
        <div className="driver-cancel-form">
          <textarea
            className="driver-cancel-textarea"
            placeholder="Укажите причину отмены..."
            value={cancelComment}
            onChange={e => setCancelComment(e.target.value)}
            rows={3}
          />
          <div className="driver-cancel-actions">
            <button
              className="driver-action-btn driver-action-btn--cancel-request"
              onClick={handleCancelRequest}
              disabled={cancelLoading || !cancelComment.trim()}
            >
              {cancelLoading ? '...' : 'Отправить запрос'}
            </button>
            <button
              className="driver-action-btn driver-action-btn--ghost"
              onClick={() => { setShowCancelForm(false); setCancelComment(''); }}
            >
              Отмена
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Main Board ───────────────────────────────────────────────────────────────

const DriverBoard = () => {
  const { user } = useAuth();
  const [tab, setTab] = useState('pool');
  const [pool, setPool] = useState([]);
  const [myShipments, setMyShipments] = useState([]);
  const [myRequestShipmentIds, setMyRequestShipmentIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('active');
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const isProfileApproved = user?.profileStatus === 'approved';

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [poolRes, myRes, takeReqRes] = await Promise.all([
        shipmentsAPI.getAvailable(),
        shipmentsAPI.getAll({ limit: 200 }),
        isProfileApproved ? shipmentsAPI.getMyTakeRequests() : Promise.resolve({ data: [] })
      ]);

      setPool(poolRes.data || []);
      setMyShipments((myRes.data?.shipments || []).filter(
        s => ['assigned', 'in_transit', 'delivered', 'cancelled'].includes(s.status)
      ));

      const sentIds = (takeReqRes.data || [])
        .filter(r => r.status === 'pending')
        .map(r => r.shipment_id || r.shipmentId);
      setMyRequestShipmentIds(sentIds);
    } catch (err) {
      setError('Не удалось загрузить данные');
    } finally {
      setLoading(false);
    }
  }, [isProfileApproved]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleRequest = async (shipmentId) => {
    try {
      await shipmentsAPI.submitTakeRequest(shipmentId);
      showToast('Запрос отправлен экспедитору');
      setMyRequestShipmentIds(prev => [...prev, shipmentId]);
    } catch (err) {
      showToast(err.response?.data?.error || 'Не удалось отправить запрос', 'error');
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      const res = await shipmentsAPI.updateStatus(id, newStatus);
      setMyShipments(prev => prev.map(s => s.id === id ? res.data : s));
      showToast('Статус обновлён');
    } catch (err) {
      showToast(err.response?.data?.error || 'Не удалось обновить статус', 'error');
    }
  };

  const handleCancelRequest = async (shipmentId, comment) => {
    try {
      await shipmentsAPI.submitCancellationRequest(shipmentId, comment);
      showToast('Запрос на отмену отправлен экспедитору');
      return true;
    } catch (err) {
      showToast(err.response?.data?.error || 'Не удалось отправить запрос', 'error');
      return false;
    }
  };

  const filteredMyShipments = myShipments.filter(s => {
    if (statusFilter === 'active') return ['assigned', 'in_transit'].includes(s.status);
    if (statusFilter === 'done') return ['delivered', 'cancelled'].includes(s.status);
    return true;
  });

  return (
    <div className="driver-board">
      {toast && (
        <div className={`driver-toast driver-toast--${toast.type}`}>{toast.msg}</div>
      )}

      <div className="driver-board-header">
        <div>
          <h1 className="driver-board-title">Кабинет водителя</h1>
          {user?.fullName && <p className="driver-board-subtitle">{user.fullName}</p>}
        </div>
        <button className="driver-refresh-btn" onClick={loadData}>Обновить</button>
      </div>

      {/* Profile status banner */}
      {!isProfileApproved && (
        <div className={`driver-profile-banner driver-profile-banner--${user?.profileStatus}`}>
          {user?.profileStatus === 'pending_review' && (
            <>Ваш профиль ожидает проверки экспедитором. Запросы на заказы временно недоступны.</>
          )}
          {user?.profileStatus === 'rejected' && (
            <>Ваш профиль отклонён.{user?.profileRejectionReason
              ? ` Причина: ${user.profileRejectionReason}`
              : ''} Обратитесь к экспедитору.</>
          )}
        </div>
      )}

      {/* Tabs */}
      <div className="driver-tabs">
        <button
          className={`driver-tab ${tab === 'pool' ? 'active' : ''}`}
          onClick={() => setTab('pool')}
        >
          Доступные заказы
          {pool.length > 0 && <span className="driver-tab-badge">{pool.length}</span>}
        </button>
        <button
          className={`driver-tab ${tab === 'mytrips' ? 'active' : ''}`}
          onClick={() => setTab('mytrips')}
        >
          Мои рейсы
          {myShipments.filter(s => ['assigned', 'in_transit'].includes(s.status)).length > 0 && (
            <span className="driver-tab-badge">
              {myShipments.filter(s => ['assigned', 'in_transit'].includes(s.status)).length}
            </span>
          )}
        </button>
      </div>

      {loading && <div className="driver-board-loading">Загрузка...</div>}
      {error && <div className="driver-board-error">Ошибка: {error}</div>}

      {!loading && !error && tab === 'pool' && (
        <>
          {!isProfileApproved ? (
            <div className="driver-board-empty">
              Запросы на заказы доступны после проверки профиля экспедитором.
            </div>
          ) : pool.length === 0 ? (
            <div className="driver-board-empty">Нет доступных заказов в пуле.</div>
          ) : (
            <div className="driver-cards-grid">
              {pool.map(s => (
                <PoolCard
                  key={s.id}
                  shipment={s}
                  myRequestIds={myRequestShipmentIds}
                  onRequest={handleRequest}
                />
              ))}
            </div>
          )}
        </>
      )}

      {!loading && !error && tab === 'mytrips' && (
        <>
          <div className="driver-board-filters">
            <div className="driver-filter-group">
              <label htmlFor="statusFilterSelect">Показать</label>
              <select
                id="statusFilterSelect"
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
              >
                <option value="active">Активные</option>
                <option value="done">Завершённые</option>
                <option value="all">Все</option>
              </select>
            </div>
          </div>

          {filteredMyShipments.length === 0 ? (
            <div className="driver-board-empty">Нет заказов в данной категории.</div>
          ) : (
            <div className="driver-cards-grid">
              {filteredMyShipments.map(s => (
                <MyTripCard
                  key={s.id}
                  shipment={s}
                  onStatusChange={handleStatusChange}
                  onCancelRequest={handleCancelRequest}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default DriverBoard;
