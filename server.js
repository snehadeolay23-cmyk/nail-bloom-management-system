import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const DIST_DIR = path.join(__dirname, 'frontend', 'dist', 'frontend', 'browser');

const VALID_STATUSES = new Set(['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']);
const NON_BLOCKING_STATUSES = new Set(['CANCELLED', 'COMPLETED']);
const VALID_DAYS = new Set([
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
]);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// MOCKED — in-memory store replacing PostgreSQL from nail-bloom-api
const customers = new Map();
const services = new Map();
const staffMembers = new Map();
const availabilities = new Map();
const appointments = new Map();

function seedData() {
  const c1 = '258e54cf-8ae3-42ee-9d6a-7ac192db7ad0';
  const c2 = '7d1c3e2b-9f41-4a56-8b10-1a2b3c4d5e02';
  const c3 = '8e2d4f3c-1a52-4b67-9c21-2b3c4d5e6f03';
  const c4 = '9f3e5a4d-2b63-4c78-ad32-3c4d5e6f7a04';
  const c5 = 'af4f6b5e-3c74-4d89-be43-4d5e6f7a8b05';

  [
    { id: c1, fullName: 'Priya Sharma', email: 'priya.s@email.com', phone: '+91 98765 43210' },
    { id: c2, fullName: 'Aanya Mehta', email: 'aanya.m@email.com', phone: '+91 98765 10234' },
    { id: c3, fullName: 'Ishita Kapoor', email: 'ishita.k@email.com', phone: '+91 98123 45678' },
    { id: c4, fullName: 'Mira Patel', email: 'mira.p@email.com', phone: '+91 99001 22334' },
    { id: c5, fullName: 'Tara Khanna', email: 'tara.k@email.com', phone: '+91 99887 66554' },
  ].forEach((c) => customers.set(c.id, c));

  const s1 = '9e4014b7-0495-45d3-bc03-3ca8d45f77b3';
  const s2 = '1a5125c8-15a6-46e4-cd14-4db9e56a88c4';
  const s3 = '2b6236d9-26b7-47f5-de25-5ecaf67b99d5';
  const s4 = '3c7347ea-37c8-4806-ef36-6fdb078caa06';
  const s5 = '4d8458fb-48d9-4917-f047-7gec189dbb07'.replace('g', 'a');

  [
    { id: s1, name: 'Plain Gel Polish', description: 'Long-wear glossy gel polish', durationMinutes: 45, price: 850, active: true },
    { id: s2, name: 'Gel Polish with Nail Art', description: 'Gel polish with custom nail art', durationMinutes: 75, price: 1200, active: true },
    { id: s3, name: 'Soft Gel Nail Extensions', description: 'Lightweight soft gel tip extensions', durationMinutes: 90, price: 2500, active: true },
    { id: s4, name: 'Poly Gel Nails', description: 'Sculpted poly gel nail overlay', durationMinutes: 90, price: 2200, active: true },
    { id: s5, name: 'Temporary Nail Extensions', description: 'Custom press-on nail extensions', durationMinutes: 60, price: 1800, active: true },
  ].forEach((s) => services.set(s.id, s));

  const st1 = 'a5b11171-c5c2-48f4-96df-4de6e96c7c25';
  const st2 = 'b6c22282-d6d3-4905-a7e0-5ef7fa7d8d36';
  const st3 = 'c7d33393-e7e4-4a16-b8f1-6fa80b8e9e47';

  [
    { id: st1, fullName: 'Sneha Deolay', email: 'sneha@nailbloom.in', phone: '+91 98000 11111', active: true },
    { id: st2, fullName: 'Riya Verma', email: 'riya@nailbloom.in', phone: '+91 98000 22222', active: true },
    { id: st3, fullName: 'Anika Nair', email: 'anika@nailbloom.in', phone: '+91 98000 33333', active: true },
  ].forEach((st) => staffMembers.set(st.id, st));

  for (const staffId of [st1, st2, st3]) {
    for (const dayOfWeek of ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']) {
      const id = crypto.randomUUID();
      availabilities.set(id, {
        id,
        staffId,
        dayOfWeek,
        startTime: '09:00:00',
        endTime: '19:00:00',
      });
    }
  }

  const now = new Date();
  const baseDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 14, 30, 0);
  const startAt1 = baseDate.toISOString();
  const endAt1 = new Date(baseDate.getTime() + 75 * 60_000).toISOString();
  const ap1 = crypto.randomUUID();
  appointments.set(ap1, {
    id: ap1,
    customerId: c1,
    serviceId: s2,
    staffId: st1,
    startAt: startAt1,
    endAt: endAt1,
    status: 'CONFIRMED',
    notes: 'Soft pink floral design',
  });
}

