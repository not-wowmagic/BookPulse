// Fixed-size worker pool (extracted from ingestRun.js at 064, verbatim):
// order-preserving, at most `limit` workers active at once.
export async function mapWithConcurrency(items, limit, worker) {
  const outputs = new Array(items.length);
  let current = 0;

  async function runWorker() {
    while (current < items.length) {
      const index = current;
      current += 1;
      outputs[index] = await worker(items[index], index);
    }
  }

  const workerCount = Math.max(1, Math.min(limit, items.length));
  await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
  return outputs;
}
