import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { fixture } from './marketplace-fixture.mjs';
import { PaymentService } from '../payment-service.mjs';
test('unconfigured payment boundary cannot create orders or accept callbacks', async () => {
  const f = fixture();
  try {
    const service = new PaymentService(f.m);
    await assert.rejects(
      service.createOrder(f.customer, { bookingId: 'none', idempotency: 'not-configured' }),
      /not configured/,
    );
    await assert.rejects(service.webhook(Buffer.from('{}'), {}), /not configured/);
    assert.equal(f.m.get('SELECT count(*) n FROM payment_orders').n, 0);
  } finally {
    f.m.close();
  }
});
test('test-only adapter validates callback signatures, amounts, idempotency and partial refunds', async () => {
  const f = fixture();
  try {
    const b = f.create();
    f.m.accept(f.artist, f.m.dashboard(f.artist).offers[0].id);
    let calls = 0;
    const secret = 'test-only-signing-key';
    const adapter = {
      capabilities: { onlinePayments: true, name: 'test-only' },
      createOrder: async (data) => {
        calls++;
        assert.equal(data.amount, b.total);
        return { id: 'test-order' };
      },
      verifyWebhook: async (raw, headers) => {
        const expected = createHmac('sha256', secret).update(raw).digest(),
          actual = Buffer.from(headers.signature || '', 'hex');
        if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
          throw Error('Invalid signature');
        return JSON.parse(raw);
      },
    };
    const service = new PaymentService(f.m, adapter);
    const order = await service.createOrder(f.customer, {
      bookingId: b.id,
      idempotency: 'test-order-once',
    });
    await service.createOrder(f.customer, { bookingId: b.id, idempotency: 'test-order-once' });
    assert.equal(calls, 1);
    const post = (event) => {
      const raw = Buffer.from(JSON.stringify(event));
      return service.webhook(raw, {
        signature: createHmac('sha256', secret).update(raw).digest('hex'),
      });
    };
    await assert.rejects(service.webhook(Buffer.from('{}'), { signature: 'forged' }), /signature/);
    const paid = {
      id: 'event-paid',
      orderId: 'test-order',
      kind: 'paid',
      amount: b.total,
      currency: 'INR',
    };
    await assert.rejects(post({ ...paid, amount: 1 }), /mismatch/);
    assert.equal((await post(paid)).status, 'Paid');
    assert.equal((await post(paid)).duplicate, true);
    assert.throws(
      () =>
        service.requestRefund(f.customer, {
          orderId: order.id,
          amount: 500,
          reason: 'Test refund',
        }),
      /Permission/,
    );
    service.requestRefund(f.admin, {
      orderId: order.id,
      amount: 500,
      reason: 'Test refund request',
    });
    assert.throws(
      () =>
        service.requestRefund(f.admin, {
          orderId: order.id,
          amount: 500,
          reason: 'Duplicate request',
        }),
      /pending/,
    );
    assert.equal(
      (await post({ ...paid, id: 'refund-1', kind: 'refunded', amount: 500 })).status,
      'Partially refunded',
    );
    assert.equal(
      (await post({ ...paid, id: 'refund-1', kind: 'refunded', amount: 500 })).duplicate,
      true,
    );
    await assert.rejects(
      post({ ...paid, id: 'refund-too-much', kind: 'refunded', amount: b.total }),
      /Invalid refund/,
    );
    assert.equal(f.m.get('SELECT refunded FROM payment_orders').refunded, 500);
  } finally {
    f.m.close();
  }
});
