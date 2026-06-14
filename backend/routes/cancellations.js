const express = require('express');
const router = express.Router();
const cancellationController = require('../controllers/cancellationController');
const { authenticateToken, requireRole } = require('../middleware/auth');

router.use(authenticateToken, requireRole('expeditor'));

// All pending cancellation requests (expeditor dashboard)
router.get('/pending', cancellationController.getAllPendingCancellations);
router.post('/:requestId/approve', cancellationController.approveCancellationRequest);
router.post('/:requestId/reject', cancellationController.rejectCancellationRequest);

module.exports = router;
