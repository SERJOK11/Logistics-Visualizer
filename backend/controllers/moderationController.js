const dataStore = require('../models/dataStore');

// List all drivers (with their profile status)
const getDrivers = async (req, res) => {
  try {
    const drivers = await dataStore.getDriversPendingReview();
    res.json(drivers.map(d => ({
      id: d.id,
      email: d.email,
      fullName: d.fullName,
      phone: d.phone,
      driverLicenseNumber: d.driverLicenseNumber,
      driverLicenseExpiry: d.driverLicenseExpiry,
      vehicleBrand: d.vehicleBrand,
      vehicleModel: d.vehicleModel,
      vehiclePlate: d.vehiclePlate,
      profileStatus: d.profileStatus,
      profileRejectionReason: d.profileRejectionReason,
      createdAt: d.createdAt
    })));
  } catch (error) {
    console.error('GetDrivers error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const approveDriver = async (req, res) => {
  try {
    const driver = await dataStore.approveDriver(req.params.id);
    if (!driver) return res.status(404).json({ error: 'Водитель не найден' });
    res.json({ id: driver.id, profileStatus: driver.profileStatus });
  } catch (error) {
    console.error('ApproveDriver error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const rejectDriver = async (req, res) => {
  try {
    const { reason } = req.body;
    const driver = await dataStore.rejectDriver(req.params.id, reason);
    if (!driver) return res.status(404).json({ error: 'Водитель не найден' });
    res.json({ id: driver.id, profileStatus: driver.profileStatus, profileRejectionReason: driver.profileRejectionReason });
  } catch (error) {
    console.error('RejectDriver error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = { getDrivers, approveDriver, rejectDriver };
