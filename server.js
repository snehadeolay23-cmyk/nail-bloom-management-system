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

const VALID_STATUSES = new Set([
  'PENDING',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW',
]);
const NON_BLOCKING_STATUSES = new Set(['CANCELLED', 'COMPLETED', 'NO_SHOW']);
const VALID_PAYMENT_STATUSES = new Set(['PAID', 'PARTIAL', 'UNPAID']);
const VALID_PAYMENT_METHODS = new Set(['UPI', 'CARD', 'CASH', 'BANK_TRANSFER']);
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

// In-memory store preserving full REST API contracts in AI Studio runtime
const customers = new Map();
const services = new Map();
const staffMembers = new Map();
const availabilities = new Map();
const appointments = new Map();
const payments = new Map();

function isoAtOffset(dayOffset, hour, minute) {
  const now = new Date();
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset, hour, minute, 0, 0);
  return date.toISOString();
}

function seedData() {
  const c1 = '258e54cf-8ae3-42ee-9d6a-7ac192db7ad0';
  const c2 = '7d1c3e2b-9f41-4a56-8b10-1a2b3c4d5e02';
  const c3 = '8e2d4f3c-1a52-4b67-9c21-2b3c4d5e6f03';
  const c4 = '9f3e5a4d-2b63-4c78-ad32-3c4d5e6f7a04';
  const c5 = 'af4f6b5e-3c74-4d89-be43-4d5e6f7a8b05';
  const c6 = 'bf507c6f-4d85-4e9a-cf54-5e6f7a8b9c06';

  [
    {
      id: c1,
      fullName: 'Priya Sharma',
      email: 'priya.s@email.com',
      phone: '+91 98765 43210',
      preferredServices: ['Gel Polish with Nail Art', 'Plain Gel Polish'],
      notes: 'Prefers soft almond shape and sheer rosewater botanical designs.',
    },
    {
      id: c2,
      fullName: 'Aanya Mehta',
      email: 'aanya.m@email.com',
      phone: '+91 98765 10234',
      preferredServices: ['Soft Gel Nail Extensions'],
      notes: 'Sensitivity to strong acetone; use gentle soak-off wraps.',
    },
    {
      id: c3,
      fullName: 'Ishita Kapoor',
      email: 'ishita.k@email.com',
      phone: '+91 98123 45678',
      preferredServices: ['Plain Gel Polish'],
      notes: 'Regular 3-week maintenance client; prefers neutral espresso or mauve.',
    },
    {
      id: c4,
      fullName: 'Mira Patel',
      email: 'mira.p@email.com',
      phone: '+91 99001 22334',
      preferredServices: ['Poly Gel Nails'],
      notes: 'Short squoval with rosewood micro-French tip.',
    },
    {
      id: c5,
      fullName: 'Tara Khanna',
      email: 'tara.k@email.com',
      phone: '+91 99887 66554',
      preferredServices: ['Temporary Nail Extensions', 'Gel Polish with Nail Art'],
      notes: 'Books custom press-on sets before editorial shoots.',
    },
    {
      id: c6,
      fullName: 'Kavya Iyer',
      email: 'kavya.i@email.com',
      phone: '+91 98450 77889',
      preferredServices: ['Soft Gel Nail Extensions'],
      notes: 'Bridal trousseau trial scheduled for this month.',
    },
  ].forEach((c) => customers.set(c.id, c));

  const s1 = '9e4014b7-0495-45d3-bc03-3ca8d45f77b3';
  const s2 = '1a5125c8-15a6-46e4-cd14-4db9e56a88c4';
  const s3 = '2b6236d9-26b7-47f5-de25-5ecaf67b99d5';
  const s4 = '3c7347ea-37c8-4806-ef36-6fdb078caa06';
  const s5 = '4d8458fb-48d9-4917-f047-7aec189dbb07';

  [
    {
      id: s1,
      name: 'Plain Gel Polish',
      category: 'Gel Care',
      description: 'Russian-inspired cuticle refinement, strengthening base coat, and high-gloss single-tone gel.',
      durationMinutes: 45,
      price: 850,
      active: true,
      availability: 'Mon–Sat · 09:00–19:00',
      imageUrl: 'images/look_chrome_glazed_set_1796897063812.jpg',
    },
    {
      id: s2,
      name: 'Gel Polish with Nail Art',
      category: 'Artistry',
      description: 'Bespoke hand-painted botanical motifs, chrome accents, micro-French tips, or 24k gold leaf.',
      durationMinutes: 75,
      price: 1200,
      active: true,
      availability: 'Mon–Sat · 09:00–19:00',
      imageUrl: 'images/look_botanical_gel_art_1796897063102.jpg',
    },
    {
      id: s3,
      name: 'Soft Gel Nail Extensions',
      category: 'Extensions',
      description: 'Featherlight soak-off full-cover extensions sculpted to almond, oval, or squoval silhouettes.',
      durationMinutes: 90,
      price: 2500,
      active: true,
      availability: 'Mon–Sat · 09:00–19:00',
      imageUrl: 'images/look_soft_gel_extensions_1796897063111.jpg',
    },
    {
      id: s4,
      name: 'Poly Gel Nails',
      category: 'Sculpting',
      description: 'Durable hybrid overlay form-sculpted for crisp apex strength and natural wear.',
      durationMinutes: 90,
      price: 2200,
      active: true,
      availability: 'Mon–Sat · 09:00–19:00',
      imageUrl: 'images/look_poly_gel_french_1796897065793.jpg',
    },
    {
      id: s5,
      name: 'Temporary Nail Extensions',
      category: 'Couture Sets',
      description: 'Precision-measured reusable press-on couture sets tailored for events and travel.',
      durationMinutes: 60,
      price: 1800,
      active: true,
      availability: 'Tue–Sat · 10:00–18:00',
      imageUrl: 'images/look_bridal_pearl_set_1796897063574.jpg',
    },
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

  const seededAppointments = [
    {
      id: 'd1010001-1111-4000-8000-000000000001',
      customerId: c1,
      serviceId: s2,
      staffId: st1,
      startAt: isoAtOffset(0, 14, 30),
      status: 'IN_PROGRESS',
      notes: 'Rosewater botanical & 24k gold foil accent',
      paymentStatus: 'PARTIAL',
      paidAmount: 600,
      paymentMethod: 'UPI',
    },
    {
      id: 'd1010001-1111-4000-8000-000000000002',
      customerId: c2,
      serviceId: s3,
      staffId: st2,
      startAt: isoAtOffset(0, 16, 0),
      status: 'CONFIRMED',
      notes: 'Milky pearl glazed finish, tapered almond',
      paymentStatus: 'UNPAID',
      paidAmount: 0,
      paymentMethod: 'CARD',
    },
    {
      id: 'd1010001-1111-4000-8000-000000000003',
      customerId: c4,
      serviceId: s4,
      staffId: st3,
      startAt: isoAtOffset(0, 17, 30),
      status: 'PENDING',
      notes: 'Rosewood micro-French tips',
      paymentStatus: 'UNPAID',
      paidAmount: 0,
      paymentMethod: 'UPI',
    },
    {
      id: 'd1010001-1111-4000-8000-000000000004',
      customerId: c3,
      serviceId: s1,
      staffId: st1,
      startAt: isoAtOffset(0, 10, 30),
      status: 'COMPLETED',
      notes: 'Espresso & mauve glazed chrome overlay',
      paymentStatus: 'PAID',
      paidAmount: 850,
      paymentMethod: 'UPI',
    },
    {
      id: 'd1010001-1111-4000-8000-000000000005',
      customerId: c6,
      serviceId: s3,
      staffId: st1,
      startAt: isoAtOffset(1, 11, 30),
      status: 'CONFIRMED',
      notes: 'Champagne organza bridal trial with micro pearls',
      paymentStatus: 'PARTIAL',
      paidAmount: 1000,
      paymentMethod: 'BANK_TRANSFER',
    },
    {
      id: 'd1010001-1111-4000-8000-000000000006',
      customerId: c5,
      serviceId: s5,
      staffId: st3,
      startAt: isoAtOffset(2, 15, 0),
      status: 'CONFIRMED',
      notes: 'Custom sizing for travel press-on kit',
      paymentStatus: 'PAID',
      paidAmount: 1800,
      paymentMethod: 'CARD',
    },
    {
      id: 'd1010001-1111-4000-8000-000000000007',
      customerId: c1,
      serviceId: s2,
      staffId: st1,
      startAt: isoAtOffset(-3, 13, 0),
      status: 'COMPLETED',
      notes: 'Prior visit manicure & cuticle conditioning',
      paymentStatus: 'PAID',
      paidAmount: 1200,
      paymentMethod: 'UPI',
    },
    {
      id: 'd1010001-1111-4000-8000-000000000008',
      customerId: c2,
      serviceId: s4,
      staffId: st2,
      startAt: isoAtOffset(-6, 11, 0),
      status: 'COMPLETED',
      notes: 'Full poly gel sculpted set',
      paymentStatus: 'PAID',
      paidAmount: 2200,
      paymentMethod: 'CARD',
    },
    {
      id: 'd1010001-1111-4000-8000-000000000009',
      customerId: c4,
      serviceId: s1,
      staffId: st2,
      startAt: isoAtOffset(-9, 16, 30),
      status: 'CANCELLED',
      notes: 'Client rescheduled due to travel',
      paymentStatus: 'UNPAID',
      paidAmount: 0,
      paymentMethod: 'CASH',
    },
    {
      id: 'd1010001-1111-4000-8000-000000000010',
      customerId: c5,
      serviceId: s3,
      staffId: st1,
      startAt: isoAtOffset(-32, 14, 0),
      status: 'COMPLETED',
      notes: 'Previous month soft gel extensions',
      paymentStatus: 'PAID',
      paidAmount: 2500,
      paymentMethod: 'UPI',
    },
    {
      id: 'd1010001-1111-4000-8000-000000000011',
      customerId: c3,
      serviceId: s2,
      staffId: st3,
      startAt: isoAtOffset(-64, 15, 30),
      status: 'COMPLETED',
      notes: 'Floral nail art seasonal visit',
      paymentStatus: 'PAID',
      paidAmount: 1200,
      paymentMethod: 'CASH',
    },
    {
      id: 'd1010001-1111-4000-8000-000000000012',
      customerId: c6,
      serviceId: s1,
      staffId: st2,
      startAt: isoAtOffset(-12, 12, 0),
      status: 'NO_SHOW',
      notes: 'Missed afternoon slot without prior notice',
      paymentStatus: 'UNPAID',
      paidAmount: 0,
      paymentMethod: 'UPI',
    },
  ];

  for (const item of seededAppointments) {
    const svc = services.get(item.serviceId);
    const startMs = Date.parse(item.startAt);
    const endMs = startMs + (svc?.durationMinutes ?? 60) * 60_000;
    const appt = {
      id: item.id,
      customerId: item.customerId,
      serviceId: item.serviceId,
      staffId: item.staffId,
      startAt: new Date(startMs).toISOString(),
      endAt: new Date(endMs).toISOString(),
      status: item.status,
      notes: item.notes,
    };
    appointments.set(appt.id, appt);

    const totalAmount = svc?.price ?? 0;
    const paidAmount = Math.min(totalAmount, Math.max(0, item.paidAmount ?? 0));
    const paymentId = crypto.randomUUID();
    payments.set(paymentId, {
      id: paymentId,
      appointmentId: appt.id,
      customerId: appt.customerId,
      totalAmount,
      paidAmount,
      paymentMethod: item.paymentMethod,
      paymentStatus: item.paymentStatus,
      transactionDate: appt.startAt,
      notes: item.notes ?? '',
    });
  }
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

function findPaymentByAppointment(appointmentId) {
  for (const payment of payments.values()) {
    if (payment.appointmentId === appointmentId) return payment;
  }
  return null;
}

function toCustomerResponse(customer) {
  let appointmentCount = 0;
  let totalSpent = 0;
  let lastVisit = null;

  for (const appt of appointments.values()) {
    if (appt.customerId !== customer.id) continue;
    appointmentCount += 1;
    if (!lastVisit || new Date(appt.startAt).getTime() > new Date(lastVisit).getTime()) {
      lastVisit = appt.startAt;
    }
    const payment = findPaymentByAppointment(appt.id);
    if (payment) {
      totalSpent += Number(payment.paidAmount) || 0;
    }
  }

  return {
    id: customer.id,
    fullName: customer.fullName,
    email: customer.email,
    phone: customer.phone,
    preferredServices: Array.isArray(customer.preferredServices) ? customer.preferredServices : [],
    notes: customer.notes ?? '',
    appointmentCount,
    totalSpent,
    lastVisit,
  };
}

function toPaymentResponse(payment) {
  const customer = customers.get(payment.customerId);
  const appt = appointments.get(payment.appointmentId);
  const service = appt ? services.get(appt.serviceId) : null;
  const totalAmount = Number(payment.totalAmount) || 0;
  const paidAmount = Math.min(totalAmount, Math.max(0, Number(payment.paidAmount) || 0));
  const pendingAmount = Math.max(0, totalAmount - paidAmount);
  const computedStatus =
    paidAmount <= 0 ? 'UNPAID' : paidAmount >= totalAmount ? 'PAID' : 'PARTIAL';

  return {
    id: payment.id,
    appointmentId: payment.appointmentId,
    customerId: payment.customerId,
    customerName: customer?.fullName ?? 'Unknown Customer',
    serviceName: service?.name ?? 'Studio Service',
    totalAmount,
    paidAmount,
    pendingAmount,
    paymentMethod: payment.paymentMethod ?? 'UPI',
    paymentStatus: payment.paymentStatus || computedStatus,
    transactionDate: payment.transactionDate,
    notes: payment.notes ?? '',
  };
}

function toAppointmentResponse(appt) {
  const customer = customers.get(appt.customerId);
  const service = services.get(appt.serviceId);
  const staff = staffMembers.get(appt.staffId);
  const payment = findPaymentByAppointment(appt.id);
  const totalAmount = payment ? payment.totalAmount : service?.price ?? 0;
  const paidAmount = payment ? payment.paidAmount : 0;

  return {
    id: appt.id,
    customerId: appt.customerId,
    customerName: customer?.fullName ?? 'Unknown Customer',
    customerEmail: customer?.email ?? '',
    customerPhone: customer?.phone ?? '',
    serviceId: appt.serviceId,
    serviceName: service?.name ?? 'Unknown Service',
    durationMinutes: service?.durationMinutes ?? 60,
    price: service?.price ?? 0,
    staffId: appt.staffId,
    staffName: staff?.fullName ?? 'Unknown Staff',
    startAt: appt.startAt,
    endAt: appt.endAt,
    status: appt.status,
    notes: appt.notes ?? null,
    paymentId: payment?.id ?? null,
    paymentStatus: payment?.paymentStatus ?? 'UNPAID',
    paidAmount,
    totalAmount,
    paymentMethod: payment?.paymentMethod ?? 'UPI',
  };
}

function syncAppointmentPayment(appt, body) {
  const service = services.get(appt.serviceId);
  const totalAmount = service?.price ?? 0;
  const existing = findPaymentByAppointment(appt.id);
  const method = VALID_PAYMENT_METHODS.has(body?.paymentMethod)
    ? body.paymentMethod
    : existing?.paymentMethod ?? 'UPI';

  let paidAmount = existing?.paidAmount ?? 0;
  let paymentStatus = existing?.paymentStatus ?? 'UNPAID';

  if (VALID_PAYMENT_STATUSES.has(body?.paymentStatus)) {
    paymentStatus = body.paymentStatus;
    if (paymentStatus === 'PAID') {
      paidAmount = totalAmount;
    } else if (paymentStatus === 'UNPAID') {
      paidAmount = 0;
    } else if (typeof body?.paidAmount === 'number') {
      paidAmount = Math.min(totalAmount, Math.max(0, body.paidAmount));
    }
  } else if (typeof body?.paidAmount === 'number') {
    paidAmount = Math.min(totalAmount, Math.max(0, body.paidAmount));
    paymentStatus = paidAmount <= 0 ? 'UNPAID' : paidAmount >= totalAmount ? 'PAID' : 'PARTIAL';
  }

  if (existing) {
    const updated = {
      ...existing,
      customerId: appt.customerId,
      totalAmount,
      paidAmount,
      paymentMethod: method,
      paymentStatus,
      transactionDate: new Date().toISOString(),
    };
    payments.set(existing.id, updated);
    return updated;
  }

  const created = {
    id: crypto.randomUUID(),
    appointmentId: appt.id,
    customerId: appt.customerId,
    totalAmount,
    paidAmount,
    paymentMethod: method,
    paymentStatus,
    transactionDate: appt.startAt,
    notes: appt.notes ?? '',
  };
  payments.set(created.id, created);
  return created;
}

const app = express();
app.use(express.json());

// Health endpoints
app.get(['/api/health', '/actuator/health'], (_req, res) => {
  res.json({ status: 'UP' });
});

// Customers
app.get('/api/customers', (_req, res) => {
  res.json(Array.from(customers.values()).map(toCustomerResponse));
});

app.get('/api/customers/:id', (req, res) => {
  const customer = customers.get(req.params.id);
  if (!customer) return apiError(res, 404, 'Not Found', `Customer not found: ${req.params.id}`);
  return res.json(toCustomerResponse(customer));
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
    preferredServices: Array.isArray(req.body.preferredServices) ? req.body.preferredServices : [],
    notes: typeof req.body.notes === 'string' ? req.body.notes.trim() : '',
  };
  customers.set(customer.id, customer);
  return res.status(201).json(toCustomerResponse(customer));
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
    preferredServices: Array.isArray(req.body.preferredServices)
      ? req.body.preferredServices
      : existing.preferredServices ?? [],
    notes: typeof req.body.notes === 'string' ? req.body.notes.trim() : existing.notes ?? '',
  };
  customers.set(updated.id, updated);
  return res.json(toCustomerResponse(updated));
});