seedData();

function apiError(res, status, error, message, fieldErrors = null) {
  return res.status(status).json({
    timestamp: new Date().toISOString(),
    status,
    error,
    message,
    fieldErrors,
  });
}

function normalizeEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function validateCustomerPayload(body) {
  const fieldErrors = {};
  if (!body?.fullName || typeof body.fullName !== 'string' || !body.fullName.trim()) {
    fieldErrors.fullName = 'must not be blank';
  }
  const email = normalizeEmail(body?.email);
  if (!email || !EMAIL_REGEX.test(email)) {
    fieldErrors.email = 'must be a well-formed email address';
  }
  if (!body?.phone || typeof body.phone !== 'string' || !body.phone.trim()) {
    fieldErrors.phone = 'must not be blank';
  }
  return Object.keys(fieldErrors).length ? fieldErrors : null;
}

function validateServicePayload(body) {
  const fieldErrors = {};
  if (!body?.name || typeof body.name !== 'string' || !body.name.trim()) {
    fieldErrors.name = 'must not be blank';
  }
  if (typeof body?.durationMinutes !== 'number' || body.durationMinutes <= 0) {
    fieldErrors.durationMinutes = 'must be greater than 0';
  }
  if (typeof body?.price !== 'number' || body.price < 0) {
    fieldErrors.price = 'must be greater than or equal to 0';
  }
  return Object.keys(fieldErrors).length ? fieldErrors : null;
}

function validateStaffPayload(body) {
  return validateCustomerPayload(body);
}

function toAppointmentResponse(appt) {
  const customer = customers.get(appt.customerId);
  const service = services.get(appt.serviceId);
  const staff = staffMembers.get(appt.staffId);
  return {
    id: appt.id,
    customerId: appt.customerId,
    customerName: customer?.fullName ?? 'Unknown Customer',
    serviceId: appt.serviceId,
    serviceName: service?.name ?? 'Unknown Service',
    staffId: appt.staffId,
    staffName: staff?.fullName ?? 'Unknown Staff',
    startAt: appt.startAt,
    endAt: appt.endAt,
    status: appt.status,
    notes: appt.notes ?? null,
  };
}

const app = express();
app.use(express.json());

// Health endpoints
app.get(['/api/health', '/actuator/health'], (_req, res) => {
  res.json({ status: 'UP' });
});

// Customers
app.get('/api/customers', (_req, res) => {
  res.json(Array.from(customers.values()));
});

app.get('/api/customers/:id', (req, res) => {
  const customer = customers.get(req.params.id);
  if (!customer) return apiError(res, 404, 'Not Found', `Customer not found: ${req.params.id}`);
  return res.json(customer);
});

app.post('/api/customers', (req, res) => {
  const fieldErrors = validateCustomerPayload(req.body);
  if (fieldErrors) return apiError(res, 400, 'Bad Request', 'Request validation failed', fieldErrors);
  const email = normalizeEmail(req.body.email);
  for (const existing of customers.values()) {
    if (existing.email === email) {
      return apiError(res, 409, 'Conflict', `Customer email already exists: ${email}`);
    }
  }
  const customer = {
    id: crypto.randomUUID(),
    fullName: req.body.fullName.trim(),
    email,
    phone: req.body.phone.trim(),
  };
  customers.set(customer.id, customer);
  return res.status(201).json(customer);
});

app.put('/api/customers/:id', (req, res) => {
  const existing = customers.get(req.params.id);
  if (!existing) return apiError(res, 404, 'Not Found', `Customer not found: ${req.params.id}`);
  const fieldErrors = validateCustomerPayload(req.body);
  if (fieldErrors) return apiError(res, 400, 'Bad Request', 'Request validation failed', fieldErrors);
  const email = normalizeEmail(req.body.email);
  for (const other of customers.values()) {
    if (other.id !== existing.id && other.email === email) {
      return apiError(res, 409, 'Conflict', `Customer email already exists: ${email}`);
    }
  }
  const updated = {
    id: existing.id,
    fullName: req.body.fullName.trim(),
    email,
    phone: req.body.phone.trim(),
  };
  customers.set(updated.id, updated);
  return res.json(updated);
});

app.delete('/api/customers/:id', (req, res) => {
  if (!customers.has(req.params.id)) {
    return apiError(res, 404, 'Not Found', `Customer not found: ${req.params.id}`);
  }
  for (const appt of appointments.values()) {
    if (appt.customerId === req.params.id) {
      return apiError(res, 409, 'Conflict', 'Customer is referenced by an appointment');
    }
  }
  customers.delete(req.params.id);
  return res.status(204).send();
});

