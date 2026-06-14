const { v4: uuidv4 } = require('uuid');
const dataStore = require('../models/dataStore');

const VALID_STATUSES = ['pending', 'published', 'assigned', 'in_transit', 'delivered', 'cancelled'];

const getAllShipments = async (req, res) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;
    const {
      page = 1, limit = 50,
      startDate, endDate, from, to, status,
      cargoType, client, driver
    } = req.query;

    const filters = {};
    if (startDate) filters.startDate = startDate;
    if (endDate) filters.endDate = endDate;
    if (from) filters.from = from;
    if (to) filters.to = to;
    if (status) filters.status = Array.isArray(status) ? status : [status];
    if (cargoType) filters.cargoType = cargoType;
    if (client) filters.client = client;
    if (driver) filters.driver = driver;

    // Expeditors see their own shipments; drivers see only their assigned shipments
    let shipments;
    if (userRole === 'driver') {
      shipments = await dataStore.getDriverShipments(userId);
    } else {
      shipments = await dataStore.filterShipments(filters, userId);
    }

    const list = Array.isArray(shipments) ? shipments : [];

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const startIndex = (pageNum - 1) * limitNum;
    const paginatedShipments = list.slice(startIndex, startIndex + limitNum);

    res.json({
      shipments: paginatedShipments,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: list.length,
        totalPages: Math.ceil(list.length / limitNum)
      }
    });
  } catch (error) {
    console.error('Get shipments error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const getAvailableShipments = async (req, res) => {
  try {
    const shipments = await dataStore.getAvailableShipments();
    res.json(shipments);
  } catch (error) {
    console.error('Get available error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const getShipmentById = async (req, res) => {
  try {
    const { id } = req.params;
    // Expeditors: only own; drivers: any (for pool/their shipment)
    const effectiveUserId = req.user.role === 'driver' ? null : req.user.id;
    const shipment = await dataStore.getShipmentById(id, effectiveUserId);
    if (!shipment) return res.status(404).json({ error: 'Shipment not found' });
    res.json(shipment);
  } catch (error) {
    console.error('Get shipment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const createShipment = async (req, res) => {
  try {
    const shipmentData = {
      id: uuidv4(),
      ...req.body,
      userId: req.user.id,
      createdAt: new Date().toISOString()
    };
    const shipment = await dataStore.createShipment(shipmentData);
    res.status(201).json(shipment);
  } catch (error) {
    console.error('Create shipment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const updateShipment = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body };
    if (updateData.status === 'delivered' && !updateData.endDate) {
      updateData.endDate = new Date().toISOString();
    }
    const shipment = await dataStore.updateShipment(id, updateData, req.user.id);
    if (!shipment) return res.status(404).json({ error: 'Shipment not found' });
    res.json(shipment);
  } catch (error) {
    console.error('Update shipment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const deleteShipment = async (req, res) => {
  try {
    const deleted = await dataStore.deleteShipment(req.params.id, req.user.id);
    if (!deleted) return res.status(404).json({ error: 'Shipment not found' });
    res.json({ message: 'Shipment deleted successfully' });
  } catch (error) {
    console.error('Delete shipment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const publishShipment = async (req, res) => {
  try {
    const shipment = await dataStore.publishShipment(req.params.id, req.user.id);
    if (!shipment) {
      return res.status(404).json({ error: 'Заказ не найден или уже опубликован/нельзя публиковать' });
    }
    res.json(shipment);
  } catch (error) {
    console.error('Publish shipment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const unpublishShipment = async (req, res) => {
  try {
    const shipment = await dataStore.unpublishShipment(req.params.id, req.user.id);
    if (!shipment) {
      return res.status(404).json({ error: 'Заказ не найден, нет в пуле или уже назначен водитель' });
    }
    res.json(shipment);
  } catch (error) {
    console.error('Unpublish shipment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const updateShipmentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status || !VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: `Недопустимый статус. Допустимые: ${VALID_STATUSES.join(', ')}` });
    }

    const updateData = { status };
    if (status === 'delivered') {
      updateData.endDate = new Date().toISOString();
    }

    const effectiveUserId = req.user.role === 'driver' ? null : req.user.id;
    const shipment = await dataStore.updateShipment(id, updateData, effectiveUserId);
    if (!shipment) return res.status(404).json({ error: 'Shipment not found' });
    res.json(shipment);
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const getStatistics = async (req, res) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;
    const shipments = await dataStore.getAllShipments(userRole === 'driver' ? null : userId);

    const statusStats = shipments.reduce((acc, s) => {
      acc[s.status] = (acc[s.status] || 0) + 1;
      return acc;
    }, {});

    const routeStats = {};
    shipments.forEach(s => {
      if (s.route) {
        const key = `${s.route.from} → ${s.route.to}`;
        routeStats[key] = (routeStats[key] || 0) + 1;
      }
    });

    const deliveredShipments = shipments.filter(s => s.status === 'delivered' && s.startDate && s.endDate);
    let avgDeliveryTime = 0;
    if (deliveredShipments.length > 0) {
      const totalTime = deliveredShipments.reduce((sum, s) => {
        return sum + (new Date(s.endDate) - new Date(s.startDate));
      }, 0);
      avgDeliveryTime = totalTime / deliveredShipments.length / (1000 * 60 * 60 * 24);
    }

    res.json({
      total: shipments.length,
      statusStats,
      routeStats: Object.entries(routeStats)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .reduce((acc, [k, v]) => { acc[k] = v; return acc; }, {}),
      avgDeliveryTime: Math.round(avgDeliveryTime * 10) / 10
    });
  } catch (error) {
    console.error('Get statistics error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  getAllShipments,
  getAvailableShipments,
  getShipmentById,
  createShipment,
  updateShipment,
  updateShipmentStatus,
  deleteShipment,
  publishShipment,
  unpublishShipment,
  getStatistics
};
