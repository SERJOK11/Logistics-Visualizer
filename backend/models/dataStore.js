const pool = require('../db/client');

// ─── Users ────────────────────────────────────────────────────────────────────

async function getUserById(id) {
  const { rows } = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
  return rows[0] ? mapUser(rows[0]) : null;
}

async function getUserByEmail(email) {
  const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  return rows[0] ? mapUser(rows[0]) : null;
}

async function createUser(userData) {
  const { rows } = await pool.query(
    `INSERT INTO users (
       id, email, password, role,
       full_name, phone, organization, inn,
       driver_license_number, driver_license_expiry,
       vehicle_brand, vehicle_model, vehicle_plate,
       profile_status, created_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
     RETURNING *`,
    [
      userData.id,
      userData.email,
      userData.password,
      userData.role || 'expeditor',
      userData.fullName || null,
      userData.phone || null,
      userData.organization || null,
      userData.inn || null,
      userData.driverLicenseNumber || null,
      userData.driverLicenseExpiry || null,
      userData.vehicleBrand || null,
      userData.vehicleModel || null,
      userData.vehiclePlate || null,
      // Expeditors auto-approved; drivers require moderation
      userData.role === 'expeditor' ? 'approved' : 'pending_review',
      userData.createdAt
    ]
  );
  return mapUser(rows[0]);
}

async function updateUserProfile(id, data) {
  const { rows } = await pool.query(
    `UPDATE users SET
       full_name             = COALESCE($1, full_name),
       phone                 = COALESCE($2, phone),
       organization          = COALESCE($3, organization),
       inn                   = COALESCE($4, inn),
       driver_license_number = COALESCE($5, driver_license_number),
       driver_license_expiry = COALESCE($6, driver_license_expiry),
       vehicle_brand         = COALESCE($7, vehicle_brand),
       vehicle_model         = COALESCE($8, vehicle_model),
       vehicle_plate         = COALESCE($9, vehicle_plate)
     WHERE id = $10
     RETURNING *`,
    [
      data.fullName ?? null,
      data.phone ?? null,
      data.organization ?? null,
      data.inn ?? null,
      data.driverLicenseNumber ?? null,
      data.driverLicenseExpiry ?? null,
      data.vehicleBrand ?? null,
      data.vehicleModel ?? null,
      data.vehiclePlate ?? null,
      id
    ]
  );
  return rows[0] ? mapUser(rows[0]) : null;
}

// ─── Moderation ───────────────────────────────────────────────────────────────

async function getDriversPendingReview() {
  const { rows } = await pool.query(
    `SELECT * FROM users WHERE role = 'driver' ORDER BY created_at DESC`
  );
  return rows.map(mapUser);
}

async function approveDriver(id) {
  const { rows } = await pool.query(
    `UPDATE users SET profile_status = 'approved', profile_rejection_reason = NULL
     WHERE id = $1 AND role = 'driver' RETURNING *`,
    [id]
  );
  return rows[0] ? mapUser(rows[0]) : null;
}

async function rejectDriver(id, reason) {
  const { rows } = await pool.query(
    `UPDATE users SET profile_status = 'rejected', profile_rejection_reason = $1
     WHERE id = $2 AND role = 'driver' RETURNING *`,
    [reason || null, id]
  );
  return rows[0] ? mapUser(rows[0]) : null;
}

// ─── Shipments ────────────────────────────────────────────────────────────────

async function getAllShipments(userId = null) {
  const query = userId
    ? 'SELECT * FROM shipments WHERE user_id = $1 ORDER BY created_at DESC'
    : 'SELECT * FROM shipments ORDER BY created_at DESC';
  const params = userId ? [userId] : [];
  const { rows } = await pool.query(query, params);
  return rows.map(mapShipment);
}

async function getShipmentById(id, userId = null) {
  const query = userId
    ? 'SELECT * FROM shipments WHERE id = $1 AND user_id = $2'
    : 'SELECT * FROM shipments WHERE id = $1';
  const params = userId ? [id, userId] : [id];
  const { rows } = await pool.query(query, params);
  return rows[0] ? mapShipment(rows[0]) : null;
}

