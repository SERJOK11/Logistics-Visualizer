const dataStore = require('../models/dataStore');

// Driver: submit a take request for a shipment
const createTakeRequest = async (req, res) => {
  try {
    const driverId = req.user.id;
    const { id: shipmentId } = req.params;

    // Only approved drivers can request
    const driver = await dataStore.getUserById(driverId);
    if (!driver || driver.profileStatus !== 'approved') {
      return res.status(403).json({
        error: 'Ваш профиль ещё не подтверждён. Дождитесь проверки экспедитором.'
      });
    }

    // Shipment must be in the pool
    const shipment = await dataStore.getShipmentById(shipmentId);
    if (!shipment || shipment.status !== 'published' || !shipment.isPublished) {
      return res.status(404).json({ error: 'Заказ не найден в пуле доступных' });
    }

    // Check 6-hour daily limit
    if (shipment.startDate) {
      const dateStr = new Date(shipment.startDate).toISOString().slice(0, 10);
      const currentHours = await dataStore.getDriverActiveDailyHours(driverId, dateStr);
      const newTotal = currentHours + (shipment.estimatedDurationHours || 1.0);
      if (newTotal > 6) {
        return res.status(400).json({
          error: `Превышен лимит 6 ч в сутки. Уже занято: ${currentHours.toFixed(1)} ч. Новый заказ: ${shipment.estimatedDurationHours} ч.`
        });
      }
    }

    const request = await dataStore.createTakeRequest(shipmentId, driverId);
    res.status(201).json(request);
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Вы уже отправили запрос на этот заказ' });
    }
    console.error('CreateTakeRequest error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Expeditor: list all take requests for a shipment
const getTakeRequests = async (req, res) => {
  try {
    const { id: shipmentId } = req.params;
    const requests = await dataStore.getTakeRequestsForShipment(shipmentId);
    res.json(requests);
  } catch (error) {
    console.error('GetTakeRequests error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Expeditor: approve a take request
const approveTakeRequest = async (req, res) => {
  try {
    const { id: shipmentId, requestId } = req.params;
    const result = await dataStore.approveTakeRequest(shipmentId, requestId);
    if (!result) {
      return res.status(404).json({ error: 'Запрос не найден или уже обработан' });
    }
    res.json(result);
  } catch (error) {
    console.error('ApproveTakeRequest error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Expeditor: reject a take request
const rejectTakeRequest = async (req, res) => {
  try {
    const { id: shipmentId, requestId } = req.params;
    const request = await dataStore.rejectTakeRequest(shipmentId, requestId);
    if (!request) {
      return res.status(404).json({ error: 'Запрос не найден или уже обработан' });
    }
    res.json(request);
  } catch (error) {
    console.error('RejectTakeRequest error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Driver: get own take requests
const getMyTakeRequests = async (req, res) => {
  try {
    const requests = await dataStore.getDriverTakeRequests(req.user.id);
    res.json(requests);
  } catch (error) {
    console.error('GetMyTakeRequests error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  createTakeRequest,
  getTakeRequests,
  approveTakeRequest,
  rejectTakeRequest,
  getMyTakeRequests
};
