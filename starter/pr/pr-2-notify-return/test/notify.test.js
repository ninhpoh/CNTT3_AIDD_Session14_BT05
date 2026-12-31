const test = require('node:test');
const assert = require('node:assert/strict');
const { notifyReturned, outbox } = require('../src/notify');

test('notifyReturned xếp một tin nhắn vào hộp thư', () => {
  const packet = notifyReturned({ phone: '0900000105' }, { id: 5, amount: 53000, returned_at: '2026-12-21T12:40:00.000Z' });
  assert.equal(packet.to, '0900000105');
  assert.match(packet.content, /đơn số 5/);
  assert.match(packet.content, /53\.000đ/);
  assert.equal(outbox.length, 1);
});
