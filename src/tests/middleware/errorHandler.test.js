/**
 * Error Handler Middleware Tests
 */

const { errorHandler } = require('../../middleware/errorHandler');

describe('Error Handler Middleware', () => {
    let req, res, next;

    beforeEach(() => {
        req = {};
        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn()
        };
        next = jest.fn();
    });

    it('should handle validation errors', () => {
        const error = new Error('Validation failed');
        error.name = 'ValidationError';
        error.errors = {
            email: { message: 'Invalid email' }
        };

        errorHandler(error, req, res, next);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalled();
    });

    it('should handle duplicate key errors', () => {
        const error = new Error('Duplicate key');
        error.code = 11000;

        errorHandler(error, req, res, next);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalled();
    });

    it('should handle JWT errors', () => {
        const error = new Error('Invalid token');
        error.name = 'JsonWebTokenError';

        errorHandler(error, req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalled();
    });

    it('should handle generic errors', () => {
        const error = new Error('Something went wrong');

        errorHandler(error, req, res, next);

        expect(res.status).toHaveBeenCalled();
        expect(res.json).toHaveBeenCalled();
    });

    it('should handle errors with custom status codes', () => {
        const error = new Error('Not found');
        error.statusCode = 404;

        errorHandler(error, req, res, next);

        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalled();
    });
});
