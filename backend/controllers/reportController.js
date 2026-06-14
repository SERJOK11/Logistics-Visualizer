const ExcelJS = require('exceljs');
const dataStore = require('../models/dataStore');

const exportToExcel = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      startDate,
      endDate,
      from,
      to,
      status,
      cargoType,
      client,
      driver
    } = req.query;

    // Build filters object
    const filters = {};
    if (startDate) filters.startDate = startDate;
    if (endDate) filters.endDate = endDate;
    if (from) filters.from = from;
    if (to) filters.to = to;
    if (status) {
      filters.status = Array.isArray(status) ? status : [status];
    }
    if (cargoType) filters.cargoType = cargoType;
    if (client) filters.client = client;
    if (driver) filters.driver = driver;

    // Get filtered shipments
    const shipments = await dataStore.filterShipments(filters, userId);

    // Create workbook and worksheet
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Shipments');

    // Define columns
    worksheet.columns = [
      { header: 'ID', key: 'id', width: 36 },
      { header: 'From', key: 'from', width: 20 },
      { header: 'To', key: 'to', width: 20 },
      { header: 'Distance', key: 'distance', width: 15 },
      { header: 'Status', key: 'status', width: 15 },
      { header: 'Cargo Type', key: 'cargoType', width: 20 },
      { header: 'Client', key: 'client', width: 25 },
      { header: 'Driver', key: 'driver', width: 25 },
      { header: 'Vehicle', key: 'vehicle', width: 20 },
      { header: 'Start Date', key: 'startDate', width: 20 },
      { header: 'End Date', key: 'endDate', width: 20 },
      { header: 'Created At', key: 'createdAt', width: 20 }
    ];

    // Style header row
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' }
    };

    // Add data rows
    shipments.forEach(shipment => {
      worksheet.addRow({
        id: shipment.id,
        from: shipment.route?.from || '',
        to: shipment.route?.to || '',
        distance: shipment.route?.distance || '',
        status: shipment.status,
        cargoType: shipment.cargoType,
        client: shipment.client,
        driver: shipment.driver,
        vehicle: shipment.vehicle || '',
        startDate: shipment.startDate ? new Date(shipment.startDate) : '',
        endDate: shipment.endDate ? new Date(shipment.endDate) : '',
        createdAt: shipment.createdAt ? new Date(shipment.createdAt) : ''
      });
    });

    // Format date columns
    [10, 11, 12].forEach(colNum => {
      worksheet.getColumn(colNum).numFmt = 'yyyy-mm-dd hh:mm:ss';
    });

    // Set response headers
    const filename = `shipments_export_${new Date().toISOString().split('T')[0]}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    // Write workbook to response
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  exportToExcel
};