async function getAvailableShipments() {
  const { rows } = await pool.query(
    `SELECT * FROM shipments
     WHERE is_published = true
       AND status = 'published'
       AND assigned_driver_id IS NULL
     ORDER BY start_date ASC`
  );
  return rows.map(mapShipment);
}

async function getDriverShipments(driverId) {
  const { rows } = await pool.query(
    `SELECT * FROM shipments
     WHERE assigned_driver_id = $1
     ORDER BY start_date DESC`,
    [driverId]
  );
  return rows.map(mapShipment);
}

async function createShipment(data) {
  const { rows } = await pool.query(
    `INSERT INTO shipments
       (id, user_id, route_from, route_to, distance, price, status,
        cargo_type, client, driver, vehicle, start_date, end_date,
        estimated_duration_hours, is_published, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
     RETURNING *`,
    [
      data.id,
      data.userId,
      data.route?.from,
      data.route?.to,
      data.route?.distance ?? null,
      data.price ?? null,
      data.status || 'pending',
      data.cargoType ?? null,
      data.client ?? null,
      data.driver ?? null,
      data.vehicle ?? null,
      data.startDate ?? null,
      data.endDate ?? null,
      data.estimatedDurationHours ?? 1.0,
      false,
      data.createdAt ?? new Date().toISOString()
    ]
  );
  return mapShipment(rows[0]);
}

async function updateShipment(id, updateData, userId = null) {
  const existing = await getShipmentById(id, userId);
  if (!existing) return null;

  const merged = { ...existing };

  if (updateData.route) merged.route = { ...existing.route, ...updateData.route };
  if (updateData.status !== undefined) merged.status = updateData.status;
  if (updateData.cargoType !== undefined) merged.cargoType = updateData.cargoType;
  if (updateData.client !== undefined) merged.client = updateData.client;
  if (updateData.driver !== undefined) merged.driver = updateData.driver;
  if (updateData.vehicle !== undefined) merged.vehicle = updateData.vehicle;
  if (updateData.price !== undefined) merged.price = updateData.price;
  if (updateData.startDate !== undefined) merged.startDate = updateData.startDate;
  if (updateData.endDate !== undefined) merged.endDate = updateData.endDate;
  if (updateData.estimatedDurationHours !== undefined) merged.estimatedDurationHours = updateData.estimatedDurationHours;

  const { rows } = await pool.query(
    `UPDATE shipments SET
       route_from               = $1,
       route_to                 = $2,
       distance                 = $3,
       price                    = $4,
       status                   = $5,
       cargo_type               = $6,
       client                   = $7,
       driver                   = $8,
       vehicle                  = $9,
       start_date               = $10,
       end_date                 = $11,
       estimated_duration_hours = $12
     WHERE id = $13
     RETURNING *`,
    [
      merged.route?.from,
      merged.route?.to,
      merged.route?.distance ?? null,
      merged.price ?? null,
      merged.status,
      merged.cargoType ?? null,
      merged.client ?? null,
      merged.driver ?? null,
      merged.vehicle ?? null,
      merged.startDate ?? null,
      merged.endDate ?? null,
      merged.estimatedDurationHours ?? 1.0,
      id
    ]
  );
  return mapShipment(rows[0]);
}

async function publishShipment(id, userId) {
  const { rows } = await pool.query(
    `UPDATE shipments
     SET is_published = true, status = 'published'
     WHERE id = $1 AND user_id = $2 AND status = 'pending'
     RETURNING *`,
    [id, userId]
  );
  return rows[0] ? mapShipment(rows[0]) : null;
}

async function unpublishShipment(id, userId) {
  const { rows } = await pool.query(
    `UPDATE shipments
     SET is_published = false, status = 'pending'
     WHERE id = $1 AND user_id = $2 AND status = 'published' AND assigned_driver_id IS NULL
     RETURNING *`,
    [id, userId]
  );
  return rows[0] ? mapShipment(rows[0]) : null;
}

