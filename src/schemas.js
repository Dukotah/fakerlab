// schemas.js — the preset record shapes. Each preset is a function taking an
// Rng, a 1-based row index, and an optional { locale } context, returning one
// plain object. Presets compose the atomic field generators so related fields
// stay coherent within a record (e.g. the email matches the name, the order
// total matches its line items). Names/addresses/phones respect the locale.

import * as f from './fields.js';

/** A single User record. */
export function userRecord(rng, i, { locale } = {}) {
  const person = f.firstNameWithGender(rng, { locale });
  const first = person.value;
  const last = f.lastName(rng, { locale });
  return {
    id: i,
    uuid: f.uuid(rng),
    firstName: first,
    lastName: last,
    fullName: `${first} ${last}`,
    email: f.email(rng, first, last),
    username: f.username(rng, first, last),
    phone: f.phone(rng, { locale }),
    avatar: f.avatarUrl(rng, `${first} ${last}`),
    address: f.address(rng, { locale }),
    active: rng.bool(0.8),
    createdAt: f.isoDate(rng, { pastDays: 730 }),
  };
}

/** A single Product record. */
export function productRecord(rng, i) {
  const p = f.price(rng, 5, 400);
  return {
    id: i,
    sku: f.sku(rng),
    name: f.productName(rng),
    category: f.productCategory(rng),
    price: p,
    currency: 'USD',
    inStock: rng.bool(0.75),
    stock: rng.int(0, 500),
    rating: f.rating(rng),
    reviews: rng.int(0, 4200),
    description: f.sentence(rng, 8, 16),
    createdAt: f.isoDate(rng, { pastDays: 500 }),
  };
}

/** A single Order record, with a coherent line-item total. */
export function orderRecord(rng, i, { locale } = {}) {
  const person = f.firstNameWithGender(rng, { locale });
  const first = person.value;
  const last = f.lastName(rng, { locale });
  const lineCount = rng.int(1, 4);
  const items = [];
  let subtotal = 0;
  for (let n = 0; n < lineCount; n++) {
    const qty = rng.int(1, 3);
    const unit = f.price(rng, 5, 200);
    const lineTotal = Math.round(unit * qty * 100) / 100;
    subtotal += lineTotal;
    items.push({
      sku: f.sku(rng),
      name: f.productName(rng),
      quantity: qty,
      unitPrice: unit,
      lineTotal,
    });
  }
  subtotal = Math.round(subtotal * 100) / 100;
  const shipping = rng.pick([0, 4.99, 7.5, 9.99]);
  const tax = Math.round(subtotal * 0.08 * 100) / 100;
  const total = Math.round((subtotal + shipping + tax) * 100) / 100;
  return {
    id: i,
    orderNumber: `ORD-${String(100000 + i)}`,
    customer: {
      name: `${first} ${last}`,
      email: f.email(rng, first, last),
    },
    items,
    subtotal,
    shipping,
    tax,
    total,
    currency: f.currency(rng),
    status: f.orderStatus(rng),
    placedAt: f.isoDate(rng, { pastDays: 180 }),
  };
}

/** A single Blog Post record. */
export function blogPostRecord(rng, i, { locale } = {}) {
  const title = f.blogTitle(rng);
  const person = f.firstNameWithGender(rng, { locale });
  const first = person.value;
  const last = f.lastName(rng, { locale });
  return {
    id: i,
    title,
    slug: f.slugify(title) + '-' + i,
    excerpt: f.sentence(rng, 10, 20),
    body: f.paragraph(rng, 3, 6),
    author: {
      name: `${first} ${last}`,
      email: f.email(rng, first, last),
    },
    tags: f.tags(rng, 1, 4),
    published: rng.bool(0.7),
    readingMinutes: rng.int(2, 14),
    publishedAt: f.isoDate(rng, { pastDays: 400 }),
  };
}

/** A single Employee record. */
export function employeeRecord(rng, i, { locale } = {}) {
  const person = f.firstNameWithGender(rng, { locale });
  const first = person.value;
  const last = f.lastName(rng, { locale });
  return {
    id: i,
    employeeId: `E${String(10000 + i)}`,
    firstName: first,
    lastName: last,
    email: f.email(rng, first, last),
    department: f.department(rng),
    title: f.jobTitle(rng),
    salary: rng.int(45, 210) * 1000,
    manager: rng.bool(0.3),
    hireDate: f.dateOnly(rng, { pastDays: 3650 }),
    active: rng.bool(0.9),
  };
}

/**
 * The preset registry. Each entry has:
 *  - label:   human name
 *  - build:   (rng, index1based, ctx?) => record object
 *  - sample:  short description of the shape for the UI
 */
export const PRESETS = {
  user: {
    label: 'Users',
    description: 'id, name, email, username, phone, avatar, address, timestamps',
    build: userRecord,
  },
  product: {
    label: 'Products',
    description: 'SKU, name, category, price, stock, rating, description',
    build: productRecord,
  },
  order: {
    label: 'Orders',
    description: 'order number, customer, line items[], totals, status, date',
    build: orderRecord,
  },
  blog: {
    label: 'Blog posts',
    description: 'title, slug, excerpt, body, author, tags, publishedAt',
    build: blogPostRecord,
  },
  employee: {
    label: 'Employees',
    description: 'name, department, title, salary, hire date, active',
    build: employeeRecord,
  },
};

export const PRESET_IDS = Object.keys(PRESETS);
