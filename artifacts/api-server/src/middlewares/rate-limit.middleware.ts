import rateLimit, { ipKeyGenerator } from "express-rate-limit";

const isProd = process.env.NODE_ENV === "production";

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isProd ? 20 : 200,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => ipKeyGenerator(req as any),
  message: { error: "Too many requests", message: "Too many auth attempts. Try again in 15 minutes." },
  skip: (req) => req.method === "OPTIONS",
});

export const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: isProd ? 10 : 100,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => ipKeyGenerator(req as any),
  message: { error: "Too many requests", message: "Too many registration attempts. Try again later." },
});

export const tradeLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: isProd ? 300 : 5000,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => (req as any).userId ?? ipKeyGenerator(req as any),
  message: { error: "Too many requests", message: "Order rate limit exceeded. Slow down." },
});

export const withdrawLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: isProd ? 10 : 100,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => (req as any).userId ?? ipKeyGenerator(req as any),
  message: { error: "Too many requests", message: "Withdrawal rate limit exceeded." },
});

export const marketDataLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: isProd ? 600 : 10000,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => ipKeyGenerator(req as any),
  message: { error: "Too many requests", message: "Market data rate limit exceeded." },
});

export const globalApiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: isProd ? 1000 : 20000,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => ipKeyGenerator(req as any),
  message: { error: "Too many requests", message: "Global rate limit exceeded." },
  skip: (req) => req.path === "/api/healthz",
});
