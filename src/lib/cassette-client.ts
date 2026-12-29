import {
  createReplay,
  cassetteJson,
  cassetteLimits,
  CassetteError,
  type Cassette,
  type CassetteMethod,
  type ReplayProbe,
} from "./cassette-engine";

async function requestJson(request: Request) {
  const reader = request.body!.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  // Unblock the reservation queue even if the body stream never closes.
  const cancel = () => {
    void reader.cancel().catch(() => {});
  };
  request.signal.addEventListener("abort", cancel, { once: true });
  let body = "",
    bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      request.signal.throwIfAborted();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > cassetteLimits.body) throw new CassetteError("limit");
      body += decoder.decode(value, { stream: true });
    }
    return bytes === 0 ? undefined : cassetteJson(body + decoder.decode());
  } catch (error) {
    if (!request.signal.aborted) cancel();
    throw error;
  } finally {
    request.signal.removeEventListener("abort", cancel);
    reader.releaseLock();
  }
}
// Reject the caller immediately while keeping the reservation queue in order.
function waitForTurn<T>(turn: Promise<T>, signal?: AbortSignal) {
  if (!signal) return turn;
  if (signal.aborted) return Promise.reject(signal.reason);
  return new Promise<T>((resolve, reject) => {
    const abort = () => reject(signal.reason);
    signal.addEventListener("abort", abort, { once: true });
    turn
      .then(resolve, reject)
      .finally(() => signal.removeEventListener("abort", abort));
  });
}

function sleep(ms: number, signal?: AbortSignal) {
  if (signal?.aborted) return Promise.reject(signal.reason);
  if (!ms) return Promise.resolve();
  return new Promise<void>((resolve, reject) => {
    function abort() {
      clearTimeout(timer);
      reject(signal!.reason);
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", abort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", abort, { once: true });
  });
}

type Route = {
  request(): { method(): string; url(): string; postData(): string | null };
  fulfill(options: {
    status: number;
    body?: string;
    contentType?: string;
  }): Promise<void>;
  abort(): Promise<void>;
};
// The generated adapters deliberately have no upstream transport.
export function createReplayClient(project: Cassette, delays = false) {
  const player = createReplay(project);
  // Reserve responses in call order even if reading POST bodies finishes later.
  let pending = Promise.resolve();
  function reserve(read: () => Promise<ReplayProbe>, signal?: AbortSignal) {
    const turn = pending.then(async () => {
      signal?.throwIfAborted();
      const probe = await read();
      signal?.throwIfAborted();
      const decision = player.play(probe);
      if (decision.outcome !== "hit")
        throw new Error("Replay " + decision.outcome);
      return decision;
    });
    pending = turn.then(
      () => {},
      () => {},
    );
    return waitForTurn(turn, signal).then(async (d) => {
      if (delays) await sleep(d.delayMs, signal);
      return d;
    });
  }
  async function replayFetch(input: RequestInfo | URL, init?: RequestInit) {
    const url =
      typeof input === "string" && /^\/(?!\/)/.test(input)
        ? new URL(input, "https://cassette.invalid")
        : input;
    const request = new Request(url, init);
    const result = await reserve(async () => {
      const probe: ReplayProbe = {
        method: request.method as CassetteMethod,
        url: request.url,
      };
      if (request.body) {
        const body = await requestJson(request);
        if (body !== undefined) probe.body = body;
      }
      return probe;
    }, request.signal);
    return new Response(result.response || null, {
      status: result.status!,
      headers: result.response ? { "content-type": "application/json" } : {},
    });
  }
  async function route(handle: Route) {
    let result;
    try {
      result = await reserve(async () => {
        const request = handle.request();
        const probe: ReplayProbe = {
          method: request.method() as CassetteMethod,
          url: request.url(),
        };
        const raw = request.postData();
        if (raw !== null && raw !== "") probe.body = cassetteJson(raw);
        return probe;
      });
    } catch {
      return handle.abort();
    }
    return handle.fulfill({
      status: result.status!,
      ...(result.response
        ? { body: result.response, contentType: "application/json" }
        : {}),
    });
  }
  return {
    fetch: replayFetch,
    route,
    report: player.report,
    reset: player.reset,
  };
}
