import { parentPort, workerData } from 'node:worker_threads';
import { Marketplace } from '../marketplace.mjs';
const market = new Marketplace(workerData.file, { now: () => workerData.now });
parentPort.postMessage({ ready: true });
parentPort.once('message', () => {
  try {
    market.accept(market.user(workerData.artistId), workerData.offerId);
    parentPort.postMessage({ status: 200 });
  } catch (e) {
    parentPort.postMessage({ status: e.status || 500, error: e.message });
  } finally {
    market.close();
  }
});
