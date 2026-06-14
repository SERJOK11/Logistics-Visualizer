/**
 * Тесты модуля авторизации (POST /api/auth/register, POST /api/auth/login)
 * Используется mock dataStore — реальная БД не требуется
 */

// Мокируем БД и bcrypt до импорта app
jest.mock('../db/client', () => ({ query: jest.fn(), on: jest.fn() }));
jest.mock('../models/dataStore');
jest.mock('bcryptjs', () => ({
  hash:    jest.fn().mockResolvedValue('$mocked$hash'),
  compare: jest.fn().mockImplementation((plain) =>
    Promise.resolve(plain === 'password123')
  )
}));

const request = require('supertest');
const dataStore = require('../models/dataStore');
const app = require('../app');
const { MOCK_EXPEDITOR, MOCK_DRIVER } = require('./helpers');

const REGISTER_EXPEDITOR = {
  email: 'new@test.com',
  password: 'password123',
  role: 'expeditor',
  fullName: 'Иван Иванов',
  phone: '+79990001122',
  organization: 'ООО Новый'
};

const REGISTER_DRIVER = {
  email: 'driver_new@test.com',
  password: 'password123',
  role: 'driver',
  fullName: 'Пётр Водитель',
  phone: '+79990003344',
  driverLicenseNumber: '7800000001',
  vehicleBrand: 'Газель',
  vehiclePlate: 'А001АА77'
};

beforeEach(() => {
  jest.clearAllMocks();
});

// ─── Регистрация ──────────────────────────────────────────────────────────────

describe('POST /api/auth/register', () => {
  test('T01 — успешная регистрация экспедитора', async () => {
    dataStore.getUserByEmail.mockResolvedValue(null);
    dataStore.createUser.mockResolvedValue({
      ...MOCK_EXPEDITOR,
      id: 'new-exp-id',
      email: 'new@test.com'
    });

    const res = await request(app)
      .post('/api/auth/register')
      .send(REGISTER_EXPEDITOR);

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user).toMatchObject({ email: 'new@test.com', role: 'expeditor' });
    expect(res.body.user).not.toHaveProperty('password');
  });

  test('T02 — успешная регистрация водителя', async () => {
    dataStore.getUserByEmail.mockResolvedValue(null);
    dataStore.createUser.mockResolvedValue({
      ...MOCK_DRIVER,
      id: 'new-drv-id',
      email: 'driver_new@test.com'
    });

    const res = await request(app)
      .post('/api/auth/register')
      .send(REGISTER_DRIVER);

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('driver');
    expect(res.body).toHaveProperty('token');
  });

  test('T03 — дублирующийся email → 400', async () => {
    dataStore.getUserByEmail.mockResolvedValue(MOCK_EXPEDITOR);

    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...REGISTER_EXPEDITOR, email: 'expeditor@test.com' });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  test('T04 — невалидный email → 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...REGISTER_EXPEDITOR, email: 'not-an-email' });

    expect(res.status).toBe(400);
    expect(res.body.errors.some((e) => /email/i.test(e.msg))).toBe(true);
  });

  test('T05 — пароль короче 6 символов → 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...REGISTER_EXPEDITOR, email: 'user@test.com', password: '123' });

    expect(res.status).toBe(400);
    expect(res.body.errors.some((e) => /6/.test(e.msg))).toBe(true);
  });

  test('T06 — неверное значение роли → 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...REGISTER_EXPEDITOR, email: 'user@test.com', role: 'admin' });

    expect(res.status).toBe(400);
    expect(res.body.errors.some((e) => /driver|expeditor/i.test(e.msg))).toBe(true);
  });

  test('T07 — отсутствует роль → 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'user@test.com',
        password: 'password123',
        fullName: 'Имя',
        phone: '+79990000000',
        organization: 'ООО'
      });

    expect(res.status).toBe(400);
  });

  test('T08 — отсутствуют все поля → 400 с массивом ошибок', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({});

    expect(res.status).toBe(400);
    expect(Array.isArray(res.body.errors)).toBe(true);
    expect(res.body.errors.length).toBeGreaterThanOrEqual(3);
  });
});

// ─── Вход ─────────────────────────────────────────────────────────────────────

describe('POST /api/auth/login', () => {
  test('T09 — успешный вход экспедитора', async () => {
    dataStore.getUserByEmail.mockResolvedValue(MOCK_EXPEDITOR);

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'expeditor@test.com', password: 'password123' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user).toMatchObject({ email: 'expeditor@test.com', role: 'expeditor' });
  });

  test('T10 — успешный вход водителя', async () => {
    dataStore.getUserByEmail.mockResolvedValue(MOCK_DRIVER);

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'driver@test.com', password: 'password123' });

    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('driver');
  });

  test('T11 — несуществующий email → 401', async () => {
    dataStore.getUserByEmail.mockResolvedValue(null);

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@test.com', password: 'password123' });

    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty('error');
  });

  test('T12 — неверный пароль → 401', async () => {
    dataStore.getUserByEmail.mockResolvedValue(MOCK_EXPEDITOR);

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'expeditor@test.com', password: 'wrongpass' });

    expect(res.status).toBe(401);
  });

  test('T13 — отсутствует пароль → 400', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@test.com' });

    expect(res.status).toBe(400);
  });

  test('T14 — отсутствует email → 400', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ password: 'password123' });

    expect(res.status).toBe(400);
  });
});

// ─── Health ───────────────────────────────────────────────────────────────────

describe('GET /api/health', () => {
  test('T15 — сервер отвечает OK', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('OK');
    expect(res.body).toHaveProperty('timestamp');
  });
});
