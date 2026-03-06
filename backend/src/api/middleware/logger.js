import winston from 'winston';
import config from '../../config/index.js';

const { combine, timestamp, printf, colorize, json } = winston.format;

/** Human-readable log format for development */
const devFormat = combine(
    colorize(),
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    printf(({ level, message, timestamp, ...meta }) => {
        const metaStr = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : '';
        return `${timestamp} [${level}]: ${message}${metaStr}`;
    })
);

/** JSON structured log format for production */
const prodFormat = combine(timestamp(), json());

/**
 * Winston logger instance.
 * - Development: colourised, human-readable console output
 * - Production: structured JSON to stdout
 */
const logger = winston.createLogger({
    level: config.app.nodeEnv === 'production' ? 'info' : 'debug',
    format: config.app.nodeEnv === 'production' ? prodFormat : devFormat,
    transports: [new winston.transports.Console()],
});

/**
 * Express request/response logger middleware.
 * Logs method, URL, status code, and response time.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export const requestLogger = (req, res, next) => {
    const start = Date.now();

    res.on('finish', () => {
        const duration = Date.now() - start;
        logger.info(`${req.method} ${req.originalUrl}`, {
            status: res.statusCode,
            durationMs: duration,
            ip: req.ip,
        });
    });

    next();
};

export default logger;
