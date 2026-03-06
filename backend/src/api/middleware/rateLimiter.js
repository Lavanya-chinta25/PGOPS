import rateLimit from 'express-rate-limit';

const rateLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: parseInt(process.env.DEMO_RATE_LIMIT_PER_HOUR ?? '60'),
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, error: 'Too many requests. Please try again later.' },
});

export default rateLimiter;
