/**
 * Тесты модуля заказов (CRUD /api/shipments)
 * Используется mock dataStore — реальная БД не требуется
 */

jest.mock('../db/client', () => ({ query: jest.fn(), on: jest.fn() }));
jest.mock('../models/dataStore');

const request = require('supertest');
const dataStore = require('../models/dataStore');
const app = require('../app');
const { makeToken, MOCK_SHIPMENT } = require('./helpers');

const expeditorToken = makeToken({ id: 'exp-001', email: 'exp@test.com', role: 'expeditor' });
const driverToken    = makeToken({ id: 'drv-001', email: 'drv@test.com', role: 'driver' });

const VALID_PAYLOAD = {
  route: {
    from: 'Санкт-Петербург, Невский пр., 1',
    to:   'Санкт-Петербург, Московский пр., 190',
    distance: 12.4
  },
  price: 3500,
  status: 'pending',
  cargoType: 'Продукты',
  client: 'ООО Тест',
  driver: 'Иванов А.С.',
  vehicle: 'Газель А001ВС78',
  startDate: new Date().toISOString()
};

beforeEach(() => {
  jest.clearAllMocks();
});

// ─── Аутентификация ───────────────────────────────────────────────────────────

describe('Защита маршрутов', () => {
  test('T16 — GET /shipments без токена → 401', async () => {
    const res = await request(app).get('/api/shipments');
    expect(res.status).toBe(401);
  });

  test('T17 — GET /shipments с просроченным токеном → 401', async () => {
    const expired = require('jsonwebtoken').sign(
      { id: 'x', email: 'x@x.com', role: 'expeditor' },
      require('../config').jwtSecret,
      { expiresIn: '-1s' }
    );
    const res = await request(app)
      .get('/api/shipments')
      .set('Authorization', `Bearer ${expired}`);
    expect(res.status).toBe(401);
  });
});

// ─── Получение заказов ────────────────────────────────────────────────────────

