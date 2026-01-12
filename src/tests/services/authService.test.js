/**
 * Auth Service Tests - Focused on actual implementation
 */

const authService = require('../../services/authService');
const jwt = require('jsonwebtoken');

describe('Auth Service', () => {
    const mockUser = {
        _id: '507f1f77bcf86cd799439011',
        email: 'test@example.com',
        handle: 'testuser',
        role: 'user'
    };

    describe('generateAccessToken', () => {
        test('should generate valid JWT token', () => {
            const token = authService.generateAccessToken(mockUser);
            
            expect(token).toBeDefined();
            expect(typeof token).toBe('string');
            
            const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
            expect(decoded.id).toBe(mockUser._id);
            expect(decoded.email).toBe(mockUser.email);
        });

        test('should include expiration', () => {
            const token = authService.generateAccessToken(mockUser);
            const decoded = jwt.decode(token);
            
            expect(decoded.exp).toBeDefined();
            expect(decoded.exp).toBeGreaterThan(Date.now() / 1000);
        });
    });

    describe('generateRefreshToken', () => {
        test('should generate refresh token', () => {
            const token = authService.generateRefreshToken(mockUser);
            
            expect(token).toBeDefined();
            const decoded = jwt.decode(token);
            expect(decoded.type).toBe('refresh');
        });
    });

    describe('generateVerificationToken', () => {
        test('should generate random hex token', () => {
            const token = authService.generateVerificationToken();
            
            expect(token).toBeDefined();
            expect(token.length).toBe(64); // 32 bytes = 64 hex chars
            expect(token).toMatch(/^[0-9a-f]+$/);
        });

        test('should generate unique tokens', () => {
            const token1 = authService.generateVerificationToken();
            const token2 = authService.generateVerificationToken();
            
            expect(token1).not.toBe(token2);
        });
    });

    describe('generatePasswordResetToken', () => {
        test('should generate reset token', () => {
            const token = authService.generatePasswordResetToken();
            
            expect(token).toBeDefined();
            expect(token.length).toBe(64);
        });
    });

    describe('hashPassword', () => {
        test('should hash password', async () => {
            const password = 'Password123!';
            const hashed = await authService.hashPassword(password);
            
            expect(hashed).toBeDefined();
            expect(hashed).not.toBe(password);
            expect(hashed.length).toBeGreaterThan(20);
        });

        test('should generate different hashes for same password', async () => {
            const password = 'Password123!';
            const hash1 = await authService.hashPassword(password);
            const hash2 = await authService.hashPassword(password);
            
            expect(hash1).not.toBe(hash2);
        });
    });

    describe('comparePassword', () => {
        test('should return true for correct password', async () => {
            const password = 'Password123!';
            const hashed = await authService.hashPassword(password);
            const isMatch = await authService.comparePassword(password, hashed);
            
            expect(isMatch).toBe(true);
        });

        test('should return false for incorrect password', async () => {
            const password = 'Password123!';
            const hashed = await authService.hashPassword(password);
            const isMatch = await authService.comparePassword('WrongPassword!', hashed);
            
            expect(isMatch).toBe(false);
        });
    });

    describe('verifyToken', () => {
        test('should verify valid token', () => {
            const token = authService.generateAccessToken(mockUser);
            const decoded = authService.verifyToken(token);
            
            expect(decoded.id).toBe(mockUser._id);
        });

        test('should throw on invalid token', () => {
            expect(() => {
                authService.verifyToken('invalid.token.here');
            }).toThrow();
        });
    });

    describe('decodeToken', () => {
        test('should decode token without verification', () => {
            const token = authService.generateAccessToken(mockUser);
            const decoded = authService.decodeToken(token);
            
            expect(decoded.id).toBe(mockUser._id);
            expect(decoded.email).toBe(mockUser.email);
        });
    });

    describe('validatePasswordStrength', () => {
        test('should accept strong passwords', () => {
            const result = authService.validatePasswordStrength('Password123!');
            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
        });

        test('should reject short passwords', () => {
            const result = authService.validatePasswordStrength('Pass1!');
            expect(result.isValid).toBe(false);
            expect(result.errors.length).toBeGreaterThan(0);
        });

        test('should reject passwords without uppercase', () => {
            const result = authService.validatePasswordStrength('password123!');
            expect(result.isValid).toBe(false);
        });

        test('should reject passwords without lowercase', () => {
            const result = authService.validatePasswordStrength('PASSWORD123!');
            expect(result.isValid).toBe(false);
        });

        test('should reject passwords without numbers', () => {
            const result = authService.validatePasswordStrength('Password!');
            expect(result.isValid).toBe(false);
        });

        test('should reject passwords without special characters', () => {
            const result = authService.validatePasswordStrength('Password123');
            expect(result.isValid).toBe(false);
        });
    });

    describe('generateSecureRandom', () => {
        test('should generate random string of default length', () => {
            const random = authService.generateSecureRandom();
            expect(random.length).toBe(64); // 32 bytes = 64 hex
        });

        test('should generate random string of custom length', () => {
            const random = authService.generateSecureRandom(16);
            expect(random.length).toBe(32); // 16 bytes = 32 hex
        });

        test('should generate unique strings', () => {
            const random1 = authService.generateSecureRandom();
            const random2 = authService.generateSecureRandom();
            expect(random1).not.toBe(random2);
        });
    });
});
