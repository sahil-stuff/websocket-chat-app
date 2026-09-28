/**
 * Phase 7B.1 — Backend Production Fail-Fast & Cloudinary Provider Foundation Test Suite
 */

const cloudinary = require('../src/config/cloudinary');
const mediaStorageService = require('../src/services/mediaStorageService');

function runPhase7B1Tests() {
    console.log('=== Starting Phase 7B.1 Cloudinary Provider Foundation & Fail-Fast Test Suite ===\n');

    let testCount = 0;
    let passedCount = 0;

    function assert(condition, message) {
        testCount++;
        if (condition) {
            passedCount++;
            console.log(`  ✅ Test ${testCount}: ${message}`);
        } else {
            console.error(`  ❌ Test ${testCount} FAILED: ${message}`);
            throw new Error(`Assertion failed: ${message}`);
        }
    }

    try {
        // --- TC-7B-01A: Valid CLOUDINARY_URL Configuration ---
        const envConfigA = {
            NODE_ENV: 'production',
            STORAGE_PROVIDER: 'cloudinary',
            CLOUDINARY_URL: 'cloudinary://123456789:test_secret@test_cloud'
        };
        const resA = cloudinary.validateMediaStorageConfig(envConfigA);
        assert(resA.valid === true, 'TC-7B-01A: Valid CLOUDINARY_URL configuration returns valid: true');
        assert(resA.provider === 'cloudinary', 'TC-7B-01A: Provider is "cloudinary"');
        assert(resA.configType === 'URL', 'TC-7B-01A: Config type identified as "URL"');

        // --- TC-7B-01B: Valid Explicit Variables Configuration ---
        const envConfigB = {
            NODE_ENV: 'production',
            STORAGE_PROVIDER: 'cloudinary',
            CLOUDINARY_CLOUD_NAME: 'test_cloud',
            CLOUDINARY_API_KEY: '123456789',
            CLOUDINARY_API_SECRET: 'test_secret'
        };
        const resB = cloudinary.validateMediaStorageConfig(envConfigB);
        assert(resB.valid === true, 'TC-7B-01B: Valid explicit 3-variable configuration returns valid: true');
        assert(resB.provider === 'cloudinary', 'TC-7B-01B: Provider is "cloudinary"');
        assert(resB.configType === 'EXPLICIT', 'TC-7B-01B: Config type identified as "EXPLICIT"');

        // --- TC-7B-01C: Incomplete Explicit Variables Failure ---
        const envConfigC = {
            NODE_ENV: 'production',
            STORAGE_PROVIDER: 'cloudinary',
            CLOUDINARY_CLOUD_NAME: 'test_cloud'
            // CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET intentionally missing
        };
        const resC = cloudinary.validateMediaStorageConfig(envConfigC);
        assert(resC.valid === false, 'TC-7B-01C: Incomplete explicit variables configuration returns valid: false');
        assert(resC.error.includes('CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET must all be set'), 'TC-7B-01C: Error explicitly mentions incomplete explicit variables');

        // --- TC-7B-01D: Missing Configuration Failure ---
        const envConfigD = {
            NODE_ENV: 'production',
            STORAGE_PROVIDER: 'cloudinary'
            // Zero Cloudinary variables set
        };
        const resD = cloudinary.validateMediaStorageConfig(envConfigD);
        assert(resD.valid === false, 'TC-7B-01D: Missing configuration returns valid: false');
        assert(resD.error.includes('Cloudinary storage configuration required'), 'TC-7B-01D: Error explicitly mentions missing Cloudinary configuration');

        // --- Test: Production STORAGE_PROVIDER=local Rejection ---
        const envLocalProd = {
            NODE_ENV: 'production',
            STORAGE_PROVIDER: 'local'
        };
        const resLocalProd = cloudinary.validateMediaStorageConfig(envLocalProd);
        assert(resLocalProd.valid === false, 'Production mode rejects STORAGE_PROVIDER=local');
        assert(resLocalProd.error.includes('STORAGE_PROVIDER must be \'cloudinary\' in production'), 'Error explicitly rejects local provider in production');

        // --- Test: Development/Test Local Provider Compatibility ---
        const envDevLocal = {
            NODE_ENV: 'development',
            STORAGE_PROVIDER: 'local'
        };
        const resDevLocal = cloudinary.validateMediaStorageConfig(envDevLocal);
        assert(resDevLocal.valid === true, 'Development mode permits STORAGE_PROVIDER=local');
        assert(resDevLocal.provider === 'local', 'Provider is "local" in development');

        const envTestLocal = {
            NODE_ENV: 'test'
            // STORAGE_PROVIDER omitted defaults to 'local' in test
        };
        const resTestLocal = cloudinary.validateMediaStorageConfig(envTestLocal);
        assert(resTestLocal.valid === true, 'Test mode permits default STORAGE_PROVIDER=local');
        assert(resTestLocal.provider === 'local', 'Provider defaults to "local" in test');

        // --- Test: mediaStorageService.getStorageProvider Integration ---
        const serviceProviderDev = mediaStorageService.getStorageProvider(envDevLocal);
        assert(serviceProviderDev === 'local', 'mediaStorageService.getStorageProvider returns "local" in dev mode');

        const serviceProviderProdA = mediaStorageService.getStorageProvider(envConfigA);
        assert(serviceProviderProdA === 'cloudinary', 'mediaStorageService.getStorageProvider returns "cloudinary" for Config A in prod mode');

        let serviceErrorThrown = false;
        try {
            mediaStorageService.getStorageProvider(envConfigC);
        } catch (err) {
            serviceErrorThrown = true;
            assert(err.message.includes('incomplete'), 'mediaStorageService.getStorageProvider throws explicit error on incomplete config');
        }
        assert(serviceErrorThrown, 'mediaStorageService.getStorageProvider fails fast on invalid config');

        console.log(`\n🎉 Phase 7B.1 Provider Foundation Test Suite Complete: ${passedCount}/${testCount} PASSED.`);
    } catch (err) {
        console.error(`\n❌ Phase 7B.1 Test Suite Failed: ${err.message}`);
        process.exit(1);
    }
}

if (require.main === module) {
    runPhase7B1Tests();
}

module.exports = { runPhase7B1Tests };
