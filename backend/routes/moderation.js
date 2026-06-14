const express = require('express');
const router = express.Router();
const moderationController = require('../controllers/moderationController');
const { authenticateToken, requireRole } = require('../middleware/auth');

router.use(authenticateToken, requireRole('expeditor'));

router.get('/drivers', moderationController.getDrivers);
router.post('/drivers/:id/approve', moderationController.approveDriver);
router.post('/drivers/:id/reject', moderationController.rejectDriver);

module.exports = router;
