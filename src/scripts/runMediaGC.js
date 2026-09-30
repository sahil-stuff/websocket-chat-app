/**
 * CLI Runner for Media Garbage Collection (Phase 6E)
 * 
 * Usage:
 *   node src/scripts/runMediaGC.js [--dry-run] [--grace-hours=48] [--batch-size=1000]
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const mongoose = require('mongoose');
const mediaGarbageCollectionService = require('../services/mediaGarbageCollectionService');

async function main() {
    const args = process.argv.slice(2);
    const dryRun = args.includes('--dry-run');
    
    let graceHours = 48;
    const graceArg = args.find(a => a.startsWith('--grace-hours='));
    if (graceArg) {
        graceHours = parseFloat(graceArg.split('=')[1]) || 48;
    }

    let batchSize = 1000;
    const batchArg = args.find(a => a.startsWith('--batch-size='));
    if (batchArg) {
        batchSize = parseInt(batchArg.split('=')[1]) || 1000;
    }

    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat';

    console.log(`Connecting to MongoDB at ${mongoUri}...`);
    await mongoose.connect(mongoUri);

    console.log(`\nStarting Server Media Garbage Collector...`);
    console.log(`Mode: ${dryRun ? 'DRY-RUN (NO DELETIONS)' : 'LIVE EXECUTION'}`);
    console.log(`Retention Grace Period: ${graceHours} hours`);
    console.log(`Batch Size: ${batchSize}\n`);

    const stats = await mediaGarbageCollectionService.runGarbageCollection({
        gracePeriodMs: graceHours * 60 * 60 * 1000,
        dryRun,
        batchSize
    });

    console.log('\n===== MEDIA GARBAGE COLLECTION SUMMARY =====');
    console.log(`Total Candidates Scanned: ${stats.totalMediaScanned}`);
    console.log(`Claims Acquired:          ${stats.claimsAcquired}`);
    console.log(`Claims Released (Refs):   ${stats.claimsReleased}`);
    console.log(`Orphans Deleted/WouldDel: ${stats.orphansDeleted}`);
    console.log(`Bytes Freed/WouldFree:   ${stats.bytesFreed} bytes (${(stats.bytesFreed / (1024 * 1024)).toFixed(2)} MB)`);
    console.log(`Provider Failures:        ${stats.providerFailures}`);
    console.log(`Untracked Disk Files:     ${stats.untrackedFilesFound} (${(stats.untrackedBytesPreserved / (1024 * 1024)).toFixed(2)} MB preserved)`);
    console.log(`Duration:                 ${stats.durationMs} ms`);
    console.log('============================================\n');

    await mongoose.disconnect();
    process.exit(0);
}

if (require.main === module) {
    main().catch(err => {
        console.error('GC Execution Error:', err);
        process.exit(1);
    });
}
