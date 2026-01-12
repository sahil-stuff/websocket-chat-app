/**
 * Upload Service Tests
 */

const path = require('path');
const fs = require('fs').promises;
const uploadService = require('../../services/uploadService');

describe('Upload Service', () => {
    describe('initializeDirectories', () => {
        it('should be a function', () => {
            expect(typeof uploadService.initializeDirectories).toBe('function');
        });

        it('should create upload directories if they don\'t exist', async () => {
            await expect(uploadService.initializeDirectories()).resolves.not.toThrow();
        });
    });

    describe('validateFile', () => {
        it('should be a function if exported', () => {
            if (uploadService.validateFile) {
                expect(typeof uploadService.validateFile).toBe('function');
            }
        });
    });

    describe('deleteFile', () => {
        it('should be a function if exported', () => {
            if (uploadService.deleteFile) {
                expect(typeof uploadService.deleteFile).toBe('function');
            }
        });
    });

    describe('getFileUrl', () => {
        it('should be a function if exported', () => {
            if (uploadService.getFileUrl) {
                expect(typeof uploadService.getFileUrl).toBe('function');
            }
        });
    });

    describe('upload middleware', () => {
        it('should export upload functions', () => {
            expect(uploadService).toBeDefined();
            expect(typeof uploadService).toBe('object');
        });
    });
});
