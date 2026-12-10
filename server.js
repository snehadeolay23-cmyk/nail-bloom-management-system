import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const DIST_DIR = path.join(__dirname, 'frontend', 'dist', 'frontend', 'browser');
const DATA_DIR = path.resolve(os.tmpdir(), 'nail-bloom-studio-data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const CLIENT_WORKS_FILE = path.resolve(DATA_DIR, 'client-works.json');
const STUDIO_REVIEWS_FILE = path.resolve(DATA_DIR, 'studio-reviews.json');
const REVIEW_COOKIE_SECRET = process.env.REVIEW_COOKIE_SECRET || crypto.randomBytes(32).toString('hex');
const REVIEW_SID_COOKIE = 'nb_rev_sid';
const REVIEW_VIEWER_COOKIE = 'nb_rev_viewer';
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const VALID_WORK_CATEGORIES = new Set([
  'Gel Art',
  'Soft Gel',
  'Poly Gel',
  'Bridal',
  'Chrome',
  'Nail Care',
]);
const SAFE_MEDIA_FILE_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/i;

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
const clientWorks = new Map();
const studioReviews = new Map();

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

function ensureUploadDirs() {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function detectImageType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: 'png', mime: 'image/png' };
  }
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }
  return null;
}

function resolveConfinedUploadPath(filename) {
  if (typeof filename !== 'string' || !SAFE_MEDIA_FILE_REGEX.test(filename)) {
    return null;
  }
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    return null;
  }
  return resolved;
}

