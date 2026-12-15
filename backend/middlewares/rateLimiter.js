import rateLimit from "express-rate-limit";

// Local testing only: start the server with DISABLE_RATE_LIMIT=true to turn both limits off.
const skipRateLimit = () =>
    ['development', 'test'].includes(process.env.NODE_ENV) &&
    process.env.DISABLE_RATE_LIMIT === "true";

export const globalRateLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    skip: skipRateLimit,
    message: { message: "Too many requests. Try again later." }
})

export const loginRateLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 50,
    skip: skipRateLimit,
    message: { message: "Too many login attempts. Try again later." }
})
