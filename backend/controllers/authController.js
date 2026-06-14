const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const dataStore = require('../models/dataStore');
const { jwtSecret, jwtExpiresIn } = require('../config');

const DB_UNAVAILABLE =
  'База данных недоступна. Запустите PostgreSQL (из корня проекта: docker compose up -d), затем перезапустите backend.';

function isDbUnavailable(err) {
  if (!err) return false;
  const codes = ['ECONNREFUSED', 'ETIMEDOUT', 'ENOTFOUND'];
  if (codes.includes(err.code)) return true;
  if (Array.isArray(err.errors) && err.errors.some((e) => codes.includes(e.code))) return true;
  return false;
}

const register = async (req, res) => {
  try {
    const {
      email, password, role,
      fullName, phone, organization, inn,
      driverLicenseNumber, driverLicenseExpiry,
      vehicleBrand, vehicleModel, vehiclePlate
    } = req.body;

    const existingUser = await dataStore.getUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({ error: 'Пользователь с таким email уже существует' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await dataStore.createUser({
      id: uuidv4(),
      email,
      password: hashedPassword,
      role: role || 'expeditor',
      fullName,
      phone,
      organization,
      inn,
      driverLicenseNumber,
      driverLicenseExpiry: driverLicenseExpiry || null,
      vehicleBrand,
      vehicleModel,
      vehiclePlate,
      createdAt: new Date().toISOString()
    });

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      jwtSecret,
      { expiresIn: jwtExpiresIn }
    );

    res.status(201).json({
      token,
      user: publicUser(user)
    });
  } catch (error) {
    console.error('Register error:', error);
    if (isDbUnavailable(error)) {
      return res.status(503).json({ error: DB_UNAVAILABLE });
    }
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await dataStore.getUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Неверный email или пароль' });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Неверный email или пароль' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      jwtSecret,
      { expiresIn: jwtExpiresIn }
    );

    res.json({ token, user: publicUser(user) });
  } catch (error) {
    console.error('Login error:', error);
    if (isDbUnavailable(error)) {
      return res.status(503).json({ error: DB_UNAVAILABLE });
    }
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
};

const getMe = async (req, res) => {
  try {
    const user = await dataStore.getUserById(req.user.id);
    if (!user) return res.status(404).json({ error: 'Пользователь не найден' });
    res.json(publicUser(user));
  } catch (error) {
    console.error('GetMe error:', error);
    if (isDbUnavailable(error)) {
      return res.status(503).json({ error: DB_UNAVAILABLE });
    }
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
};

const updateProfile = async (req, res) => {
  try {
    const {
      fullName, phone, organization, inn,
      driverLicenseNumber, driverLicenseExpiry,
      vehicleBrand, vehicleModel, vehiclePlate
    } = req.body;

    const updated = await dataStore.updateUserProfile(req.user.id, {
      fullName, phone, organization, inn,
      driverLicenseNumber,
      driverLicenseExpiry: driverLicenseExpiry || null,
      vehicleBrand, vehicleModel, vehiclePlate
    });

    if (!updated) return res.status(404).json({ error: 'Пользователь не найден' });
    res.json(publicUser(updated));
  } catch (error) {
    console.error('UpdateProfile error:', error);
    if (isDbUnavailable(error)) {
      return res.status(503).json({ error: DB_UNAVAILABLE });
    }
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
};

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    fullName: user.fullName,
    phone: user.phone,
    organization: user.organization,
    inn: user.inn,
    driverLicenseNumber: user.driverLicenseNumber,
    driverLicenseExpiry: user.driverLicenseExpiry,
    vehicleBrand: user.vehicleBrand,
    vehicleModel: user.vehicleModel,
    vehiclePlate: user.vehiclePlate,
    profileStatus: user.profileStatus,
    profileRejectionReason: user.profileRejectionReason
  };
}

module.exports = { register, login, getMe, updateProfile };
