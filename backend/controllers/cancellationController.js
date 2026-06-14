const dataStore = require('../models/dataStore');

// Driver: request to cancel their assigned shipment
const createCancellationRequest = async (req, res) => {
  try {
    const driverId = req.user.id;
    const { id: shipmentId } = req.params;
    const { comment } = req.body;

    if (!comment || !comment.trim()) {
      return res.status(400).json({ error: 'Укажите причину отмены' });
    }

    // Shipment must be assigned to this driver
    const shipment = await dataStore.getShipmentById(shipmentId);
    if (!shipment || shipment.assignedDriverId !== driverId) {
      return res.status(403).json({ error: 'Заказ не найден или не назначен вам' });
    }

    if (!['assigned', 'in_transit'].includes(shipment.status)) {
      return res.status(400).json({ error: 'Нельзя запросить отмену для заказа в данном статусе' });
    }

    const request = await dataStore.createCancellationRequest(shipmentId, driverId, comment.trim());
    res.status(201).json(request);
  } catch (error) {
    console.error('CreateCancellationRequest error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Expeditor: list cancellation requests (all pending or for a specific shipment)
const getCancellationRequests = async (req, res) => {
  try {
    const { id: shipmentId } = req.params;
    const requests = await dataStore.getCancellationRequests({ shipmentId });
    res.json(requests);
  } catch (error) {
    console.error('GetCancellationRequests error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Expeditor: list ALL pending cancellation requests (dashboard)
const getAllPendingCancellations = async (req, res) => {
  try {
    const requests = await dataStore.getCancellationRequests({ status: 'pending' });
    res.json(requests);
  } catch (error) {
    console.error('GetAllPendingCancellations error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Expeditor: approve cancellation → shipment becomes cancelled
const approveCancellationRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const result = await dataStore.approveCancellationRequest(requestId);
    if (!result) {
      return res.status(404).json({ error: 'Запрос не найден или уже обработан' });
    }
    res.json(result);
  } catch (error) {
    console.error('ApproveCancellationRequest error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Expeditor: reject cancellation → shipment stays active
const rejectCancellationRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const request = await dataStore.rejectCancellationRequest(requestId);
    if (!request) {
      return res.status(404).json({ error: 'Запрос не найден или уже обработан' });
    }
    res.json(request);
  } catch (error) {
    console.error('RejectCancellationRequest error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  createCancellationRequest,
  getCancellationRequests,
  getAllPendingCancellations,
  approveCancellationRequest,
  rejectCancellationRequest
};
