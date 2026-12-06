// Provider boundary: an adapter must create server-priced orders, verify signed
// callbacks and reconcile provider state. No client success flag is trusted.
export class UnconfiguredPaymentProvider {
  get capabilities() {
    return { onlinePayments: false, refunds: false, name: null };
  }
  async createOrder() {
    throw new Error('Online payment provider is not configured');
  }
  async verifyPayment() {
    throw new Error('Payment verification provider is not configured');
  }
  async refund() {
    throw new Error('Online refunds are not configured');
  }
}
export function paymentProvider() {
  return new UnconfiguredPaymentProvider();
}
