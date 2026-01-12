/**
 * Error Utilities Tests
 */

const {
    APIError,
    ValidationError,
    AuthenticationError,
    AuthorizationError,
    NotFoundError,
    ConflictError
} = require('../../utils/errors');

describe('Error Utilities', () => {
    describe('APIError', () => {
        test('should create API error with default values', () => {
            const error = new APIError('Test error');
            
            expect(error.message).toBe('Test error');
            expect(error.statusCode).toBe(500);
            expect(error.isOperational).toBe(true);
            expect(error.status).toBe('error');
            expect(error instanceof Error).toBe(true);
        });

        test('should create API error with custom status code', () => {
            const error = new APIError('Bad request', 400);
            
            expect(error.statusCode).toBe(400);
            expect(error.status).toBe('fail');
        });

        test('should set status to fail for 4xx errors', () => {
            const error = new APIError('Not found', 404);
            expect(error.status).toBe('fail');
        });

        test('should set status to error for 5xx errors', () => {
            const error = new APIError('Server error', 500);
            expect(error.status).toBe('error');
        });

        test('should capture stack trace', () => {
            const error = new APIError('Test');
            expect(error.stack).toBeDefined();
        });
    });

    describe('ValidationError', () => {
        test('should create validation error with 400 status', () => {
            const error = new ValidationError('Invalid input');
            
            expect(error.message).toBe('Invalid input');
            expect(error.statusCode).toBe(400);
            expect(error.status).toBe('fail');
            expect(error instanceof APIError).toBe(true);
        });
    });

    describe('AuthenticationError', () => {
        test('should create authentication error with 401 status', () => {
            const error = new AuthenticationError();
            
            expect(error.message).toBe('Authentication failed');
            expect(error.statusCode).toBe(401);
            expect(error.status).toBe('fail');
        });

        test('should accept custom message', () => {
            const error = new AuthenticationError('Invalid token');
            expect(error.message).toBe('Invalid token');
        });
    });

    describe('AuthorizationError', () => {
        test('should create authorization error with 403 status', () => {
            const error = new AuthorizationError();
            
            expect(error.message).toBe('Permission denied');
            expect(error.statusCode).toBe(403);
            expect(error.status).toBe('fail');
        });

        test('should accept custom message', () => {
            const error = new AuthorizationError('Admin only');
            expect(error.message).toBe('Admin only');
        });
    });

    describe('NotFoundError', () => {
        test('should create not found error with 404 status', () => {
            const error = new NotFoundError();
            
            expect(error.message).toBe('Resource not found');
            expect(error.statusCode).toBe(404);
            expect(error.status).toBe('fail');
        });

        test('should accept custom message', () => {
            const error = new NotFoundError('User not found');
            expect(error.message).toBe('User not found');
        });
    });

    describe('ConflictError', () => {
        test('should create conflict error with 409 status', () => {
            const error = new ConflictError('Resource already exists');
            
            expect(error.message).toBe('Resource already exists');
            expect(error.statusCode).toBe(409);
            expect(error.status).toBe('fail');
        });
    });

    describe('Error inheritance', () => {
        test('all custom errors should extend APIError', () => {
            expect(new ValidationError('test') instanceof APIError).toBe(true);
            expect(new AuthenticationError() instanceof APIError).toBe(true);
            expect(new AuthorizationError() instanceof APIError).toBe(true);
            expect(new NotFoundError() instanceof APIError).toBe(true);
            expect(new ConflictError('test') instanceof APIError).toBe(true);
        });

        test('all custom errors should extend Error', () => {
            expect(new APIError('test') instanceof Error).toBe(true);
            expect(new ValidationError('test') instanceof Error).toBe(true);
            expect(new AuthenticationError() instanceof Error).toBe(true);
        });
    });

    describe('isOperational flag', () => {
        test('should default to true', () => {
            const error = new APIError('Test');
            expect(error.isOperational).toBe(true);
        });

        test('should accept false', () => {
            const error = new APIError('Test', 500, false);
            expect(error.isOperational).toBe(false);
        });
    });
});