// Services
app.get('/api/services', (_req, res) => {
  res.json(Array.from(services.values()));
});

app.get('/api/services/:id', (req, res) => {
  const service = services.get(req.params.id);
  if (!service) return apiError(res, 404, 'Not Found', `Service not found: ${req.params.id}`);
  return res.json(service);
});

app.post('/api/services', (req, res) => {
  const fieldErrors = validateServicePayload(req.body);
  if (fieldErrors) return apiError(res, 400, 'Bad Request', 'Request validation failed', fieldErrors);
  const name = req.body.name.trim();
  for (const existing of services.values()) {
    if (existing.name.toLowerCase() === name.toLowerCase()) {
      return apiError(res, 409, 'Conflict', `Service name already exists: ${name}`);
    }
  }
  const service = {
    id: crypto.randomUUID(),
    name,
    description: req.body.description ?? '',
    durationMinutes: req.body.durationMinutes,
    price: req.body.price,
    active: req.body.active ?? true,
  };
  services.set(service.id, service);
  return res.status(201).json(service);
});

app.put('/api/services/:id', (req, res) => {
  const existing = services.get(req.params.id);
  if (!existing) return apiError(res, 404, 'Not Found', `Service not found: ${req.params.id}`);
  const fieldErrors = validateServicePayload(req.body);
  if (fieldErrors) return apiError(res, 400, 'Bad Request', 'Request validation failed', fieldErrors);
  const name = req.body.name.trim();
  for (const other of services.values()) {
    if (other.id !== existing.id && other.name.toLowerCase() === name.toLowerCase()) {
      return apiError(res, 409, 'Conflict', `Service name already exists: ${name}`);
    }
  }
  const updated = {
    id: existing.id,
    name,
    description: req.body.description ?? '',
    durationMinutes: req.body.durationMinutes,
    price: req.body.price,
    active: req.body.active ?? true,
  };
  services.set(updated.id, updated);
  return res.json(updated);
});

app.delete('/api/services/:id', (req, res) => {
  if (!services.has(req.params.id)) {
    return apiError(res, 404, 'Not Found', `Service not found: ${req.params.id}`);
  }
  services.delete(req.params.id);
  return res.status(204).send();
});

// Staff
app.get('/api/staff', (_req, res) => {
  res.json(Array.from(staffMembers.values()));
});

app.get('/api/staff/:id', (req, res) => {
  const staff = staffMembers.get(req.params.id);
  if (!staff) return apiError(res, 404, 'Not Found', `Staff member not found: ${req.params.id}`);
  return res.json(staff);
});

app.post('/api/staff', (req, res) => {
  const fieldErrors = validateStaffPayload(req.body);
  if (fieldErrors) return apiError(res, 400, 'Bad Request', 'Request validation failed', fieldErrors);
  const email = normalizeEmail(req.body.email);
  for (const existing of staffMembers.values()) {
    if (existing.email === email) {
      return apiError(res, 409, 'Conflict', `Staff email already exists: ${email}`);
    }
  }
  const staff = {
    id: crypto.randomUUID(),
    fullName: req.body.fullName.trim(),
    email,
    phone: req.body.phone.trim(),
    active: req.body.active ?? true,
  };
  staffMembers.set(staff.id, staff);
  return res.status(201).json(staff);
});

app.put('/api/staff/:id', (req, res) => {
  const existing = staffMembers.get(req.params.id);
  if (!existing) return apiError(res, 404, 'Not Found', `Staff member not found: ${req.params.id}`);
  const fieldErrors = validateStaffPayload(req.body);
  if (fieldErrors) return apiError(res, 400, 'Bad Request', 'Request validation failed', fieldErrors);
  const email = normalizeEmail(req.body.email);
  for (const other of staffMembers.values()) {
    if (other.id !== existing.id && other.email === email) {
      return apiError(res, 409, 'Conflict', `Staff email already exists: ${email}`);
    }
  }
  const updated = {
    id: existing.id,
    fullName: req.body.fullName.trim(),
    email,
    phone: req.body.phone.trim(),
    active: req.body.active ?? true,
  };
  staffMembers.set(updated.id, updated);
  return res.json(updated);
});

app.delete('/api/staff/:id', (req, res) => {
  if (!staffMembers.has(req.params.id)) {
    return apiError(res, 404, 'Not Found', `Staff member not found: ${req.params.id}`);
  }
  staffMembers.delete(req.params.id);
  return res.status(204).send();
});

