import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import './Auth.css';

const ROLES = [
  { value: 'expeditor', label: 'Экспедитор', desc: 'Управление заказами и маршрутами' },
  { value: 'driver', label: 'Водитель', desc: 'Выполнение доставок' }
];

const Register = () => {
  const navigate = useNavigate();
  const { register, isAuthenticated, error: authError } = useAuth();

  const [role, setRole] = useState('expeditor');
  const [form, setForm] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    fullName: '',
    phone: '',
    organization: '',
    inn: '',
    driverLicenseNumber: '',
    driverLicenseExpiry: '',
    vehicleBrand: '',
    vehicleModel: '',
    vehiclePlate: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated) navigate('/dashboard');
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (authError) setError(authError);
  }, [authError]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password !== form.confirmPassword) {
      setError('Пароли не совпадают');
      return;
    }
    if (form.password.length < 6) {
      setError('Пароль должен быть не менее 6 символов');
      return;
    }

    setLoading(true);
    const payload = {
      email: form.email,
      password: form.password,
      role,
      fullName: form.fullName,
      phone: form.phone,
      organization: form.organization || undefined,
      inn: form.inn || undefined,
      driverLicenseNumber: form.driverLicenseNumber || undefined,
      driverLicenseExpiry: form.driverLicenseExpiry || undefined,
      vehicleBrand: form.vehicleBrand || undefined,
      vehicleModel: form.vehicleModel || undefined,
      vehiclePlate: form.vehiclePlate || undefined
    };

    const result = await register(payload);
    setLoading(false);

    if (result.success) {
      navigate(result.role === 'driver' ? '/driver' : '/dashboard');
    } else {
      setError(result.error || 'Ошибка регистрации');
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-box auth-box--wide">
        <h2 className="auth-title">Регистрация</h2>
        {error && <div className="auth-error">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          {/* Role selection */}
          <div className="auth-field">
            <label>Роль</label>
            <div className="auth-role-group">
              {ROLES.map(({ value, label, desc }) => (
                <label
                  key={value}
                  className={`auth-role-option ${role === value ? 'selected' : ''}`}
                >
                  <input
                    type="radio" name="role" value={value}
                    checked={role === value}
                    onChange={() => setRole(value)}
                    disabled={loading}
                  />
                  <span className="auth-role-icon">{value === 'driver' ? '🚚' : '📋'}</span>
                  <span className="auth-role-text">
                    <strong>{label}</strong>
                    <small>{desc}</small>
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="auth-section-title">Учётные данные</div>

          <div className="auth-grid">
            <div className="auth-field">
              <label htmlFor="email">Email *</label>
              <input type="email" id="email" name="email"
                value={form.email} onChange={handleChange}
                required disabled={loading} placeholder="mail@example.com" />
            </div>

            <div className="auth-field">
              <label htmlFor="fullName">ФИО *</label>
              <input type="text" id="fullName" name="fullName"
                value={form.fullName} onChange={handleChange}
                required disabled={loading} placeholder="Фамилия Имя Отчество" />
            </div>

            <div className="auth-field">
              <label htmlFor="phone">Телефон *</label>
              <input type="tel" id="phone" name="phone"
                value={form.phone} onChange={handleChange}
                required disabled={loading} placeholder="+7 (900) 000-00-00" />
            </div>

            <div className="auth-field">
              <label htmlFor="organization">
                {role === 'expeditor' ? 'Организация *' : 'Организация (если есть)'}
              </label>
              <input type="text" id="organization" name="organization"
                value={form.organization} onChange={handleChange}
                required={role === 'expeditor'} disabled={loading}
                placeholder="ООО «Название»" />
            </div>

            {role === 'expeditor' && (
              <div className="auth-field">
                <label htmlFor="inn">ИНН</label>
                <input type="text" id="inn" name="inn"
                  value={form.inn} onChange={handleChange}
                  disabled={loading} placeholder="10 или 12 цифр" />
              </div>
            )}

            <div className="auth-field">
              <label htmlFor="password">Пароль *</label>
              <input type="password" id="password" name="password"
                value={form.password} onChange={handleChange}
                required disabled={loading} minLength={6} />
            </div>

            <div className="auth-field">
              <label htmlFor="confirmPassword">Подтвердите пароль *</label>
              <input type="password" id="confirmPassword" name="confirmPassword"
                value={form.confirmPassword} onChange={handleChange}
                required disabled={loading} minLength={6} />
            </div>
          </div>

          {role === 'driver' && (
            <>
              <div className="auth-section-title">Данные водителя</div>
              <div className="auth-grid">
                <div className="auth-field">
                  <label htmlFor="driverLicenseNumber">Номер ВУ *</label>
                  <input type="text" id="driverLicenseNumber" name="driverLicenseNumber"
                    value={form.driverLicenseNumber} onChange={handleChange}
                    required disabled={loading} placeholder="78 АА 000000" />
                </div>

                <div className="auth-field">
                  <label htmlFor="driverLicenseExpiry">Срок действия ВУ</label>
                  <input type="date" id="driverLicenseExpiry" name="driverLicenseExpiry"
                    value={form.driverLicenseExpiry} onChange={handleChange}
                    disabled={loading} />
                </div>

                <div className="auth-field">
                  <label htmlFor="vehicleBrand">Марка ТС *</label>
                  <input type="text" id="vehicleBrand" name="vehicleBrand"
                    value={form.vehicleBrand} onChange={handleChange}
                    required disabled={loading} placeholder="Газель, КамАЗ..." />
                </div>

                <div className="auth-field">
                  <label htmlFor="vehicleModel">Модель ТС</label>
                  <input type="text" id="vehicleModel" name="vehicleModel"
                    value={form.vehicleModel} onChange={handleChange}
                    disabled={loading} placeholder="Next, 65115..." />
                </div>

                <div className="auth-field">
                  <label htmlFor="vehiclePlate">Госномер ТС *</label>
                  <input type="text" id="vehiclePlate" name="vehiclePlate"
                    value={form.vehiclePlate} onChange={handleChange}
                    required disabled={loading} placeholder="А001ВС78" />
                </div>

                <div className="auth-field">
                  <label htmlFor="inn">ИНН / ОГРНИП</label>
                  <input type="text" id="inn" name="inn"
                    value={form.inn} onChange={handleChange}
                    disabled={loading} placeholder="12 цифр (ИП)" />
                </div>
              </div>

              <div className="auth-info-box">
                После регистрации ваш профиль будет проверен экспедитором.
                До подтверждения запросы на заказы недоступны.
              </div>
            </>
          )}

          <button type="submit" className="auth-button" disabled={loading}>
            {loading ? 'Регистрация...' : 'Зарегистрироваться'}
          </button>
        </form>

        <p className="auth-link">
          Уже есть аккаунт? <Link to="/login">Войти</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
