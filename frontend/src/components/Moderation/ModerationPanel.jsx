import React, { useState, useEffect, useCallback } from 'react';
import { moderationAPI, cancellationsAPI } from '../../services/api';
import './ModerationPanel.css';

const PROFILE_STATUS_LABELS = {
  pending_review: 'Ожидает проверки',
  approved: 'Подтверждён',
  rejected: 'Отклонён'
};

const PROFILE_STATUS_COLORS = {
  pending_review: '#f59e0b',
  approved: '#22c55e',
  rejected: '#ef4444'
};

// ─── Driver Card ──────────────────────────────────────────────────────────────

const DriverCard = ({ driver, onApprove, onReject }) => {
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleApprove = async () => {
    setLoading(true);
    await onApprove(driver.id);
    setLoading(false);
  };

  const handleReject = async () => {
    setLoading(true);
    await onReject(driver.id, rejectReason.trim());
    setLoading(false);
    setShowRejectForm(false);
    setRejectReason('');
  };

  return (
    <div className={`mod-driver-card mod-driver-card--${driver.profileStatus}`}>
      <div className="mod-driver-header">
        <div>
          <p className="mod-driver-name">{driver.fullName || driver.email}</p>
          <p className="mod-driver-email">{driver.email}</p>
        </div>
        <span
          className="mod-driver-status"
          style={{ backgroundColor: PROFILE_STATUS_COLORS[driver.profileStatus] || '#9ca3af' }}
        >
          {PROFILE_STATUS_LABELS[driver.profileStatus] || driver.profileStatus}
        </span>
      </div>

      <div className="mod-driver-fields">
        {driver.phone && <div className="mod-field"><span className="mod-label">Телефон:</span> {driver.phone}</div>}
        {driver.driverLicenseNumber && (
          <div className="mod-field">
            <span className="mod-label">Номер ВУ:</span> {driver.driverLicenseNumber}
            {driver.driverLicenseExpiry && ` (до ${new Date(driver.driverLicenseExpiry).toLocaleDateString('ru-RU')})`}
          </div>
        )}
        {(driver.vehicleBrand || driver.vehiclePlate) && (
          <div className="mod-field">
            <span className="mod-label">ТС:</span>{' '}
            {[driver.vehicleBrand, driver.vehicleModel, driver.vehiclePlate].filter(Boolean).join(' ')}
          </div>
        )}
        {driver.inn && <div className="mod-field"><span className="mod-label">ИНН:</span> {driver.inn}</div>}
        {driver.profileRejectionReason && (
          <div className="mod-field mod-field--rejected">
            <span className="mod-label">Причина отказа:</span> {driver.profileRejectionReason}
          </div>
        )}
        <div className="mod-field">
          <span className="mod-label">Зарегистрирован:</span>{' '}
          {new Date(driver.createdAt).toLocaleDateString('ru-RU')}
        </div>
      </div>

      {driver.profileStatus !== 'approved' && (
        <div className="mod-driver-actions">
          <button
            className="mod-btn mod-btn--approve"
            onClick={handleApprove}
            disabled={loading}
          >
            Подтвердить
          </button>
          {!showRejectForm && (
            <button
              className="mod-btn mod-btn--reject"
              onClick={() => setShowRejectForm(true)}
              disabled={loading}
            >
              Отклонить
            </button>
          )}
        </div>
      )}

      {driver.profileStatus === 'approved' && (
        <div className="mod-driver-actions">
          <button
            className="mod-btn mod-btn--reject"
            onClick={() => setShowRejectForm(true)}
            disabled={loading}
          >
            Заблокировать
          </button>
        </div>
      )}

      {showRejectForm && (
        <div className="mod-reject-form">
          <input
            type="text"
            placeholder="Причина (необязательно)"
            value={rejectReason}
            onChange={e => setRejectReason(e.target.value)}
            className="mod-reject-input"
          />
          <div className="mod-reject-actions">
            <button className="mod-btn mod-btn--reject" onClick={handleReject} disabled={loading}>
              {loading ? '...' : 'Подтвердить отклонение'}
            </button>
            <button className="mod-btn mod-btn--ghost" onClick={() => { setShowRejectForm(false); setRejectReason(''); }}>
              Отмена
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Cancellation Request Card ────────────────────────────────────────────────

const CancellationCard = ({ request, onApprove, onReject }) => {
  const [loading, setLoading] = useState(false);

  const handleApprove = async () => {
    setLoading(true);
    await onApprove(request.id);
    setLoading(false);
  };

  const handleReject = async () => {
    setLoading(true);
    await onReject(request.id);
    setLoading(false);
  };

  return (
    <div className="mod-cancel-card">
      <div className="mod-cancel-route">
        <span className="mod-cancel-from">{request.routeFrom || '—'}</span>
        <span className="mod-cancel-arrow">→</span>
        <span className="mod-cancel-to">{request.routeTo || '—'}</span>
      </div>
      <div className="mod-cancel-driver">Водитель: <strong>{request.driverName || '—'}</strong></div>
      <div className="mod-cancel-comment">Причина: {request.comment}</div>
      <div className="mod-cancel-date">
        {new Date(request.createdAt).toLocaleString('ru-RU')}
      </div>
      <div className="mod-cancel-actions">
        <button className="mod-btn mod-btn--approve" onClick={handleApprove} disabled={loading}>
          Одобрить отмену
        </button>
        <button className="mod-btn mod-btn--reject" onClick={handleReject} disabled={loading}>
          Отклонить
        </button>
      </div>
    </div>
  );
};

// ─── Main Panel ───────────────────────────────────────────────────────────────

const ModerationPanel = () => {
  const [tab, setTab] = useState('drivers');
  const [drivers, setDrivers] = useState([]);
  const [cancellations, setCancellations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [driverFilter, setDriverFilter] = useState('pending_review');

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [driversRes, cancelRes] = await Promise.all([
        moderationAPI.getDrivers(),
        cancellationsAPI.getPending()
      ]);
      setDrivers(driversRes.data || []);
      setCancellations(cancelRes.data || []);
    } catch {
      showToast('Не удалось загрузить данные', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  const approveDriver = async (id) => {
    try {
      await moderationAPI.approveDriver(id);
      setDrivers(prev => prev.map(d => d.id === id ? { ...d, profileStatus: 'approved' } : d));
      showToast('Профиль подтверждён');
    } catch (err) {
      showToast(err.response?.data?.error || 'Ошибка', 'error');
    }
  };

  const rejectDriver = async (id, reason) => {
    try {
      await moderationAPI.rejectDriver(id, reason);
      setDrivers(prev => prev.map(d => d.id === id
        ? { ...d, profileStatus: 'rejected', profileRejectionReason: reason }
        : d));
      showToast('Профиль отклонён');
    } catch (err) {
      showToast(err.response?.data?.error || 'Ошибка', 'error');
    }
  };

  const approveCancellation = async (id) => {
    try {
      await cancellationsAPI.approve(id);
      setCancellations(prev => prev.filter(r => r.id !== id));
      showToast('Отмена заказа одобрена');
    } catch (err) {
      showToast(err.response?.data?.error || 'Ошибка', 'error');
    }
  };

  const rejectCancellation = async (id) => {
    try {
      await cancellationsAPI.reject(id);
      setCancellations(prev => prev.filter(r => r.id !== id));
      showToast('Запрос на отмену отклонён');
    } catch (err) {
      showToast(err.response?.data?.error || 'Ошибка', 'error');
    }
  };

  const filteredDrivers = driverFilter === 'all'
    ? drivers
    : drivers.filter(d => d.profileStatus === driverFilter);

  const pendingCount = drivers.filter(d => d.profileStatus === 'pending_review').length;

  return (
    <div className="mod-panel">
      {toast && (
        <div className={`mod-toast mod-toast--${toast.type}`}>{toast.msg}</div>
      )}

      <div className="mod-header">
        <h1 className="mod-title">Модерация</h1>
        <button className="mod-refresh-btn" onClick={loadAll}>Обновить</button>
      </div>

      <div className="mod-tabs">
        <button className={`mod-tab ${tab === 'drivers' ? 'active' : ''}`} onClick={() => setTab('drivers')}>
          Водители
          {pendingCount > 0 && <span className="mod-tab-badge">{pendingCount}</span>}
        </button>
        <button className={`mod-tab ${tab === 'cancellations' ? 'active' : ''}`} onClick={() => setTab('cancellations')}>
          Запросы на отмену
          {cancellations.length > 0 && <span className="mod-tab-badge">{cancellations.length}</span>}
        </button>
      </div>

      {loading && <div className="mod-loading">Загрузка...</div>}

      {!loading && tab === 'drivers' && (
        <>
          <div className="mod-filter-bar">
            {['pending_review', 'approved', 'rejected', 'all'].map(f => (
              <button
                key={f}
                className={`mod-filter-btn ${driverFilter === f ? 'active' : ''}`}
                onClick={() => setDriverFilter(f)}
              >
                {{ pending_review: 'Ожидают', approved: 'Подтверждённые', rejected: 'Отклонённые', all: 'Все' }[f]}
                {f === 'pending_review' && pendingCount > 0 && ` (${pendingCount})`}
              </button>
            ))}
          </div>

          {filteredDrivers.length === 0 ? (
            <div className="mod-empty">Нет водителей в данной категории.</div>
          ) : (
            <div className="mod-drivers-grid">
              {filteredDrivers.map(d => (
                <DriverCard
                  key={d.id}
                  driver={d}
                  onApprove={approveDriver}
                  onReject={rejectDriver}
                />
              ))}
            </div>
          )}
        </>
      )}

      {!loading && tab === 'cancellations' && (
        cancellations.length === 0 ? (
          <div className="mod-empty">Нет новых запросов на отмену.</div>
        ) : (
          <div className="mod-cancellations-list">
            {cancellations.map(r => (
              <CancellationCard
                key={r.id}
                request={r}
                onApprove={approveCancellation}
                onReject={rejectCancellation}
              />
            ))}
          </div>
        )
      )}
    </div>
  );
};

export default ModerationPanel;