// Availability
app.get('/api/availability', (req, res) => {
  const { staffId } = req.query;
  let items = Array.from(availabilities.values());
  if (typeof staffId === 'string' && staffId) {
    items = items.filter((item) => item.staffId === staffId);
  }
  res.json(items);
});

app.get('/api/availability/:id', (req, res) => {
  const item = availabilities.get(req.params.id);
  if (!item) return apiError(res, 404, 'Not Found', `Availability not found: ${req.params.id}`);
  return res.json(item);
});

app.post('/api/availability', (req, res) => {
  const { staffId, dayOfWeek, startTime, endTime } = req.body ?? {};
  if (!staffId || !VALID_DAYS.has(dayOfWeek) || !startTime || !endTime) {
    return apiError(res, 400, 'Bad Request', 'staffId, dayOfWeek, startTime, and endTime are required');
  }
  const staff = staffMembers.get(staffId);
  if (!staff) return apiError(res, 404, 'Not Found', `Staff member not found: ${staffId}`);
  if (!staff.active) return apiError(res, 400, 'Bad Request', 'Inactive staff cannot receive availability');
  if (startTime >= endTime) {
    return apiError(res, 400, 'Bad Request', 'startTime must be earlier than endTime');
  }
  for (const w of availabilities.values()) {
    if (w.staffId === staffId && w.dayOfWeek === dayOfWeek && startTime < w.endTime && endTime > w.startTime) {
      return apiError(res, 409, 'Conflict', 'Availability window overlaps an existing window');
    }
  }
  const item = { id: crypto.randomUUID(), staffId, dayOfWeek, startTime, endTime };
  availabilities.set(item.id, item);
  return res.status(201).json(item);
});

app.put('/api/availability/:id', (req, res) => {
  const existing = availabilities.get(req.params.id);
  if (!existing) return apiError(res, 404, 'Not Found', `Availability not found: ${req.params.id}`);
  const { staffId, dayOfWeek, startTime, endTime } = req.body ?? {};
  if (!staffId || !VALID_DAYS.has(dayOfWeek) || !startTime || !endTime) {
    return apiError(res, 400, 'Bad Request', 'staffId, dayOfWeek, startTime, and endTime are required');
  }
  if (startTime >= endTime) {
    return apiError(res, 400, 'Bad Request', 'startTime must be earlier than endTime');
  }
  for (const w of availabilities.values()) {
    if (w.id !== existing.id && w.staffId === staffId && w.dayOfWeek === dayOfWeek && startTime < w.endTime && endTime > w.startTime) {
      return apiError(res, 409, 'Conflict', 'Availability window overlaps an existing window');
    }
  }
  const updated = { id: existing.id, staffId, dayOfWeek, startTime, endTime };
  availabilities.set(updated.id, updated);
  return res.json(updated);
});

app.delete('/api/availability/:id', (req, res) => {
  if (!availabilities.has(req.params.id)) {
    return apiError(res, 404, 'Not Found', `Availability not found: ${req.params.id}`);
  }
  availabilities.delete(req.params.id);
  return res.status(204).send();
});

// Appointments
app.get('/api/appointments', (req, res) => {
  const { staffId } = req.query;
  let items = Array.from(appointments.values());
  if (typeof staffId === 'string' && staffId) {
    items = items.filter((item) => item.staffId === staffId);
  }
  items.sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());
  res.json(items.map(toAppointmentResponse));
});

app.get('/api/appointments/:id', (req, res) => {
  const appt = appointments.get(req.params.id);
  if (!appt) return apiError(res, 404, 'Not Found', `Appointment not found: ${req.params.id}`);
  return res.json(toAppointmentResponse(appt));
});

function hasOverlap(staffId, startMs, endMs, excludedId = null) {
  for (const appt of appointments.values()) {
    if (appt.id === excludedId) continue;
    if (appt.staffId !== staffId) continue;
    if (NON_BLOCKING_STATUSES.has(appt.status)) continue;
    const otherStart = new Date(appt.startAt).getTime();
    const otherEnd = new Date(appt.endAt).getTime();
    if (startMs < otherEnd && endMs > otherStart) return true;
  }
  return false;
}

