import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../src/rng.js';
import { PRESETS, PRESET_IDS } from '../src/schemas.js';

test('there are five presets with the expected ids', () => {
  assert.deepEqual(PRESET_IDS.sort(), ['blog', 'employee', 'order', 'product', 'user']);
});

test('every preset has label, description and build fn', () => {
  for (const id of PRESET_IDS) {
    const p = PRESETS[id];
    assert.equal(typeof p.label, 'string');
    assert.equal(typeof p.description, 'string');
    assert.equal(typeof p.build, 'function');
  }
});

test('user record has coherent name/email/id', () => {
  const u = PRESETS.user.build(makeRng('u'), 1);
  assert.equal(u.id, 1);
  assert.equal(u.fullName, `${u.firstName} ${u.lastName}`);
  assert.match(u.email, /@/);
  assert.match(u.email.toLowerCase(), new RegExp(u.firstName.toLowerCase()));
  assert.ok(u.address.city);
  assert.equal(typeof u.active, 'boolean');
});

test('product record has price, sku, rating', () => {
  const p = PRESETS.product.build(makeRng('p'), 3);
  assert.equal(p.id, 3);
  assert.match(p.sku, /^[A-Z]{3}-\d{4}$/);
  assert.ok(p.price > 0);
  assert.ok(p.rating >= 1 && p.rating <= 5);
  assert.equal(typeof p.inStock, 'boolean');
});

test('order total equals subtotal + shipping + tax', () => {
  for (let i = 1; i <= 25; i++) {
    const o = PRESETS.order.build(makeRng('o' + i), i);
    const expected = Math.round((o.subtotal + o.shipping + o.tax) * 100) / 100;
    assert.equal(o.total, expected, `order ${i} total mismatch`);
  }
});

test('order line items sum to subtotal', () => {
  const o = PRESETS.order.build(makeRng('sum'), 1);
  const sum = Math.round(o.items.reduce((a, it) => a + it.lineTotal, 0) * 100) / 100;
  assert.equal(sum, o.subtotal);
  assert.ok(o.items.length >= 1 && o.items.length <= 4);
});

test('order lineTotal equals unitPrice * quantity', () => {
  const o = PRESETS.order.build(makeRng('line'), 1);
  for (const it of o.items) {
    assert.equal(it.lineTotal, Math.round(it.unitPrice * it.quantity * 100) / 100);
  }
});

test('order number is zero padded and stable', () => {
  const o = PRESETS.order.build(makeRng('n'), 5);
  assert.equal(o.orderNumber, 'ORD-100005');
});

test('blog post slug derives from title and is unique-ish per index', () => {
  const b = PRESETS.blog.build(makeRng('b'), 7);
  assert.ok(b.slug.endsWith('-7'));
  assert.ok(b.tags.length >= 1);
  assert.equal(typeof b.published, 'boolean');
});

test('employee salary is a realistic multiple of 1000', () => {
  const e = PRESETS.employee.build(makeRng('e'), 2);
  assert.equal(e.salary % 1000, 0);
  assert.ok(e.salary >= 45000 && e.salary <= 210000);
  assert.equal(e.employeeId, 'E10002');
  assert.match(e.hireDate, /^\d{4}-\d{2}-\d{2}$/);
});

test('presets are deterministic given the same seed and index', () => {
  for (const id of PRESET_IDS) {
    const a = PRESETS[id].build(makeRng('seed'), 4);
    const b = PRESETS[id].build(makeRng('seed'), 4);
    assert.deepEqual(a, b, `${id} not deterministic`);
  }
});
