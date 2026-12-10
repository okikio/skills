/** Caller-selected listener settings and the signal that owns its lifetime. */
export interface Options {
  /** Port forwarded directly to Deno.serve without an extra validation layer. */
  readonly port: number;
  /** Optional caller-owned cancellation signal used to stop the server. */
  readonly signal?: AbortSignal;
}

/**
 * Return a fixed /health/ready example response and 404 for other paths.
 * This handler demonstrates routing; it does not probe application dependencies.
 */
export function handle(request: Request): Response {
  const url = new URL(request.url);
  if (url.pathname === "/health/ready") {
    return Response.json({ status: "ready" });
  }
  return new Response("Not Found", { status: 404 });
}

/** Start the example HTTP listener and return its handle for caller-owned cleanup. */
export function start(options: Options): Deno.HttpServer<Deno.NetAddr> {
  return Deno.serve(
    { port: options.port, signal: options.signal },
    handle,
  );
}

if (import.meta.main) {
  const controller = new AbortController();
  /** Requests listener shutdown while allowing Deno to finish active cleanup. */
  const stop = () => controller.abort();
  Deno.addSignalListener("SIGINT", stop);
  try {
    const server = start({ port: 8000, signal: controller.signal });
    await server.finished;
  } finally {
    Deno.removeSignalListener("SIGINT", stop);
  }
}