async function deleteShipment(id, userId = null) {
  const query = userId
    ? 'DELETE FROM shipments WHERE id = $1 AND user_id = $2 RETURNING id'
    : 'DELETE FROM shipments WHERE id = $1 RETURNING id';
  const params = userId ? [id, userId] : [id];
  const { rowCount } = await pool.query(query, params);
  return rowCount > 0;
}

async function filterShipments(filters, userId = null) {
  const conditions = [];
  const params = [];

  if (userId) {
    params.push(userId);
    conditions.push(`user_id = $${params.length}`);
  }
  if (filters.startDate) {
    params.push(filters.startDate);
    conditions.push(`start_date >= $${params.length}`);
  }
  if (filters.endDate) {
    params.push(filters.endDate);
    conditions.push(`COALESCE(end_date, start_date) <= $${params.length}`);
  }
  if (filters.from) {
    params.push(`%${filters.from}%`);
    conditions.push(`route_from ILIKE $${params.length}`);
  }
  if (filters.to) {
    params.push(`%${filters.to}%`);
    conditions.push(`route_to ILIKE $${params.length}`);
  }
  if (filters.status && filters.status.length > 0) {
    const statusList = Array.isArray(filters.status) ? filters.status : [filters.status];
    params.push(statusList);
    conditions.push(`status = ANY($${params.length})`);
  }
  if (filters.cargoType) {
    params.push(`%${filters.cargoType}%`);
    conditions.push(`cargo_type ILIKE $${params.length}`);
  }
  if (filters.client) {
    params.push(`%${filters.client}%`);
    conditions.push(`client ILIKE $${params.length}`);
  }
  if (filters.driver) {
    params.push(`%${filters.driver}%`);
    conditions.push(`driver ILIKE $${params.length}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await pool.query(
    `SELECT * FROM shipments ${where} ORDER BY created_at DESC`,
    params
  );
  return rows.map(mapShipment);
}

// ─── Take Requests ────────────────────────────────────────────────────────────

async function createTakeRequest(shipmentId, driverId) {
  const { rows } = await pool.query(
    `INSERT INTO take_requests (id, shipment_id, driver_id, status, created_at, updated_at)
     VALUES (uuid_generate_v4(), $1, $2, 'pending', NOW(), NOW())
     RETURNING *`,
    [shipmentId, driverId]
  );
  return mapTakeRequest(rows[0]);
}

async function getTakeRequestsForShipment(shipmentId) {
  const { rows } = await pool.query(
    `SELECT tr.*, u.full_name, u.phone, u.vehicle_brand, u.vehicle_model, u.vehicle_plate
     FROM take_requests tr
     JOIN users u ON u.id = tr.driver_id
     WHERE tr.shipment_id = $1
     ORDER BY tr.created_at ASC`,
    [shipmentId]
  );
  return rows.map(mapTakeRequestWithDriver);
}

async function getDriverTakeRequests(driverId) {
  const { rows } = await pool.query(
    `SELECT tr.*, s.route_from, s.route_to, s.price, s.start_date, s.status as shipment_status
     FROM take_requests tr
     JOIN shipments s ON s.id = tr.shipment_id
     WHERE tr.driver_id = $1
     ORDER BY tr.created_at DESC`,
    [driverId]
  );
  return rows;
}

async function getTakeRequestByIds(shipmentId, requestId) {
  const { rows } = await pool.query(
    `SELECT * FROM take_requests WHERE id = $1 AND shipment_id = $2`,
    [requestId, shipmentId]
  );
  return rows[0] ? mapTakeRequest(rows[0]) : null;
}

async function getDriverActiveDailyHours(driverId, dateStr) {
  // Sum estimated_duration_hours of approved requests for this driver on the given calendar date
  const { rows } = await pool.query(
    `SELECT COALESCE(SUM(s.estimated_duration_hours), 0) AS total_hours
     FROM take_requests tr
     JOIN shipments s ON s.id = tr.shipment_id
     WHERE tr.driver_id = $1
       AND tr.status = 'approved'
       AND s.status NOT IN ('delivered', 'cancelled')
       AND DATE(s.start_date) = $2::date`,
    [driverId, dateStr]
  );
  return parseFloat(rows[0].total_hours);
}

async function approveTakeRequest(shipmentId, requestId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Mark this request as approved
    const { rows: reqRows } = await client.query(
      `UPDATE take_requests SET status = 'approved', updated_at = NOW()
       WHERE id = $1 AND shipment_id = $2 AND status = 'pending'
       RETURNING *`,
      [requestId, shipmentId]
    );
    if (reqRows.length === 0) {
      await client.query('ROLLBACK');
      return null;
    }
    const request = reqRows[0];

    // Reject all other pending requests for this shipment
    await client.query(
      `UPDATE take_requests SET status = 'rejected', updated_at = NOW()
       WHERE shipment_id = $1 AND id != $2 AND status = 'pending'`,
      [shipmentId, requestId]
    );

    // Assign driver to shipment and update status
    const driverRow = await client.query(
      `SELECT full_name, vehicle_brand, vehicle_model, vehicle_plate FROM users WHERE id = $1`,
      [request.driver_id]
    );
    const driver = driverRow.rows[0];
    const driverName = driver?.full_name || null;
    const vehicle = driver
      ? [driver.vehicle_brand, driver.vehicle_model, driver.vehicle_plate].filter(Boolean).join(' ')
      : null;

    const { rows: shipRows } = await client.query(
      `UPDATE shipments
       SET assigned_driver_id = $1, status = 'assigned',
           is_published = false, driver = $2, vehicle = $3
       WHERE id = $4
       RETURNING *`,
      [request.driver_id, driverName, vehicle, shipmentId]
    );

    await client.query('COMMIT');
    return {
      request: mapTakeRequest(request),
      shipment: mapShipment(shipRows[0])
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function rejectTakeRequest(shipmentId, requestId) {
  const { rows } = await pool.query(
    `UPDATE take_requests SET status = 'rejected', updated_at = NOW()
     WHERE id = $1 AND shipment_id = $2 AND status = 'pending'
     RETURNING *`,
    [requestId, shipmentId]
  );
  return rows[0] ? mapTakeRequest(rows[0]) : null;
}

// ─── Cancellation Requests ────────────────────────────────────────────────────

async function createCancellationRequest(shipmentId, driverId, comment) {
  const { rows } = await pool.query(
    `INSERT INTO cancellation_requests (id, shipment_id, driver_id, comment, status, created_at, updated_at)
     VALUES (uuid_generate_v4(), $1, $2, $3, 'pending', NOW(), NOW())
     RETURNING *`,
    [shipmentId, driverId, comment]
  );
  return mapCancellationRequest(rows[0]);
}

async function getCancellationRequests(filters = {}) {
  const conditions = [];
  const params = [];
  if (filters.shipmentId) {
    params.push(filters.shipmentId);
    conditions.push(`cr.shipment_id = $${params.length}`);
  }
  if (filters.status) {
    params.push(filters.status);
    conditions.push(`cr.status = $${params.length}`);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await pool.query(
    `SELECT cr.*, u.full_name as driver_name,
            s.route_from, s.route_to
     FROM cancellation_requests cr
     JOIN users u ON u.id = cr.driver_id
     JOIN shipments s ON s.id = cr.shipment_id
     ${where}
     ORDER BY cr.created_at DESC`,
    params
  );
  return rows.map(r => ({
    ...mapCancellationRequest(r),
    driverName: r.driver_name,
    routeFrom: r.route_from,
    routeTo: r.route_to
  }));
}

async function approveCancellationRequest(requestId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: reqRows } = await client.query(
      `UPDATE cancellation_requests SET status = 'approved', updated_at = NOW()
       WHERE id = $1 AND status = 'pending'
       RETURNING *`,
      [requestId]
    );
    if (reqRows.length === 0) {
      await client.query('ROLLBACK');
      return null;
    }
    const req = reqRows[0];

    // Cancel the shipment and free driver slot
    const { rows: shipRows } = await client.query(
      `UPDATE shipments
       SET status = 'cancelled', assigned_driver_id = NULL, is_published = false
       WHERE id = $1
       RETURNING *`,
      [req.shipment_id]
    );

    await client.query('COMMIT');
    return {
      request: mapCancellationRequest(req),
      shipment: mapShipment(shipRows[0])
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function rejectCancellationRequest(requestId) {
  const { rows } = await pool.query(
    `UPDATE cancellation_requests SET status = 'rejected', updated_at = NOW()
     WHERE id = $1 AND status = 'pending'
     RETURNING *`,
    [requestId]
  );
  return rows[0] ? mapCancellationRequest(rows[0]) : null;
}

// ─── Mappers ──────────────────────────────────────────────────────────────────

function mapUser(row) {
  return {
    id: row.id,
    email: row.email,
    password: row.password,
    role: row.role || 'expeditor',
    fullName: row.full_name || null,
    phone: row.phone || null,
    organization: row.organization || null,
    inn: row.inn || null,
    driverLicenseNumber: row.driver_license_number || null,
    driverLicenseExpiry: row.driver_license_expiry || null,
    vehicleBrand: row.vehicle_brand || null,
    vehicleModel: row.vehicle_model || null,
    vehiclePlate: row.vehicle_plate || null,
    profileStatus: row.profile_status || 'pending_review',
    profileRejectionReason: row.profile_rejection_reason || null,
    createdAt: row.created_at
  };
}

function mapShipment(row) {
  return {
    id: row.id,
    userId: row.user_id,
    route: {
      from: row.route_from,
      to: row.route_to,
      ...(row.distance != null ? { distance: parseFloat(row.distance) } : {})
    },
    price: row.price != null ? parseFloat(row.price) : null,
    status: row.status,
    cargoType: row.cargo_type,
    client: row.client,
    driver: row.driver,
    vehicle: row.vehicle,
    startDate: row.start_date,
    endDate: row.end_date,
    estimatedDurationHours: row.estimated_duration_hours != null
      ? parseFloat(row.estimated_duration_hours)
      : 1.0,
    isPublished: row.is_published,
    assignedDriverId: row.assigned_driver_id || null,
    createdAt: row.created_at
  };
}

function mapTakeRequest(row) {
  return {
    id: row.id,
    shipmentId: row.shipment_id,
    driverId: row.driver_id,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapTakeRequestWithDriver(row) {
  return {
    ...mapTakeRequest(row),
    driver: {
      fullName: row.full_name,
      phone: row.phone,
      vehicleBrand: row.vehicle_brand,
      vehicleModel: row.vehicle_model,
      vehiclePlate: row.vehicle_plate
    }
  };
}

function mapCancellationRequest(row) {
  return {
    id: row.id,
    shipmentId: row.shipment_id,
    driverId: row.driver_id,
    comment: row.comment,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

module.exports = {
  getUserById,
  getUserByEmail,
  createUser,
  updateUserProfile,
  getDriversPendingReview,
  approveDriver,
  rejectDriver,
  getAllShipments,
  getShipmentById,
  getAvailableShipments,
  getDriverShipments,
  createShipment,
  updateShipment,
  publishShipment,
  unpublishShipment,
  deleteShipment,
  filterShipments,
  createTakeRequest,
  getTakeRequestsForShipment,
  getDriverTakeRequests,
  getTakeRequestByIds,
  getDriverActiveDailyHours,
  approveTakeRequest,
  rejectTakeRequest,
  createCancellationRequest,
  getCancellationRequests,
  approveCancellationRequest,
  rejectCancellationRequest
};
