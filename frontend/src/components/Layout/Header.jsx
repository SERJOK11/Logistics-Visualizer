import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import './Header.css';

const Header = ({ onMenuToggle, sidebarOpen }) => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="header">
      <div className="header-content">
        <div className="header-left">
          <button
            className="header-menu-btn"
            onClick={onMenuToggle}
            aria-label={sidebarOpen ? 'Закрыть меню' : 'Открыть меню'}
            aria-expanded={sidebarOpen}
          >
            <span className={`burger-line ${sidebarOpen ? 'open' : ''}`} />
            <span className={`burger-line ${sidebarOpen ? 'open' : ''}`} />
            <span className={`burger-line ${sidebarOpen ? 'open' : ''}`} />
          </button>
          <h1 className="header-title">Logistics Visualizer</h1>
        </div>
        <div className="header-user">
          {user && (
            <>
              <span
                className={`header-role-badge header-role-badge--${user.role || 'expeditor'}`}
              >
                {user.role === 'driver' ? '🚚 Водитель' : '📋 Экспедитор'}
              </span>
              <span className="header-email">{user.email}</span>
              <button className="header-logout-btn" onClick={handleLogout}>
                Выйти
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
