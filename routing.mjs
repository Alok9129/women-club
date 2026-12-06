// Server-only integration boundary. Implement against a selected routing vendor;
// never interpret straight-line distance as road travel time.
export class UnconfiguredRoutingProvider {
  get capabilities() {
    return { roadEta: false, liveMap: false };
  }
  async estimate() {
    return { seconds: null, source: null, message: 'Road routing is not configured' };
  }
}
export const routingProvider = () => new UnconfiguredRoutingProvider();
