const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config');

/**
 * Генерирует JWT-токен для тестового пользователя
 */
function makeToken(overrides = {}) {
  const payload = {
    id: 'test-user-uuid-1234',
    email: 'test@test.com',
    role: 'expeditor',
    ...overrides
  };
  return jwt.sign(payload, jwtSecret, { expiresIn: '1h' });
}

const MOCK_EXPEDITOR = {
  id: 'test-expeditor-uuid-001',
  email: 'expeditor@test.com',
  password: '$2a$10$Pkl4yzKSuOyHmJPplU0Rkedgg.rdzLAnD7QfaxCFG6JXe9m1GsXu.', // password123
  role: 'expeditor',
  fullName: 'Экспедитор Тестовый',
  phone: '+79990001111',
  organization: 'ООО Тест',
  profileStatus: 'approved',
  createdAt: new Date().toISOString()
};

const MOCK_DRIVER = {
  id: 'test-driver-uuid-002',
  email: 'driver@test.com',
  password: '$2a$10$Pkl4yzKSuOyHmJPplU0Rkedgg.rdzLAnD7QfaxCFG6JXe9m1GsXu.', // password123
  role: 'driver',
  fullName: 'Водитель Тестовый',
  phone: '+79990002222',
  driverLicenseNumber: '7800000000',
  vehicleBrand: 'Газель',
  vehiclePlate: 'А001АА77',
  profileStatus: 'approved',
  createdAt: new Date().toISOString()
};

const MOCK_SHIPMENT = {
  id: 'test-shipment-uuid-001',
  userId: 'test-expeditor-uuid-001',
  route: { from: 'Санкт-Петербург, Невский пр., 1', to: 'Санкт-Петербург, Московский пр., 190', distance: 12.4 },
  price: 3500,
  status: 'pending',
  cargoType: 'Продукты',
  client: 'ООО Тест',
  driver: 'Иванов А.С.',
  vehicle: 'Газель А001ВС78',
  startDate: new Date().toISOString(),
  endDate: null,
  createdAt: new Date().toISOString()
};

module.exports = { makeToken, MOCK_EXPEDITOR, MOCK_DRIVER, MOCK_SHIPMENT };
