import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout/Layout';
import Login from './components/Auth/Login';
import Register from './components/Auth/Register';
import Dashboard from './components/Dashboard/Dashboard';
import ShipmentList from './components/Shipments/ShipmentList';
import NewShipment from './components/Shipments/NewShipment';
import EditShipment from './components/Shipments/EditShipment';
import RouteMap from './components/Map/RouteMap';
import DriverBoard from './components/Driver/DriverBoard';
import ModerationPanel from './components/Moderation/ModerationPanel';

/** Редирект на /login если не авторизован */
const PrivateRoute = ({ children }) => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

/** Только для экспедиторов; водителя перенаправляет на /driver */
const ExpeditorRoute = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.role === 'driver') return <Navigate to="/driver" replace />;
  return children;
};

/** Только для водителей; экспедитора перенаправляет на /dashboard */
const DriverRoute = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.role !== 'driver') return <Navigate to="/dashboard" replace />;
  return children;
};

/** Умный редирект с "/" в зависимости от роли */
const RootRedirect = () => {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={user?.role === 'driver' ? '/driver' : '/dashboard'} replace />;
};

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Экспедитор */}
      <Route path="/dashboard" element={
        <ExpeditorRoute><Layout><Dashboard /></Layout></ExpeditorRoute>
      } />
      <Route path="/shipments" element={
        <ExpeditorRoute><Layout><ShipmentList /></Layout></ExpeditorRoute>
      } />
      <Route path="/new-shipment" element={
        <ExpeditorRoute><Layout><NewShipment /></Layout></ExpeditorRoute>
      } />
      <Route path="/shipments/:id/edit" element={
        <ExpeditorRoute><Layout><EditShipment /></Layout></ExpeditorRoute>
      } />

      {/* Модерация (только экспедитор) */}
      <Route path="/moderation" element={
        <ExpeditorRoute><Layout><ModerationPanel /></Layout></ExpeditorRoute>
      } />

      {/* Общее */}
      <Route path="/route-map" element={
        <PrivateRoute><Layout><RouteMap /></Layout></PrivateRoute>
      } />

      {/* Водитель */}
      <Route path="/driver" element={
        <DriverRoute><Layout><DriverBoard /></Layout></DriverRoute>
      } />

      <Route path="/" element={<RootRedirect />} />
      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </Router>
  );
}

export default App;
