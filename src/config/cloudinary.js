const cloudinary = require('cloudinary').v2;
const logger = require('../utils/logger');

/**
 * Validates Cloudinary and media storage configuration contracts.
 * 
 * Supported Valid Forms:
 * - Config A: CLOUDINARY_URL set and non-empty
 * - Config B: CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET all set and non-empty
 * 
 * Production Rules:
 * - NODE_ENV=production requires STORAGE_PROVIDER=cloudinary (or defaults to 'cloudinary').
 * - Missing or incomplete configuration in production causes validation failure.
 * - Incomplete explicit variables (1 or 2 set) produce an explicit configuration error.
 * 
 * Development/Test Rules:
 * - NODE_ENV=development|test permits STORAGE_PROVIDER=local.
 * - If STORAGE_PROVIDER=cloudinary, valid Cloudinary config (Config A or B) is required.
 * 
 * @param {Object} [env=process.env] - Environment variables object (for testability)
 * @returns {{ valid: boolean, provider: string, configType?: 'URL'|'EXPLICIT', error?: string }}
 */
function validateMediaStorageConfig(env = process.env) {
    const isProduction = env.NODE_ENV === 'production';
    const storageProvider = env.STORAGE_PROVIDER || (isProduction ? 'cloudinary' : 'local');

    // Production requirement: STORAGE_PROVIDER MUST be 'cloudinary'
    if (isProduction && storageProvider !== 'cloudinary') {
        return {
            valid: false,
            provider: storageProvider,
            error: `FATAL: STORAGE_PROVIDER must be 'cloudinary' in production (got '${storageProvider}')`
        };
    }

    // Check Config A (CLOUDINARY_URL)
    const hasUrl = Boolean(env.CLOUDINARY_URL && String(env.CLOUDINARY_URL).trim() !== '');

    // Check Config B (Explicit variables)
    const cloudName = env.CLOUDINARY_CLOUD_NAME && String(env.CLOUDINARY_CLOUD_NAME).trim();
    const apiKey = env.CLOUDINARY_API_KEY && String(env.CLOUDINARY_API_KEY).trim();
    const apiSecret = env.CLOUDINARY_API_SECRET && String(env.CLOUDINARY_API_SECRET).trim();

    const explicitCount = (cloudName ? 1 : 0) + (apiKey ? 1 : 0) + (apiSecret ? 1 : 0);
    const hasFullExplicit = explicitCount === 3;
    const hasPartialExplicit = explicitCount > 0 && explicitCount < 3;

    // Incomplete explicit configuration error
    if (hasPartialExplicit && !hasUrl) {
        return {
            valid: false,
            provider: storageProvider,
            error: 'FATAL: Cloudinary explicit configuration incomplete. CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET must all be set.'
        };
    }

    const hasValidCloudinaryConfig = hasUrl || hasFullExplicit;

    if (storageProvider === 'cloudinary') {
        if (!hasValidCloudinaryConfig) {
            return {
                valid: false,
                provider: 'cloudinary',
                error: 'FATAL: Cloudinary storage configuration required when STORAGE_PROVIDER=cloudinary.'
            };
        }
        return {
            valid: true,
            provider: 'cloudinary',
            configType: hasUrl ? 'URL' : 'EXPLICIT'
        };
    }

    // Local provider (permitted in development/test)
    return {
        valid: true,
        provider: 'local'
    };
}

/**
 * Configure Cloudinary SDK based on env configuration
 * @param {Object} [env=process.env]
 */
function initCloudinary(env = process.env) {
    const validation = validateMediaStorageConfig(env);
    if (!validation.valid) {
        throw new Error(validation.error);
    }

    if (validation.provider === 'cloudinary') {
        if (env.CLOUDINARY_URL && String(env.CLOUDINARY_URL).trim() !== '') {
            const urlStr = String(env.CLOUDINARY_URL).trim();
            const match = urlStr.match(/^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/);
            if (match) {
                cloudinary.config({
                    api_key: match[1],
                    api_secret: match[2],
                    cloud_name: match[3]
                });
            } else {
                cloudinary.config({ cloudinary_url: urlStr });
            }
        } else {
            cloudinary.config({
                cloud_name: env.CLOUDINARY_CLOUD_NAME,
                api_key: env.CLOUDINARY_API_KEY,
                api_secret: env.CLOUDINARY_API_SECRET,
            });
        }
    }

    return cloudinary;
}

// Auto-configure if possible without throwing on import in dev/test
if (process.env.CLOUDINARY_URL || (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET)) {
    try {
        initCloudinary();
    } catch (e) {
        // Ignore auto-init errors during raw module import in non-prod environments
    }
}

cloudinary.validateMediaStorageConfig = validateMediaStorageConfig;
cloudinary.initCloudinary = initCloudinary;

function isCloudinaryConfigured(env = process.env) {
    const hasUrl = Boolean(env.CLOUDINARY_URL && String(env.CLOUDINARY_URL).trim() !== '');
    const hasExplicit = Boolean(
        env.CLOUDINARY_CLOUD_NAME && String(env.CLOUDINARY_CLOUD_NAME).trim() &&
        env.CLOUDINARY_API_KEY && String(env.CLOUDINARY_API_KEY).trim() &&
        env.CLOUDINARY_API_SECRET && String(env.CLOUDINARY_API_SECRET).trim()
    );
    return hasUrl || hasExplicit;
}

async function uploadFileToCloudinary(file, folder = 'websocket_app/uploads') {
    if (!file || !isCloudinaryConfigured()) return null;
    const fs = require('fs');
    initCloudinary();
    try {
        let result;
        if (file.path) {
            result = await cloudinary.uploader.upload(file.path, {
                resource_type: 'auto',
                folder,
            });
        } else if (file.buffer) {
            result = await new Promise((resolve, reject) => {
                const stream = cloudinary.uploader.upload_stream(
                    { resource_type: 'auto', folder },
                    (err, res) => (err ? reject(err) : resolve(res))
                );
                stream.end(file.buffer);
            });
        }
        return result?.secure_url || result?.url || null;
    } finally {
        if (file.path) {
            fs.promises.unlink(file.path).catch(() => {});
        }
    }
}

cloudinary.isCloudinaryConfigured = isCloudinaryConfigured;
cloudinary.uploadFileToCloudinary = uploadFileToCloudinary;

module.exports = cloudinary;

