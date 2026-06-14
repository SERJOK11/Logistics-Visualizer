const express = require('express');
const router = express.Router();
const shipmentController = require('../controllers/shipmentController');
const takeRequestController = require('../controllers/takeRequestController');
const cancellationController = require('../controllers/cancellationController');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { shipmentValidation } = require('../middleware/validation');

router.use(authenticateToken);

// Pool — both roles can view available shipments
router.get('/available', shipmentController.getAvailableShipments);

// My take requests (driver only)
router.get('/my-take-requests', requireRole('driver'), takeRequestController.getMyTakeRequests);

// Statistics must be before /:id
router.get('/statistics', shipmentController.getStatistics);

// Main CRUD
router.get('/', shipmentController.getAllShipments);
router.get('/:id', shipmentController.getShipmentById);
router.post('/', requireRole('expeditor'), shipmentValidation, shipmentController.createShipment);
router.put('/:id', requireRole('expeditor'), shipmentValidation, shipmentController.updateShipment);
router.patch('/:id/status', shipmentController.updateShipmentStatus);
router.delete('/:id', requireRole('expeditor'), shipmentController.deleteShipment);

// Pool publish/unpublish (expeditor)
router.post('/:id/publish', requireRole('expeditor'), shipmentController.publishShipment);
router.post('/:id/unpublish', requireRole('expeditor'), shipmentController.unpublishShipment);

// Take requests (driver creates, expeditor approves/rejects)
router.post('/:id/take-requests', requireRole('driver'), takeRequestController.createTakeRequest);
router.get('/:id/take-requests', requireRole('expeditor'), takeRequestController.getTakeRequests);
router.post('/:id/take-requests/:requestId/approve', requireRole('expeditor'), takeRequestController.approveTakeRequest);
router.post('/:id/take-requests/:requestId/reject', requireRole('expeditor'), takeRequestController.rejectTakeRequest);

// Cancellation requests (driver creates, expeditor approves/rejects)
router.post('/:id/cancellation-requests', requireRole('driver'), cancellationController.createCancellationRequest);
router.get('/:id/cancellation-requests', requireRole('expeditor'), cancellationController.getCancellationRequests);

module.exports = router;
