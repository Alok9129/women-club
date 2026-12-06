import { randomUUID } from 'node:crypto';
function fail(ok, message, status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status });
}
export class PaymentService {
  constructor(m, adapter = m.paymentProvider) {
    this.m = m;
    this.adapter = adapter;
  }
  available() {
    fail(
      this.adapter.capabilities.onlinePayments,
      'Online payments are not configured; use enabled Cash at Service.',
      503,
    );
  }
  async createOrder(user, { bookingId, idempotency }) {
    this.m.require(user, 'customer');
    this.available();
    fail(
      typeof idempotency === 'string' && idempotency.length >= 8 && idempotency.length <= 100,
      'Supply an idempotency key',
    );
    const order = this.m.transaction(() => {
      const b = this.m.get(
        'SELECT * FROM bookings WHERE id=? AND customer_id=?',
        bookingId,
        user.id,
      );
      fail(b, 'Booking not found', 404);
      fail(
        b.artist_id && ['Accepted', 'Confirmed'].includes(b.status),
        'Booking must have an assigned artist',
      );
      fail(
        !this.m.get("SELECT id FROM payments WHERE booking_id=? AND status='Cash received'", b.id),
        'Cash receipt already recorded',
        409,
      );
      const prior = this.m.get(
        'SELECT * FROM payment_orders WHERE customer_id=? AND idempotency=?',
        user.id,
        idempotency,
      );
      if (prior) {
        fail(prior.booking_id === bookingId, 'Idempotency key belongs to another booking', 409);
        return prior;
      }
      const id = randomUUID();
      this.m.run(
        'INSERT INTO payment_orders(id,booking_id,customer_id,provider,amount,idempotency) VALUES(?,?,?,?,?,?)',
        id,
        b.id,
        user.id,
        this.adapter.capabilities.name,
        b.total,
        idempotency,
      );
      return this.m.get('SELECT * FROM payment_orders WHERE id=?', id);
    });
    if (order.status !== 'Creating') return this.publicOrder(order);
    // Adapter MUST reuse this key with the gateway after timeouts; never create another charge.
    const result = await this.adapter.createOrder({
      amount: order.amount,
      currency: 'INR',
      idempotency: order.id,
      reference: order.id,
    });
    fail(
      result && typeof result.id === 'string' && result.id.length <= 200,
      'Payment provider returned an invalid order',
      502,
    );
    this.m.run(
      "UPDATE payment_orders SET provider_order_id=?,status='Pending' WHERE id=? AND status='Creating'",
      result.id,
      order.id,
    );
    this.m.audit(user, 'payment.order', order.id);
    return this.publicOrder(this.m.get('SELECT * FROM payment_orders WHERE id=?', order.id));
  }
  publicOrder(o) {
    return {
      id: o.id,
      bookingId: o.booking_id,
      amount: o.amount,
      currency: o.currency,
      status: o.status,
      refunded: o.refunded,
    };
  }
  async webhook(raw, headers) {
    this.available();
    fail(
      typeof this.adapter.verifyWebhook === 'function',
      'Signed callbacks are not configured',
      503,
    );
    const event = await this.adapter.verifyWebhook(raw, headers);
    return this.applyVerifiedEvent(event);
  }
  applyVerifiedEvent(e) {
    fail(
      e &&
        typeof e.id === 'string' &&
        e.id.length <= 200 &&
        typeof e.orderId === 'string' &&
        ['paid', 'failed', 'refunded'].includes(e.kind) &&
        Number.isSafeInteger(e.amount) &&
        e.amount >= 0 &&
        e.currency === 'INR',
      'Invalid verified payment event',
    );
    return this.m.transaction(() => {
      const provider = this.adapter.capabilities.name,
        order = this.m.get(
          'SELECT * FROM payment_orders WHERE provider=? AND provider_order_id=?',
          provider,
          e.orderId,
        );
      fail(order, 'Unknown provider order', 404);
      if (
        this.m.get(
          'SELECT event_id FROM payment_events WHERE provider=? AND event_id=?',
          provider,
          e.id,
        )
      )
        return { duplicate: true };
      let status = order.status,
        refunded = order.refunded;
      if (e.kind === 'paid') {
        fail(e.amount === order.amount, 'Payment amount mismatch');
        if (!['Paid', 'Partially refunded', 'Refunded'].includes(status)) status = 'Paid';
      }
      if (e.kind === 'failed' && ['Creating', 'Pending'].includes(status)) status = 'Failed';
      if (e.kind === 'refunded') {
        fail(
          ['Paid', 'Partially refunded'].includes(status) &&
            e.amount > 0 &&
            refunded + e.amount <= order.amount,
          'Invalid refund amount/state',
        );
        refunded += e.amount;
        status = refunded === order.amount ? 'Refunded' : 'Partially refunded';
      }
      this.m.run(
        'INSERT INTO payment_events(provider,event_id,order_id,kind,amount) VALUES(?,?,?,?,?)',
        provider,
        e.id,
        order.id,
        e.kind,
        e.amount,
      );
      this.m.run(
        'UPDATE payment_orders SET status=?,refunded=? WHERE id=?',
        status,
        refunded,
        order.id,
      );
      fail(
        !this.m.get(
          "SELECT id FROM payments WHERE booking_id=? AND status='Cash received'",
          order.booking_id,
        ),
        'Cash receipt conflicts with online reconciliation',
        409,
      );
      this.m.run(
        'INSERT INTO payments(id,booking_id,method,status,amount,provider_ref) VALUES(?,?,?,?,?,?) ON CONFLICT(booking_id) DO UPDATE SET method=excluded.method,status=excluded.status,amount=excluded.amount,provider_ref=excluded.provider_ref',
        randomUUID(),
        order.booking_id,
        'online',
        status,
        order.amount,
        order.provider_order_id,
      );
      this.m.notify(order.customer_id, order.booking_id, 'Payment status: ' + status + '.');
      this.m.audit(null, 'payment.' + e.kind, order.id);
      return { status };
    });
  }
  requestRefund(user, { orderId, amount, reason }) {
    this.m.require(user, 'admin');
    this.available();
    fail(
      Number.isSafeInteger(amount) &&
        amount > 0 &&
        typeof reason === 'string' &&
        reason.length >= 5 &&
        reason.length <= 1000,
      'Invalid refund request',
    );
    return this.m.transaction(() => {
      const o = this.m.get('SELECT * FROM payment_orders WHERE id=?', orderId);
      fail(
        o && ['Paid', 'Partially refunded'].includes(o.status) && amount <= o.amount - o.refunded,
        'Refund exceeds available paid balance',
      );
      fail(
        !this.m.get(
          "SELECT id FROM payment_refund_requests WHERE order_id=? AND status='Requested'",
          orderId,
        ),
        'A refund request is already pending',
        409,
      );
      const id = randomUUID();
      this.m.run(
        'INSERT INTO payment_refund_requests(id,order_id,actor_id,amount,reason) VALUES(?,?,?,?,?)',
        id,
        orderId,
        user.id,
        amount,
        reason,
      );
      this.m.audit(user, 'payment.refund-request', id);
      return {
        id,
        status: 'Requested',
        message: 'Request recorded. Funds are not refunded until the configured gateway confirms.',
      };
    });
  }
}