app.delete('/api/customers/:id', (req, res) => {
  if (!customers.has(req.params.id)) {
    return apiError(res, 404, 'Not Found', `Customer not found: ${req.params.id}`);
  }
  for (const appt of appointments.values()) {
    if (appt.customerId === req.params.id) {
      return apiError(res, 409, 'Conflict', 'Customer is referenced by an appointment and cannot be deleted');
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
    category: typeof req.body.category === 'string' && req.body.category.trim() ? req.body.category.trim() : 'Nail Care',
    description: req.body.description ?? '',
    durationMinutes: req.body.durationMinutes,
    price: req.body.price,
    active: req.body.active ?? true,
    availability: typeof req.body.availability === 'string' && req.body.availability.trim()
      ? req.body.availability.trim()
      : 'Mon–Sat · 09:00–19:00',
    imageUrl: typeof req.body.imageUrl === 'string' && req.body.imageUrl.trim()
      ? req.body.imageUrl.trim()
      : 'images/look_botanical_gel_art_1796897063102.jpg',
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
    category: typeof req.body.category === 'string' && req.body.category.trim()
      ? req.body.category.trim()
      : existing.category ?? 'Nail Care',
    description: req.body.description ?? '',
    durationMinutes: req.body.durationMinutes,
    price: req.body.price,
    active: req.body.active ?? true,
    availability: typeof req.body.availability === 'string' && req.body.availability.trim()
      ? req.body.availability.trim()
      : existing.availability ?? 'Mon–Sat · 09:00–19:00',
    imageUrl: typeof req.body.imageUrl === 'string' && req.body.imageUrl.trim()
      ? req.body.imageUrl.trim()
      : existing.imageUrl ?? 'images/look_botanical_gel_art_1796897063102.jpg',
  };
  services.set(updated.id, updated);
  return res.json(updated);
});

app.delete('/api/services/:id', (req, res) => {
  if (!services.has(req.params.id)) {
    return apiError(res, 404, 'Not Found', `Service not found: ${req.params.id}`);
  }
  for (const appt of appointments.values()) {
    if (appt.serviceId === req.params.id) {
      return apiError(res, 409, 'Conflict', 'Service is referenced by an appointment; mark inactive instead');
    }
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
    return apiError(res, 409, 'Conflict', 'This artist already has an overlapping appointment in that time slot.');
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
  syncAppointmentPayment(appt, req.body);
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
    return apiError(res, 409, 'Conflict', 'This artist already has an overlapping appointment in that time slot.');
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
  syncAppointmentPayment(updated, req.body);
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
      return apiError(res, 409, 'Conflict', 'This artist already has an overlapping appointment in that time slot.');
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
  const payment = findPaymentByAppointment(req.params.id);
  if (payment) payments.delete(payment.id);
  appointments.delete(req.params.id);
  return res.status(204).send();
});

// Payments
app.get('/api/payments', (_req, res) => {
  const list = Array.from(payments.values())
    .map(toPaymentResponse)
    .sort((a, b) => new Date(b.transactionDate).getTime() - new Date(a.transactionDate).getTime());
  res.json(list);
});

app.patch('/api/payments/:id', (req, res) => {
  const existing = payments.get(req.params.id);
  if (!existing) return apiError(res, 404, 'Not Found', `Payment not found: ${req.params.id}`);
  const totalAmount = Number(existing.totalAmount) || 0;
  let paidAmount = typeof req.body?.paidAmount === 'number'
    ? Math.min(totalAmount, Math.max(0, req.body.paidAmount))
    : existing.paidAmount;

  let paymentStatus = VALID_PAYMENT_STATUSES.has(req.body?.paymentStatus)
    ? req.body.paymentStatus
    : paidAmount <= 0
      ? 'UNPAID'
      : paidAmount >= totalAmount
        ? 'PAID'
        : 'PARTIAL';

  if (req.body?.paymentStatus === 'PAID' && typeof req.body?.paidAmount !== 'number') {
    paidAmount = totalAmount;
  } else if (req.body?.paymentStatus === 'UNPAID' && typeof req.body?.paidAmount !== 'number') {
    paidAmount = 0;
  }

  const paymentMethod = VALID_PAYMENT_METHODS.has(req.body?.paymentMethod)
    ? req.body.paymentMethod
    : existing.paymentMethod;

  const updated = {
    ...existing,
    paidAmount,
    paymentStatus,
    paymentMethod,
    transactionDate: req.body?.transactionDate ?? new Date().toISOString(),
    notes: typeof req.body?.notes === 'string' ? req.body.notes : existing.notes,
  };
  payments.set(updated.id, updated);
  return res.json(toPaymentResponse(updated));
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
