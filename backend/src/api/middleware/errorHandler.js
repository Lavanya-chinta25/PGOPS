import logger from './logger.js';

/**
 * Global Express error handler middleware.
 * Catches all errors thrown within route handlers and returns a structured JSON response.
 *
 * @param {Error} err - The error object
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
const errorHandler = (err, req, res, next) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || 'An unexpected internal server error occurred.';

    logger.error('Unhandled error', {
        status,
        message,
        path: req.originalUrl,
        method: req.method,
        stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    });

    res.status(status).json({
        success: false,
        error: {
            message,
            ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
        },
    });
};

export default errorHandler;
