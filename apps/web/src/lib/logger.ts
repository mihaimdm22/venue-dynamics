import pino from "pino";

/** Structured logger (Node runtime). Use in route handlers / server code. */
export const logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
  redact: ["req.headers.authorization", "*.apiKey", "*.password"],
});
