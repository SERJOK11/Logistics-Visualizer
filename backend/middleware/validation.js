const { body, validationResult } = require('express-validator');

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};

const registerValidation = [
  body('email')
    .isEmail().withMessage('Укажите корректный email')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 6 }).withMessage('Пароль должен быть не менее 6 символов'),
  body('role')
    .isIn(['driver', 'expeditor']).withMessage('Роль должна быть driver или expeditor'),
  body('fullName')
    .notEmpty().withMessage('Укажите полное имя')
    .isString().trim(),
  body('phone')
    .notEmpty().withMessage('Укажите номер телефона')
    .isString().trim(),
  body('organization')
    .if((value, { req }) => req.body.role === 'expeditor')
    .notEmpty().withMessage('Укажите организацию'),
  body('driverLicenseNumber')
    .if((value, { req }) => req.body.role === 'driver')
    .notEmpty().withMessage('Укажите номер водительского удостоверения'),
  body('vehiclePlate')
    .if((value, { req }) => req.body.role === 'driver')
    .notEmpty().withMessage('Укажите госномер транспортного средства'),
  body('vehicleBrand')
    .if((value, { req }) => req.body.role === 'driver')
    .notEmpty().withMessage('Укажите марку транспортного средства'),
  handleValidationErrors
];

const loginValidation = [
  body('email')
    .isEmail().withMessage('Укажите корректный email')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Введите пароль'),
  handleValidationErrors
];

const shipmentValidation = [
  body('route.from')
    .notEmpty().withMessage('Укажите адрес отправления'),
  body('route.to')
    .notEmpty().withMessage('Укажите адрес доставки'),
  body('status')
    .isIn(['pending', 'published', 'assigned', 'in_transit', 'delivered', 'cancelled'])
    .withMessage('Недопустимый статус'),
  body('cargoType')
    .optional({ nullable: true, checkFalsy: true })
    .isString().trim(),
  body('client')
    .optional({ nullable: true, checkFalsy: true })
    .isString().trim(),
  body('driver')
    .optional({ nullable: true, checkFalsy: true })
    .isString().trim(),
  body('startDate')
    .isISO8601().withMessage('Укажите корректную дату начала (ISO 8601)'),
  body('estimatedDurationHours')
    .optional({ nullable: true })
    .isFloat({ min: 0.1 }).withMessage('Плановая длительность должна быть больше 0'),
  handleValidationErrors
];

module.exports = {
  registerValidation,
  loginValidation,
  shipmentValidation,
  handleValidationErrors
};