app.post('/api/appointments', (req, res) => {
  const { customerId, serviceId, staffId, startAt, status = 'PENDING', notes = null } = req.body ?? {};
  if (!customerId || !serviceId || !staffId || !startAt) {
    return apiError(res, 400, 'Bad Request', 'customerId, serviceId, staffId, and startAt are required');
  }
  if (!VALID_STATUSES.has(status)) {
    return apiError(res, 400, 'Bad Request', `Invalid appointment status: ${status}`);
  }
  const staff = staffMembers.get(staffId);
  if (!staff) return apiError(res, 404, 'Not Found', `Staff member not found: ${staffId}`);
  if (!staff.active) return apiError(res, 400, 'Bad Request', 'Appointments cannot be assigned to inactive staff');
  const customer = customers.get(customerId);
  if (!customer) return apiError(res, 404, 'Not Found', `Customer not found: ${customerId}`);
  const service = services.get(serviceId);
  if (!service) return apiError(res, 404, 'Not Found', `Service not found: ${serviceId}`);
  if (!service.active) return apiError(res, 400, 'Bad Request', 'Inactive services cannot be booked');

  const startMs = Date.parse(startAt);
  if (Number.isNaN(startMs)) return apiError(res, 400, 'Bad Request', 'Invalid startAt timestamp');
  const endMs = startMs + service.durationMinutes * 60_000;
  if (!NON_BLOCKING_STATUSES.has(status) && hasOverlap(staffId, startMs, endMs)) {
    return apiError(res, 409, 'Conflict', 'The staff member already has an overlapping appointment');
  }

  const appt = {
    id: crypto.randomUUID(),
    customerId,
    serviceId,
    staffId,
    startAt: new Date(startMs).toISOString(),
    endAt: new Date(endMs).toISOString(),
    status,
    notes,
  };
  appointments.set(appt.id, appt);
  return res.status(201).json(toAppointmentResponse(appt));
});

app.put('/api/appointments/:id', (req, res) => {
  const existing = appointments.get(req.params.id);
  if (!existing) return apiError(res, 404, 'Not Found', `Appointment not found: ${req.params.id}`);
  const { customerId, serviceId, staffId, startAt, status = 'PENDING', notes = null } = req.body ?? {};
  if (!customerId || !serviceId || !staffId || !startAt) {
    return apiError(res, 400, 'Bad Request', 'customerId, serviceId, staffId, and startAt are required');
  }
  if (!VALID_STATUSES.has(status)) {
    return apiError(res, 400, 'Bad Request', `Invalid appointment status: ${status}`);
  }
  const staff = staffMembers.get(staffId);
  if (!staff) return apiError(res, 404, 'Not Found', `Staff member not found: ${staffId}`);
  const customer = customers.get(customerId);
  if (!customer) return apiError(res, 404, 'Not Found', `Customer not found: ${customerId}`);
  const service = services.get(serviceId);
  if (!service) return apiError(res, 404, 'Not Found', `Service not found: ${serviceId}`);

  const startMs = Date.parse(startAt);
  if (Number.isNaN(startMs)) return apiError(res, 400, 'Bad Request', 'Invalid startAt timestamp');
  const endMs = startMs + service.durationMinutes * 60_000;
  if (!NON_BLOCKING_STATUSES.has(status) && hasOverlap(staffId, startMs, endMs, existing.id)) {
    return apiError(res, 409, 'Conflict', 'The staff member already has an overlapping appointment');
  }

  const updated = {
    id: existing.id,
    customerId,
    serviceId,
    staffId,
    startAt: new Date(startMs).toISOString(),
    endAt: new Date(endMs).toISOString(),
    status,
    notes,
  };
  appointments.set(updated.id, updated);
  return res.json(toAppointmentResponse(updated));
});

app.patch('/api/appointments/:id/status', (req, res) => {
  const existing = appointments.get(req.params.id);
  if (!existing) return apiError(res, 404, 'Not Found', `Appointment not found: ${req.params.id}`);
  const { status } = req.body ?? {};
  if (!VALID_STATUSES.has(status)) {
    return apiError(res, 400, 'Bad Request', `Invalid appointment status: ${status}`);
  }
  if (!NON_BLOCKING_STATUSES.has(status)) {
    const startMs = new Date(existing.startAt).getTime();
    const endMs = new Date(existing.endAt).getTime();
    if (hasOverlap(existing.staffId, startMs, endMs, existing.id)) {
      return apiError(res, 409, 'Conflict', 'The staff member already has an overlapping appointment');
    }
  }
  const updated = { ...existing, status };
  appointments.set(updated.id, updated);
  return res.json(toAppointmentResponse(updated));
});

app.delete('/api/appointments/:id', (req, res) => {
  if (!appointments.has(req.params.id)) {
    return apiError(res, 404, 'Not Found', `Appointment not found: ${req.params.id}`);
  }
  appointments.delete(req.params.id);
  return res.status(204).send();
});

// Serve built Angular frontend
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/actuator/')) {
      return next();
    }
    return res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, HOST, () => {
  console.log(`Nail Bloom server listening on http://${HOST}:${PORT}`);
});
