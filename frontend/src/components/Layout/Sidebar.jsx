import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import './Sidebar.css';

const EXPEDITOR_MENU = [
  { path: '/dashboard',    label: 'Панель управления', icon: '📊' },
  { path: '/shipments',    label: 'Заказы',             icon: '📦' },
  { path: '/new-shipment', label: 'Новый заказ',        icon: '➕' },
  { path: '/moderation',   label: 'Модерация',          icon: '🛡️' },
  { path: '/route-map',    label: 'Карта маршрута',     icon: '🗺️' }
];

const DRIVER_MENU = [
  { path: '/driver',    label: 'Кабинет водителя', icon: '🚚' },
  { path: '/route-map', label: 'Карта маршрута',   icon: '🗺️' }
];

const Sidebar = ({ isOpen, onClose }) => {
  const location = useLocation();
  const { user } = useAuth();

  const menuItems = user?.role === 'driver' ? DRIVER_MENU : EXPEDITOR_MENU;
  const isActive = (itemPath) => {
    if (itemPath === '/shipments') {
      return location.pathname === '/shipments' || location.pathname.startsWith('/shipments/');
    }
    return location.pathname === itemPath;
  };

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      <nav className="sidebar-nav" aria-label="Главное меню">
        {menuItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`sidebar-item ${isActive(item.path) ? 'active' : ''}`}
            onClick={onClose}
            aria-current={isActive(item.path) ? 'page' : undefined}
          >
            <span className="sidebar-icon">{item.icon}</span>
            <span className="sidebar-label">{item.label}</span>
          </Link>
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;
