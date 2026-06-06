import { logger } from "./logger";

/**
 * Thin request-logging util over the existing `pino` logger. Node runtime only
 * (pino needs Node) — any route handler using `withRequestLog` must export
 * `runtime = "nodejs"`.
 */
export interface RequestLogFields {
  method: string;
  path: string;
  status: number;
  durationMs?: number;
  requestId?: string;
}

/** Emit a single structured request log line. */
export function logRequest(fields: RequestLogFields): void {
  logger.info(fields, "request");
}

type RouteHandler = (req: Request) => Promise<Response> | Response;

/**
 * Wrap a route handler so every response is logged with method/path/status and
 * the wall-clock duration. The handler's response is returned untouched. If the
 * handler throws, a `status: 500` line is still logged and the error re-thrown —
 * the error path is exactly when a request log matters most.
 */
export function withRequestLog(path: string, handler: RouteHandler): RouteHandler {
  return async (req: Request): Promise<Response> => {
    const start = Date.now();
    try {
      const res = await handler(req);
      logRequest({ method: req.method, path, status: res.status, durationMs: Date.now() - start });
      return res;
    } catch (err) {
      logRequest({ method: req.method, path, status: 500, durationMs: Date.now() - start });
      throw err;
    }
  };
}
