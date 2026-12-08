// Downloads the compressed frame files far ahead of the scroll position and keeps them in memory.
// Decoding (FrameStore) stays in a small window; it takes the bytes from here, so fast scrolling
// no longer waits for the network. ~60–90 KB per Full-HD frame: 240 frames ahead ≈ 17 MB.

export type PrefetchOptions = {
  total: number;
  url: (globalIndex: number) => string;
  /** frames downloaded ahead of the scroll direction */
  ahead: number;
  /** frames kept/downloaded behind */
  behind: number;
  concurrency: number;
  /** upper limit for the kept bytes; the frames furthest away are dropped first */
  maxBytes: number;
};

type Job = { promise: Promise<Blob>; controller: AbortController };

const abortError = () => {
  const e = new Error("Aborted");
  e.name = "AbortError";
  return e;
};

export class FramePrefetcher {
  private opts: PrefetchOptions;
  private blobs = new Map<number, Blob>();
  private bytes = 0;
  private jobs = new Map<number, Job>();
  private queue: number[] = [];
  private center = -1;
  private direction: 1 | -1 = 1;
  private disposed = false;
  /** frames that failed here: the decoder fetches them itself (with its own retry) */
  private failed = new Set<number>();

  constructor(opts: PrefetchOptions) {
    this.opts = opts;
  }

  focus(position: number, direction: 1 | -1) {
    if (this.disposed || this.opts.total <= 0) return;
    const c = Math.max(0, Math.min(this.opts.total - 1, Math.round(position)));
    // Re-plan only when the position moved a little or the direction flipped (cheap enough either way).
    if (this.center >= 0 && Math.abs(c - this.center) < 3 && direction === this.direction) return;
    this.center = c;
    this.direction = direction;
    const { ahead, behind, total } = this.opts;
    const lo = Math.max(0, direction === 1 ? c - behind : c - ahead);
    const hi = Math.min(total - 1, direction === 1 ? c + ahead : c + behind);
    const order: number[] = [];
    for (let d = 0; d <= Math.max(ahead, behind); d++) {
      const fwd = c + d * direction;
      const back = c - d * direction;
      if (d <= ahead && fwd >= lo && fwd <= hi) order.push(fwd);
      // behind: only every second step while we are still close, so "ahead" wins
      if (d > 0 && d <= behind && back >= lo && back <= hi && (d <= 8 || d % 2 === 0)) order.push(back);
    }
    this.queue = order.filter((i) => !this.blobs.has(i) && !this.jobs.has(i) && !this.failed.has(i));
    // Requests that are far outside the new range are not needed any more.
    const margin = 30;
    for (const [i, job] of this.jobs) {
      if (i < lo - margin || i > hi + margin) {
        job.controller.abort();
        this.jobs.delete(i);
      }
    }
    this.trim();
    this.pump();
  }

  /** The bytes of a frame: from memory, from a running download, or downloaded now. */
  async take(index: number, signal: AbortSignal): Promise<Blob> {
    const cached = this.blobs.get(index);
    if (cached) return cached;
    let job = this.jobs.get(index);
    if (!job) job = this.start(index);
    return await new Promise<Blob>((resolve, reject) => {
      if (signal.aborted) return reject(abortError());
      const onAbort = () => reject(abortError());
      signal.addEventListener("abort", onAbort, { once: true });
      job!.promise.then(
        (blob) => { signal.removeEventListener("abort", onAbort); resolve(blob); },
        (error: unknown) => { signal.removeEventListener("abort", onAbort); reject(error); },
      );
    });
  }

  dispose() {
    this.disposed = true;
    for (const job of this.jobs.values()) job.controller.abort();
    this.jobs.clear();
    this.blobs.clear();
    this.bytes = 0;
    this.queue = [];
  }

  private pump() {
    while (!this.disposed && this.jobs.size < this.opts.concurrency && this.queue.length) {
      const i = this.queue.shift()!;
      if (this.blobs.has(i) || this.jobs.has(i) || this.failed.has(i)) continue;
      this.start(i).promise.catch(() => { /* handled in start */ });
    }
  }

  private start(index: number): Job {
    const controller = new AbortController();
    const promise = (async () => {
      const response = await fetch(this.opts.url(index), { signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const type = response.headers.get("content-type") ?? "";
      if (type.includes("text/html")) throw new Error("Kein Bild (HTML-Antwort)");
      return await response.blob();
    })();
    const job: Job = { promise, controller };
    this.jobs.set(index, job);
    promise.then(
      (blob) => {
        if (this.jobs.get(index) === job) this.jobs.delete(index);
        if (!this.disposed && !this.blobs.has(index)) {
          this.blobs.set(index, blob);
          this.bytes += blob.size;
          this.trim();
        }
        this.pump();
      },
      (error: unknown) => {
        if (this.jobs.get(index) === job) this.jobs.delete(index);
        if (!(error instanceof Error && error.name === "AbortError")) this.failed.add(index);
        this.pump();
      },
    );
    return job;
  }

  /** Drop the frames furthest from the current position until we are under the byte limit. */
  private trim() {
    if (this.bytes <= this.opts.maxBytes) return;
    const c = this.center;
    const byDistance = [...this.blobs.keys()].sort((a, b) => Math.abs(b - c) - Math.abs(a - c));
    for (const i of byDistance) {
      if (this.bytes <= this.opts.maxBytes * 0.9) break;
      this.bytes -= this.blobs.get(i)!.size;
      this.blobs.delete(i);
    }
  }
}