function persistClientWorks() {
  try {
    ensureUploadDirs();
    const list = Array.from(clientWorks.values());
    fs.writeFileSync(CLIENT_WORKS_FILE, JSON.stringify(list, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to persist client works:', err);
  }
}

function seedClientWorks() {
  ensureUploadDirs();
  if (fs.existsSync(CLIENT_WORKS_FILE)) {
    try {
      const raw = fs.readFileSync(CLIENT_WORKS_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        for (const item of parsed) {
          if (item && typeof item.id === 'string') {
            clientWorks.set(item.id, item);
          }
        }
        return;
      }
    } catch (err) {
      console.warn('Could not read saved client works; re-seeding defaults:', err);
    }
  }

  const today = (daysAgo) => {
    const d = new Date(Date.now() - daysAgo * 86_400_000);
    return d.toISOString().slice(0, 10);
  };

  const defaults = [
    {
      id: 'cw-0001-rosewater-botanical',
      title: 'Rosewater Botanical & Foil Accent',
      category: 'Gel Art',
      artistName: 'Sneha Deolay',
      clientName: 'Priya S.',
      serviceName: 'Gel Polish with Nail Art',
      nailShape: 'Soft Almond',
      shadeNotes: 'Rosewater Blush · Champagne Gold Leaf',
      caption: 'Fresh client set from this week featuring hand-painted micro florals over sheer rosewater builder gel.',
      capturedDate: today(1),
      imageUrl: 'images/look_botanical_gel_art_1796897063102.jpg',
      isUploaded: false,
      createdAt: new Date(Date.now() - 1 * 86_400_000).toISOString(),
    },
    {
      id: 'cw-0002-milky-pearl-extensions',
      title: 'Iridescent Milky Pearl Extensions',
      category: 'Soft Gel',
      artistName: 'Riya Verma',
      clientName: 'Aanya M.',
      serviceName: 'Soft Gel Nail Extensions',
      nailShape: 'Tapered Almond',
      shadeNotes: 'Warm Ivory · Porcelain Pearl Glaze',
      caption: 'Featherlight soak-off soft gel extensions with a mirror pearl burnish for an everyday luminous sheen.',
      capturedDate: today(2),
      imageUrl: 'images/look_soft_gel_extensions_1796897063111.jpg',
      isUploaded: false,
      createdAt: new Date(Date.now() - 2 * 86_400_000).toISOString(),
    },
    {
      id: 'cw-0003-rosewood-micro-french',
      title: 'Rosewood Micro-French Sculpt',
      category: 'Poly Gel',
      artistName: 'Anika Nair',
      clientName: 'Mira P.',
      serviceName: 'Poly Gel Nails',
      nailShape: 'Soft Squoval',
      shadeNotes: 'Natural Blush Base · Deep Plum Tip',
      caption: 'Paper-form poly gel overlay finished with razor-thin 1mm rosewood smile lines and ultra-gloss top seal.',
      capturedDate: today(4),
      imageUrl: 'images/look_poly_gel_french_1796897065793.jpg',
      isUploaded: false,
      createdAt: new Date(Date.now() - 4 * 86_400_000).toISOString(),
    },
    {
      id: 'cw-0004-bridal-champagne-pearl',
      title: 'Champagne Organza Bridal Trial',
      category: 'Bridal',
      artistName: 'Sneha Deolay',
      clientName: 'Kavya I.',
      serviceName: 'Soft Gel Nail Extensions',
      nailShape: 'Classic Almond',
      shadeNotes: 'Champagne Veil · Gilded Micro Pearl',
      caption: 'Custom bridal trousseau trial pairing sheer champagne velvet shimmer with recessed freshwater pearls.',
      capturedDate: today(6),
      imageUrl: 'images/look_bridal_pearl_set_1796897063574.jpg',
      isUploaded: false,
      createdAt: new Date(Date.now() - 6 * 86_400_000).toISOString(),
    },
  ];

  for (const item of defaults) {
    clientWorks.set(item.id, item);
  }
  persistClientWorks();
}

seedClientWorks();

function persistStudioReviews() {
  try {
    ensureUploadDirs();
    const list = Array.from(studioReviews.values());
    fs.writeFileSync(STUDIO_REVIEWS_FILE, JSON.stringify(list, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to persist studio reviews:', err);
  }
}

function seedStudioReviews() {
  ensureUploadDirs();
  if (fs.existsSync(STUDIO_REVIEWS_FILE)) {
    try {
      const raw = fs.readFileSync(STUDIO_REVIEWS_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        for (const item of parsed) {
          if (item && typeof item.id === 'string') {
            studioReviews.set(item.id, item);
          }
        }
        return;
      }
    } catch (err) {
      console.warn('Could not read saved studio reviews; re-seeding defaults:', err);
    }
  }

  const daysAgoIso = (days) => new Date(Date.now() - days * 86_400_000).toISOString();

  const defaults = [
    {
      id: 'rev-0001-priya-botanical',
      authorName: 'Priya Sharma',
      serviceName: 'Gel Polish with Nail Art',
      artistName: 'Sneha Deolay',
      rating: 5,
      headline: 'Zero lifting after three full weeks',
      comment:
        'Sneha took so much care with my cuticles and painted delicate botanicals over sheer rosewater gel. Still glossy and chip-free three weeks later.',
      ownerSid: 'seeded-studio-owner-1',
      ownerViewerMode: 'author',
      createdAt: daysAgoIso(2),
      updatedAt: daysAgoIso(2),
    },
    {
      id: 'rev-0002-kavya-bridal',
      authorName: 'Kavya Iyer',
      serviceName: 'Soft Gel Nail Extensions',
      artistName: 'Sneha Deolay',
      rating: 5,
      headline: 'Dream champagne pearls for my sangeet',
      comment:
        'Booked a bridal trial before the wedding week and felt completely pampered. The champagne shimmer matched my ivory lehenga effortlessly.',
      ownerSid: 'seeded-studio-owner-2',
      ownerViewerMode: 'author',
      createdAt: daysAgoIso(5),
      updatedAt: daysAgoIso(5),
    },
    {
      id: 'rev-0003-aanya-milky',
      authorName: 'Aanya Mehta',
      serviceName: 'Soft Gel Nail Extensions',
      artistName: 'Riya Verma',
      rating: 4,
      headline: 'Featherlight soft gel extensions',
      comment:
        'Super gentle soak-off removal of my previous set and featherlight almond tips. Loved the warm ivory pearl finish.',
      ownerSid: 'seeded-studio-owner-3',
      ownerViewerMode: 'author',
      createdAt: daysAgoIso(9),
      updatedAt: daysAgoIso(9),
    },
    {
      id: 'rev-0004-mira-polygel',
      authorName: 'Mira Patel',
      serviceName: 'Poly Gel Nails',
      artistName: 'Anika Nair',
      rating: 5,
      headline: 'Crisp micro-French symmetry',
      comment:
        'Anika’s paper-form poly gel sculpting feels completely natural while typing all day. The rosewood micro-French smile line is razor sharp.',
      ownerSid: 'seeded-studio-owner-4',
      ownerViewerMode: 'author',
      createdAt: daysAgoIso(14),
      updatedAt: daysAgoIso(14),
    },
  ];

  for (const item of defaults) {
    studioReviews.set(item.id, item);
  }
  persistStudioReviews();
}

seedStudioReviews();

function signTokenValue(value) {
  const sig = crypto.createHmac('sha256', REVIEW_COOKIE_SECRET).update(value).digest('base64url');
  return `${value}.${sig}`;
}

function verifySignedTokenValue(raw) {
  if (typeof raw !== 'string') return null;
  const dotIdx = raw.lastIndexOf('.');
  if (dotIdx <= 0) return null;
  const value = raw.slice(0, dotIdx);
  const providedSig = raw.slice(dotIdx + 1);
  const expectedSig = crypto
    .createHmac('sha256', REVIEW_COOKIE_SECRET)
    .update(value)
    .digest('base64url');
  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  return value;
}

function parseCookies(req) {
  const header = req.headers.cookie;
  const result = {};
  if (!header || typeof header !== 'string') return result;
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const key = part.slice(0, eq).trim();
    const val = part.slice(eq + 1).trim();
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

function isHttpsRequest(req) {
  return Boolean(req.secure || req.get('x-forwarded-proto') === 'https');
}

function appendSignedCookie(res, req, name, value, maxAgeSeconds = 30 * 24 * 60 * 60) {
  const signed = signTokenValue(value);
  const attrs = [
    `${name}=${encodeURIComponent(signed)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttpsRequest(req)) {
    attrs.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  const existing = res.getHeader('Set-Cookie');
  const nextCookie = attrs.join('; ');
  if (!existing) {
    res.setHeader('Set-Cookie', nextCookie);
  } else if (Array.isArray(existing)) {
    res.setHeader('Set-Cookie', [...existing, nextCookie]);
  } else {
    res.setHeader('Set-Cookie', [String(existing), nextCookie]);
  }
}

function getReviewSession(req, res, { createIfMissing = false } = {}) {
  const cookies = parseCookies(req);
  let sid = verifySignedTokenValue(cookies[REVIEW_SID_COOKIE]);
  if (!sid && createIfMissing) {
    sid = crypto.randomUUID();
    appendSignedCookie(res, req, REVIEW_SID_COOKIE, sid);
  }
  const viewerRaw = verifySignedTokenValue(cookies[REVIEW_VIEWER_COOKIE]);
  const viewerMode = viewerRaw === 'other' ? 'other' : 'author';
  return { sid, viewerMode };
}

function verifyMutationOrigin(req) {
  if (req.get('x-requested-with') === 'XMLHttpRequest') {
    return true;
  }
  const origin = req.get('origin');
  const expectedHost = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
  if (origin && expectedHost) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === expectedHost) return true;
    } catch {
      return false;
    }
  }
  return false;
}

function toReviewResponse(review, session) {
  const canEdit = Boolean(
    session?.sid &&
    session.viewerMode === 'author' &&
    review.ownerSid === session.sid
  );
  return {
    id: review.id,
    authorName: review.authorName,
    serviceName: review.serviceName,
    artistName: review.artistName,
    rating: review.rating,
    headline: review.headline,
    comment: review.comment,
    createdAt: review.createdAt,
    updatedAt: review.updatedAt,
    isEdited: review.updatedAt !== review.createdAt,
    canEdit,
  };
}

function validateReviewPayload(body) {
  const authorName = typeof body?.authorName === 'string' ? body.authorName.trim() : '';
  const serviceName = typeof body?.serviceName === 'string' ? body.serviceName.trim().slice(0, 80) : '';
  const artistName = typeof body?.artistName === 'string' ? body.artistName.trim().slice(0, 60) : '';
  const headline = typeof body?.headline === 'string' ? body.headline.trim().slice(0, 90) : '';
  const comment = typeof body?.comment === 'string' ? body.comment.trim() : '';
  const rawRating = Number(body?.rating);
  const rating = Number.isInteger(rawRating) ? rawRating : NaN;

  const fieldErrors = {};
  if (authorName.length < 2 || authorName.length > 50) {
    fieldErrors.authorName = 'must be between 2 and 50 characters';
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    fieldErrors.rating = 'must be a rating from 1 to 5';
  }
  if (comment.length < 8 || comment.length > 600) {
    fieldErrors.comment = 'must be between 8 and 600 characters';
  }

  return {
    fieldErrors: Object.keys(fieldErrors).length ? fieldErrors : null,
    clean: {
      authorName,
      serviceName: serviceName || 'Studio Manicure',
      artistName: artistName || 'Nail Bloom Team',
      rating,
      headline,
      comment,
    },
  };
}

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
app.set('trust proxy', 1);

// Dedicated upload route mounted before the stricter 256kb global JSON limit
app.post('/api/client-works', express.json({ limit: '8mb' }), (req, res) => {
  const body = req.body ?? {};
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const category = typeof body.category === 'string' ? body.category.trim() : '';
  const artistName = typeof body.artistName === 'string' ? body.artistName.trim() : '';
  const clientName = typeof body.clientName === 'string' ? body.clientName.trim().slice(0, 60) : '';
  const serviceName = typeof body.serviceName === 'string' ? body.serviceName.trim().slice(0, 80) : '';
  const nailShape = typeof body.nailShape === 'string' && body.nailShape.trim()
    ? body.nailShape.trim().slice(0, 40)
    : 'Soft Almond';
  const shadeNotes = typeof body.shadeNotes === 'string' ? body.shadeNotes.trim().slice(0, 160) : '';
  const caption = typeof body.caption === 'string' ? body.caption.trim().slice(0, 300) : '';
  const rawDate = typeof body.capturedDate === 'string' ? body.capturedDate.trim() : '';
  const capturedDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
    ? rawDate
    : new Date().toISOString().slice(0, 10);
  const imageDataUrl = typeof body.imageDataUrl === 'string' ? body.imageDataUrl.trim() : '';

  const fieldErrors = {};
  if (title.length < 2 || title.length > 80) {
    fieldErrors.title = 'must be between 2 and 80 characters';
  }
  if (!VALID_WORK_CATEGORIES.has(category)) {
    fieldErrors.category = 'must be a valid nail studio category';
  }
  if (artistName.length < 2 || artistName.length > 60) {
    fieldErrors.artistName = 'must be between 2 and 60 characters';
  }
  const dataUrlMatch = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=\s]+)$/.exec(imageDataUrl);
  if (!dataUrlMatch) {
    fieldErrors.imageDataUrl = 'must be a JPEG, PNG, or WebP photo';
  }
  if (Object.keys(fieldErrors).length > 0) {
    return apiError(res, 400, 'Bad Request', 'Please check the uploaded work details.', fieldErrors);
  }

  let buffer;
  try {
    buffer = Buffer.from(dataUrlMatch[2].replace(/\s+/g, ''), 'base64');
  } catch {
    return apiError(res, 400, 'Bad Request', 'Invalid image encoding.');
  }

  if (!buffer.length || buffer.length > MAX_UPLOAD_BYTES) {
    return apiError(res, 400, 'Bad Request', 'Uploaded photo must be smaller than 5 MB.');
  }

  const detected = detectImageType(buffer);
  if (!detected) {
    return apiError(res, 400, 'Bad Request', 'Uploaded file content must be a valid JPEG, PNG, or WebP image.');
  }

  const id = crypto.randomUUID();
  const filename = `${id}.${detected.ext}`;
  const targetPath = resolveConfinedUploadPath(filename);
  if (!targetPath) {
    return apiError(res, 400, 'Bad Request', 'Invalid media target.');
  }

  ensureUploadDirs();
  fs.writeFileSync(targetPath, buffer);

  const record = {
    id,
    title,
    category,
    artistName,
    clientName,
    serviceName: serviceName || 'Gel Polish with Nail Art',
    nailShape,
    shadeNotes,
    caption: caption || `Fresh ${category.toLowerCase()} set completed by ${artistName}.`,
    capturedDate,
    imageUrl: `/api/client-works/media/${filename}`,
    isUploaded: true,
    createdAt: new Date().toISOString(),
  };

  clientWorks.set(record.id, record);
  persistClientWorks();
  return res.status(201).json(record);
});

app.use(express.json({ limit: '256kb' }));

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

// Latest Client Work Library
app.get('/api/client-works', (_req, res) => {
  const list = Array.from(clientWorks.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  res.json(list);
});

app.get('/api/client-works/media/:filename', (req, res) => {
  const filePath = resolveConfinedUploadPath(req.params.filename);
  if (!filePath || !fs.existsSync(filePath)) {
    return apiError(res, 404, 'Not Found', 'Client work photo not found.');
  }
  const ext = path.extname(filePath).toLowerCase();
  const contentType =
    ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
  res.setHeader('Content-Type', contentType);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  return res.sendFile(filePath);
});

app.delete('/api/client-works/:id', (req, res) => {
  const existing = clientWorks.get(req.params.id);
  if (!existing) {
    return apiError(res, 404, 'Not Found', `Client work not found: ${req.params.id}`);
  }
  if (typeof existing.imageUrl === 'string' && existing.imageUrl.startsWith('/api/client-works/media/')) {
    const filename = existing.imageUrl.slice('/api/client-works/media/'.length);
    const filePath = resolveConfinedUploadPath(filename);
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
  clientWorks.delete(req.params.id);
  persistClientWorks();
  return res.status(204).send();
});

// Studio Ratings & Customer Reviews
app.get('/api/reviews', (req, res) => {
  const session = getReviewSession(req, res, { createIfMissing: true });
  const list = Array.from(studioReviews.values())
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((item) => toReviewResponse(item, session));
  res.json({
    viewerMode: session.viewerMode,
    reviews: list,
  });
});

app.post('/api/reviews/viewer', (req, res) => {
  if (!verifyMutationOrigin(req)) {
    return apiError(res, 403, 'Forbidden', 'Cross-origin request rejected.');
  }
  const session = getReviewSession(req, res, { createIfMissing: true });
  const mode = req.body?.viewerMode === 'other' ? 'other' : 'author';
  appendSignedCookie(res, req, REVIEW_VIEWER_COOKIE, mode);
  const nextSession = { ...session, viewerMode: mode };
  const list = Array.from(studioReviews.values())
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((item) => toReviewResponse(item, nextSession));
  return res.json({
    viewerMode: mode,
    reviews: list,
  });
});

app.post('/api/reviews', (req, res) => {
  if (!verifyMutationOrigin(req)) {
    return apiError(res, 403, 'Forbidden', 'Cross-origin request rejected.');
  }
  const session = getReviewSession(req, res, { createIfMissing: true });
  const { fieldErrors, clean } = validateReviewPayload(req.body);
  if (fieldErrors) {
    return apiError(res, 400, 'Bad Request', 'Please check your rating and review details.', fieldErrors);
  }
  if (session.viewerMode !== 'author') {
    appendSignedCookie(res, req, REVIEW_VIEWER_COOKIE, 'author');
  }
  const activeSession = { sid: session.sid, viewerMode: 'author' };
  const now = new Date().toISOString();
  const record = {
    id: crypto.randomUUID(),
    authorName: clean.authorName,
    serviceName: clean.serviceName,
    artistName: clean.artistName,
    rating: clean.rating,
    headline: clean.headline,
    comment: clean.comment,
    ownerSid: session.sid,
    createdAt: now,
    updatedAt: now,
  };
  studioReviews.set(record.id, record);
  persistStudioReviews();
  return res.status(201).json(toReviewResponse(record, activeSession));
});

app.put('/api/reviews/:id', (req, res) => {
  if (!verifyMutationOrigin(req)) {
    return apiError(res, 403, 'Forbidden', 'Cross-origin request rejected.');
  }
  const existing = studioReviews.get(req.params.id);
  if (!existing) {
    return apiError(res, 404, 'Not Found', `Review not found: ${req.params.id}`);
  }
  const session = getReviewSession(req, res);
  if (!session.sid || session.viewerMode !== 'author' || existing.ownerSid !== session.sid) {
    return apiError(
      res,
      403,
      'Forbidden',
      'Only the customer who added this review can edit it.'
    );
  }
  const { fieldErrors, clean } = validateReviewPayload(req.body);
  if (fieldErrors) {
    return apiError(res, 400, 'Bad Request', 'Please check your updated review details.', fieldErrors);
  }
  const updated = {
    ...existing,
    authorName: clean.authorName,
    serviceName: clean.serviceName,
    artistName: clean.artistName,
    rating: clean.rating,
    headline: clean.headline,
    comment: clean.comment,
    updatedAt: new Date().toISOString(),
  };
  studioReviews.set(updated.id, updated);
  persistStudioReviews();
  return res.json(toReviewResponse(updated, session));
});

app.delete('/api/reviews/:id', (req, res) => {
  if (!verifyMutationOrigin(req)) {
    return apiError(res, 403, 'Forbidden', 'Cross-origin request rejected.');
  }
  const existing = studioReviews.get(req.params.id);
  if (!existing) {
    return apiError(res, 404, 'Not Found', `Review not found: ${req.params.id}`);
  }
  const session = getReviewSession(req, res);
  if (!session.sid || session.viewerMode !== 'author' || existing.ownerSid !== session.sid) {
    return apiError(
      res,
      403,
      'Forbidden',
      'Only the customer who added this review can delete it.'
    );
  }
  studioReviews.delete(existing.id);
  persistStudioReviews();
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
