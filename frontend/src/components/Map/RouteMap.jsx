import React, { useState, useEffect, useRef, useCallback } from 'react';
import { shipmentsAPI } from '../../services/api';
import './RouteMap.css';

const buildYandexMapsUrl = (from, to) => {
  const rtext = `${encodeURIComponent(from)}~${encodeURIComponent(to)}`;
  return `https://yandex.ru/maps/?rtext=${rtext}&rtt=auto`;
};

const normalizeAddress = (value) => value.trim().replace(/\s+/g, ' ');

const withCountryFallback = (value) =>
  /россия/i.test(value) ? [value] : [value, `${value}, Россия`];

const haversineDistanceKm = (fromCoords, toCoords) => {
  const [lon1, lat1] = fromCoords;
  const [lon2, lat2] = toCoords;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const lat1Rad = toRad(lat1);
  const lat2Rad = toRad(lat2);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1Rad) * Math.cos(lat2Rad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
};

const RouteMap = () => {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [selectedShipmentId, setSelectedShipmentId] = useState('');
  const [shipments, setShipments] = useState([]);
  const [loadingShipments, setLoadingShipments] = useState(false);
  const [routeInfo, setRouteInfo] = useState(null);
  const [routeError, setRouteError] = useState('');
  const [routeLoading, setRouteLoading] = useState(false);
  const [mapsReady, setMapsReady] = useState(false);

  const mapRef = useRef(null);
  const ymapInstanceRef = useRef(null);
  const multiRouteRef = useRef(null);
  const fallbackObjectsRef = useRef([]);

  useEffect(() => {
    loadShipments();
  }, []);

  // Initialise Yandex Map instance once
  useEffect(() => {
    const ymaps = window.ymaps;
    if (!ymaps) {
      setRouteError(
        'Яндекс.Карты не загружены. Убедитесь, что REACT_APP_YANDEX_MAPS_KEY указан в frontend/.env и dev-сервер перезапущен.'
      );
      return;
    }
    ymaps.ready(() => {
      if (!mapRef.current || ymapInstanceRef.current) return;
      ymapInstanceRef.current = new ymaps.Map(mapRef.current, {
        center: [59.9343, 30.3351],
        zoom: 11,
        controls: ['zoomControl', 'fullscreenControl']
      });
      setMapsReady(true);
    });
    return () => {
      if (ymapInstanceRef.current) {
        ymapInstanceRef.current.destroy();
        ymapInstanceRef.current = null;
      }
    };
  }, []);

  const loadShipments = async () => {
    try {
      setLoadingShipments(true);
      const response = await shipmentsAPI.getAll({ limit: 100 });
      setShipments(response.data.shipments || []);
    } catch (err) {
      console.error('Failed to load shipments:', err);
    } finally {
      setLoadingShipments(false);
    }
  };

  const buildRoute = useCallback((fromAddr, toAddr) => {
    const ymaps = window.ymaps;
    if (!fromAddr.trim() || !toAddr.trim() || !mapsReady || !ymaps) return;
    const map = ymapInstanceRef.current;
    if (!map) return;

    const clearFallbackObjects = () => {
      if (!fallbackObjectsRef.current.length) return;
      fallbackObjectsRef.current.forEach((obj) => map.geoObjects.remove(obj));
      fallbackObjectsRef.current = [];
    };

    const clearAllRouteObjects = () => {
      clearFallbackObjects();
      if (multiRouteRef.current) {
        map.geoObjects.remove(multiRouteRef.current);
        multiRouteRef.current = null;
      }
    };

    const geocodeAddress = async (address) => {
      const attempts = withCountryFallback(address);
      for (const candidate of attempts) {
        const geoResult = await ymaps.geocode(candidate, { results: 1 });
        const first = geoResult.geoObjects.get(0);
        if (first) return first;
      }
      return null;
    };

    const buildFallbackLineRoute = async () => {
      try {
        const [fromGeo, toGeo] = await Promise.all([
          geocodeAddress(normalizeAddress(fromAddr)),
          geocodeAddress(normalizeAddress(toAddr))
        ]);

        if (!fromGeo || !toGeo) return false;

        const fromCoords = fromGeo.geometry.getCoordinates();
        const toCoords = toGeo.geometry.getCoordinates();

        const fromPlacemark = new ymaps.Placemark(
          fromCoords,
          {
            balloonContent: `Откуда: ${fromGeo.getAddressLine() || normalizeAddress(fromAddr)}`
          },
          { preset: 'islands#blueCircleDotIcon' }
        );

        const toPlacemark = new ymaps.Placemark(
          toCoords,
          {
            balloonContent: `Куда: ${toGeo.getAddressLine() || normalizeAddress(toAddr)}`
          },
          { preset: 'islands#greenCircleDotIcon' }
        );

        const straightLine = new ymaps.Polyline(
          [fromCoords, toCoords],
          {},
          {
            strokeColor: '#2563eb',
            strokeWidth: 4,
            strokeOpacity: 0.75
          }
        );

        map.geoObjects.add(straightLine);
        map.geoObjects.add(fromPlacemark);
        map.geoObjects.add(toPlacemark);
        fallbackObjectsRef.current = [straightLine, fromPlacemark, toPlacemark];

        map.setBounds(
          ymaps.util.bounds.fromPoints([fromCoords, toCoords]),
          { checkZoomRange: true, zoomMargin: 30 }
        );

        const approxDistanceKm = haversineDistanceKm(fromCoords, toCoords);
        const approxDurationMin = Math.round((approxDistanceKm / 40) * 60);

        setRouteInfo({
          distance: approxDistanceKm.toFixed(1),
          duration: approxDurationMin
        });
        setRouteError(
          'Маршрут по дорогам сейчас недоступен. Показана прямая линия между точками.'
        );
        return true;
      } catch (error) {
        console.error('Fallback route build failed:', error);
        return false;
      }
    };

    setRouteLoading(true);
    setRouteError('');
    setRouteInfo(null);

    clearAllRouteObjects();

    const multiRoute = new ymaps.multiRouter.MultiRoute(
      {
        referencePoints: [fromAddr, toAddr],
        params: { routingMode: 'auto', results: 1 }
      },
      {
        boundsAutoApply: true,
        routeActiveStrokeColor: '#1d4ed8',
        routeActiveStrokeWidth: 5,
        routeStrokeColor: '#9ca3af',
        wayPointStartIconColor: '#1d4ed8',
        wayPointFinishIconColor: '#16a34a'
      }
    );

    multiRouteRef.current = multiRoute;
    map.geoObjects.add(multiRoute);

    multiRoute.model.events.once('requestsuccess', () => {
      setRouteLoading(false);
      const activeRoute = multiRoute.getActiveRoute();
      if (!activeRoute) {
        setRouteError('Маршрут найден, но данные по нему неполные. Попробуйте уточнить адреса.');
        return;
      }
      const distObj = activeRoute.properties.get('distance');
      const durObj = activeRoute.properties.get('duration');
      setRouteInfo({
        distance: distObj ? (distObj.value / 1000).toFixed(1) : '—',
        duration: durObj ? Math.round(durObj.value / 60) : 0
      });
    });

    multiRoute.model.events.once('requestfail', async () => {
      setRouteLoading(false);
      const fallbackReady = await buildFallbackLineRoute();
      if (!fallbackReady) {
        setRouteError(
          'Не удалось построить маршрут. Уточните адреса — укажите город и улицу полностью.'
        );
      }
    });
  }, [mapsReady]);

  useEffect(() => {
    if (from.trim() && to.trim() && mapsReady) {
      const timer = setTimeout(() => buildRoute(from, to), 900);
      return () => clearTimeout(timer);
    }
  }, [from, to, mapsReady, buildRoute]);

  const handleShipmentSelect = (e) => {
    const shipmentId = e.target.value;
    setSelectedShipmentId(shipmentId);
    if (shipmentId) {
      const shipment = shipments.find(s => s.id === shipmentId);
      if (shipment) {
        setFrom(shipment.route?.from || '');
        setTo(shipment.route?.to || '');
      }
    } else {
      setFrom('');
      setTo('');
      setRouteInfo(null);
      setRouteError('');
      if (multiRouteRef.current && ymapInstanceRef.current) {
        ymapInstanceRef.current.geoObjects.remove(multiRouteRef.current);
        multiRouteRef.current = null;
      }
    }
  };

  const handleOpenInYandex = () => {
    if (!from.trim() || !to.trim()) return;
    window.open(buildYandexMapsUrl(from, to), '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="route-map-page">
      <h1 className="route-map-title">Карта маршрута</h1>
      <p className="route-map-subtitle">
        Выберите заказ или введите адреса — автомобильный маршрут строится автоматически.
      </p>

      <div className="route-map-layout">
        <div className="route-map-form">
          <div className="form-group">
            <label htmlFor="shipmentSelect">Выбрать заказ</label>
            <select
              id="shipmentSelect"
              value={selectedShipmentId}
              onChange={handleShipmentSelect}
              disabled={loadingShipments}
            >
              <option value="">— выберите заказ или введите адреса вручную —</option>
              {shipments.map(shipment => (
                <option key={shipment.id} value={shipment.id}>
                  {shipment.route?.from || 'Не указано'} → {shipment.route?.to || 'Не указано'}
                  {shipment.client ? ` (${shipment.client})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="fromAddress">Откуда</label>
            <input
              id="fromAddress"
              type="text"
              value={from}
              onChange={(e) => { setFrom(e.target.value); setSelectedShipmentId(''); }}
              placeholder="Санкт-Петербург, Невский пр., 1"
            />
          </div>
          <div className="form-group">
            <label htmlFor="toAddress">Куда</label>
            <input
              id="toAddress"
              type="text"
              value={to}
              onChange={(e) => { setTo(e.target.value); setSelectedShipmentId(''); }}
              placeholder="Санкт-Петербург, Московский пр., 190"
            />
          </div>

          {routeLoading && (
            <div className="route-map-loading">Строим маршрут...</div>
          )}

          {routeInfo && !routeLoading && (
            <div className="route-map-info">
              <div className="route-info-item">
                <span className="route-info-label">Расстояние</span>
                <span className="route-info-value">{routeInfo.distance} км</span>
              </div>
              <div className="route-info-item">
                <span className="route-info-label">Время в пути</span>
                <span className="route-info-value">
                  {routeInfo.duration >= 60
                    ? `${Math.floor(routeInfo.duration / 60)} ч ${routeInfo.duration % 60} мин`
                    : `${routeInfo.duration} мин`}
                </span>
              </div>
            </div>
          )}

          {routeError && (
            <div className="route-map-error">{routeError}</div>
          )}

          <button
            type="button"
            className="route-map-open-btn"
            disabled={!from.trim() || !to.trim()}
            onClick={handleOpenInYandex}
          >
            Открыть в Яндекс.Картах
          </button>
        </div>

        <div className="route-map-view">
          <div ref={mapRef} className="ymap-container" />
        </div>
      </div>
    </div>
  );
};

export default RouteMap;