describe('GET /api/shipments', () => {
  test('T18 — экспедитор получает список с пагинацией', async () => {
    dataStore.filterShipments.mockResolvedValue([MOCK_SHIPMENT]);

    const res = await request(app)
      .get('/api/shipments')
      .set('Authorization', `Bearer ${expeditorToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('shipments');
    expect(res.body).toHaveProperty('pagination');
    expect(res.body.shipments).toHaveLength(1);
  });

  test('T19 — водитель получает только назначенные ему заказы', async () => {
    dataStore.getDriverShipments.mockResolvedValue([MOCK_SHIPMENT, MOCK_SHIPMENT]);

    const res = await request(app)
      .get('/api/shipments')
      .set('Authorization', `Bearer ${driverToken}`);

    expect(res.status).toBe(200);
    expect(dataStore.getDriverShipments).toHaveBeenCalledWith('drv-001');
    expect(dataStore.filterShipments).not.toHaveBeenCalled();
  });

  test('T20 — фильтрация по статусу', async () => {
    dataStore.filterShipments.mockResolvedValue([]);

    const res = await request(app)
      .get('/api/shipments?status=delivered')
      .set('Authorization', `Bearer ${expeditorToken}`);

    expect(res.status).toBe(200);
    const filters = dataStore.filterShipments.mock.calls[0][0];
    expect(filters.status).toContain('delivered');
  });

  test('T21 — фильтрация по водителю', async () => {
    dataStore.filterShipments.mockResolvedValue([MOCK_SHIPMENT]);

    const res = await request(app)
      .get('/api/shipments?driver=Иванов')
      .set('Authorization', `Bearer ${expeditorToken}`);

    expect(res.status).toBe(200);
    const filters = dataStore.filterShipments.mock.calls[0][0];
    expect(filters.driver).toBe('Иванов');
  });
});

// ─── Получение заказа по ID ───────────────────────────────────────────────────

describe('GET /api/shipments/:id', () => {
  test('T22 — заказ существует → 200', async () => {
    dataStore.getShipmentById.mockResolvedValue(MOCK_SHIPMENT);

    const res = await request(app)
      .get('/api/shipments/test-shipment-uuid-001')
      .set('Authorization', `Bearer ${expeditorToken}`);

    expect(res.status).toBe(200);
    expect(res.body.id).toBe(MOCK_SHIPMENT.id);
  });

  test('T23 — заказ не найден → 404', async () => {
    dataStore.getShipmentById.mockResolvedValue(null);

    const res = await request(app)
      .get('/api/shipments/nonexistent-id')
      .set('Authorization', `Bearer ${expeditorToken}`);

    expect(res.status).toBe(404);
  });
});

// ─── Создание заказа ─────────────────────────────────────────────────────────

describe('POST /api/shipments', () => {
  test('T24 — создание с корректными данными → 201', async () => {
    dataStore.createShipment.mockResolvedValue({ ...MOCK_SHIPMENT, id: 'new-id' });

    const res = await request(app)
      .post('/api/shipments')
      .set('Authorization', `Bearer ${expeditorToken}`)
      .send(VALID_PAYLOAD);

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('id');
    expect(res.body).toHaveProperty('route');
  });

  test('T25 — отсутствует route.from → 400', async () => {
    const payload = { ...VALID_PAYLOAD, route: { to: 'Куда-то', distance: 10 } };

    const res = await request(app)
      .post('/api/shipments')
      .set('Authorization', `Bearer ${expeditorToken}`)
      .send(payload);

    expect(res.status).toBe(400);
  });

  test('T26 — отсутствует route.to → 400', async () => {
    const payload = { ...VALID_PAYLOAD, route: { from: 'Откуда-то', distance: 10 } };

    const res = await request(app)
      .post('/api/shipments')
      .set('Authorization', `Bearer ${expeditorToken}`)
      .send(payload);

    expect(res.status).toBe(400);
  });

  test('T27 — поле driver необязательно (пул) → 201', async () => {
    const { driver, ...noDriver } = VALID_PAYLOAD;
    dataStore.createShipment.mockResolvedValue({ ...MOCK_SHIPMENT, driver: null });

    const res = await request(app)
      .post('/api/shipments')
      .set('Authorization', `Bearer ${expeditorToken}`)
      .send(noDriver);

    expect(res.status).toBe(201);
  });

  test('T28 — неверный статус → 400', async () => {
    const payload = { ...VALID_PAYLOAD, status: 'unknown_status' };

    const res = await request(app)
      .post('/api/shipments')
      .set('Authorization', `Bearer ${expeditorToken}`)
      .send(payload);

    expect(res.status).toBe(400);
  });

  test('T29 — cargoType и client необязательны → 201', async () => {
    const { cargoType, client, ...minimalPayload } = VALID_PAYLOAD;
    dataStore.createShipment.mockResolvedValue({ ...MOCK_SHIPMENT, cargoType: null, client: null });

    const res = await request(app)
      .post('/api/shipments')
      .set('Authorization', `Bearer ${expeditorToken}`)
      .send(minimalPayload);

    expect(res.status).toBe(201);
  });
});

// ─── Обновление заказа ────────────────────────────────────────────────────────

describe('PUT /api/shipments/:id', () => {
  test('T30 — успешное обновление → 200', async () => {
    const updated = { ...MOCK_SHIPMENT, status: 'in_transit' };
    dataStore.updateShipment.mockResolvedValue(updated);

    const res = await request(app)
      .put('/api/shipments/test-shipment-uuid-001')
      .set('Authorization', `Bearer ${expeditorToken}`)
      .send({ ...VALID_PAYLOAD, status: 'in_transit' });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('in_transit');
  });

  test('T31 — заказ не найден → 404', async () => {
    dataStore.updateShipment.mockResolvedValue(null);

    const res = await request(app)
      .put('/api/shipments/nonexistent')
      .set('Authorization', `Bearer ${expeditorToken}`)
      .send(VALID_PAYLOAD);

    expect(res.status).toBe(404);
  });

  test('T32 — при статусе delivered устанавливается endDate', async () => {
    dataStore.updateShipment.mockResolvedValue({
      ...MOCK_SHIPMENT,
      status: 'delivered',
      endDate: new Date().toISOString()
    });

    const res = await request(app)
      .put('/api/shipments/test-shipment-uuid-001')
      .set('Authorization', `Bearer ${expeditorToken}`)
      .send({ ...VALID_PAYLOAD, status: 'delivered' });

    expect(res.status).toBe(200);
    // Проверяем что updateShipment получил endDate
    const callArg = dataStore.updateShipment.mock.calls[0][1];
    expect(callArg).toHaveProperty('endDate');
  });
});

// ─── Обновление статуса ───────────────────────────────────────────────────────

describe('PATCH /api/shipments/:id/status', () => {
  test('T33 — корректный статус → 200', async () => {
    dataStore.updateShipment.mockResolvedValue({ ...MOCK_SHIPMENT, status: 'in_transit' });

    const res = await request(app)
      .patch('/api/shipments/test-shipment-uuid-001/status')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ status: 'in_transit' });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('in_transit');
  });

  test('T34 — недопустимый статус → 400', async () => {
    const res = await request(app)
      .patch('/api/shipments/test-shipment-uuid-001/status')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ status: 'flying' });

    expect(res.status).toBe(400);
  });

  test('T35 — при delivered устанавливается endDate', async () => {
    const deliveredShipment = { ...MOCK_SHIPMENT, status: 'delivered', endDate: new Date().toISOString() };
    dataStore.updateShipment.mockResolvedValue(deliveredShipment);

    const res = await request(app)
      .patch('/api/shipments/test-shipment-uuid-001/status')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ status: 'delivered' });

    expect(res.status).toBe(200);
    const callArg = dataStore.updateShipment.mock.calls[0][1];
    expect(callArg).toHaveProperty('endDate');
    expect(callArg.status).toBe('delivered');
  });
});

// ─── Удаление заказа ─────────────────────────────────────────────────────────

describe('DELETE /api/shipments/:id', () => {
  test('T36 — успешное удаление → 200', async () => {
    dataStore.deleteShipment.mockResolvedValue(true);

    const res = await request(app)
      .delete('/api/shipments/test-shipment-uuid-001')
      .set('Authorization', `Bearer ${expeditorToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('message');
  });

  test('T37 — заказ не найден → 404', async () => {
    dataStore.deleteShipment.mockResolvedValue(false);

    const res = await request(app)
      .delete('/api/shipments/nonexistent')
      .set('Authorization', `Bearer ${expeditorToken}`);

    expect(res.status).toBe(404);
  });
});

// ─── Статистика ───────────────────────────────────────────────────────────────

describe('GET /api/shipments/statistics', () => {
  test('T38 — возвращает статистику со структурой', async () => {
    dataStore.getAllShipments.mockResolvedValue([
      { ...MOCK_SHIPMENT, status: 'delivered' },
      { ...MOCK_SHIPMENT, status: 'pending' },
      { ...MOCK_SHIPMENT, status: 'in_transit' }
    ]);

    const res = await request(app)
      .get('/api/shipments/statistics')
      .set('Authorization', `Bearer ${expeditorToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('total', 3);
    expect(res.body).toHaveProperty('statusStats');
    expect(res.body).toHaveProperty('routeStats');
    expect(res.body).toHaveProperty('avgDeliveryTime');
  });

  test('T39 — без заказов → нулевая статистика', async () => {
    dataStore.getAllShipments.mockResolvedValue([]);

    const res = await request(app)
      .get('/api/shipments/statistics')
      .set('Authorization', `Bearer ${expeditorToken}`);

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(0);
    expect(res.body.avgDeliveryTime).toBe(0);
  });
});
