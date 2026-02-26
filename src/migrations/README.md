# Dating System Migration Scripts

## Overview

These scripts migrate existing discovery data to the new Dual-Profile Dating System architecture.

## Migration Scripts

### 1. Create Dating Profiles
**File**: `001-create-dating-profiles.js`

Creates DatingProfile records for all users with `discoveryEnabled = true`.

**What it does:**
- Finds all users with discovery enabled
- Creates DatingProfile for each user
- Imports data from User and UserPreference models
- Creates DatingLocation records
- Logs all operations

**Run:**
```bash
node src/migrations/001-create-dating-profiles.js
```

### 2. Update Match References
**File**: `002-update-match-references.js`

Updates Match model to reference DatingProfile instead of User.

**What it does:**
- Finds all matches with old `users` field
- Converts to new `datingProfiles` field
- Updates `unmatchedBy` and `firstMessageBy` references
- Validates all references exist

**Run:**
```bash
node src/migrations/002-update-match-references.js
```

### 3. Update DiscoveryAction References
**File**: `003-update-discovery-action-references.js`

Updates DiscoveryAction model to reference DatingProfile instead of User.

**What it does:**
- Finds all actions with old `actor`/`target` fields
- Converts to new `actorProfile`/`targetProfile` fields
- Validates all references exist

**Run:**
```bash
node src/migrations/003-update-discovery-action-references.js
```

### 4. Run All Migrations
**File**: `run-all-migrations.js`

Orchestrates all migrations in order.

**Run:**
```bash
node src/migrations/run-all-migrations.js
```

**Output:**
```
🚀 Starting Dual-Profile Dating System Migration

📝 Step 1: Creating Dating Profiles...
✅ Created X dating profiles
✅ Created X dating locations

📝 Step 2: Updating Match References...
✅ Updated X matches

📝 Step 3: Updating DiscoveryAction References...
✅ Updated X discovery actions

=== Migration Complete ===
```

### 5. Verify Migration
**File**: `verify-migration.js`

Verifies data integrity after migration.

**Run:**
```bash
node src/migrations/verify-migration.js
```

**Output:**
```
🔍 Starting Data Integrity Verification

📋 Verifying Dating Profiles...
✅ X/X profiles valid

📋 Verifying Dating Locations...
✅ X/X locations valid

📋 Verifying Matches...
✅ X/X matches valid

📋 Verifying Discovery Actions...
✅ X/X actions valid

✅ All data integrity checks passed!
```

## Usage

### Quick Start

```bash
# 1. Backup database first!
mongodump --uri="mongodb://localhost:27017/stitch" --out=./backup-$(date +%Y%m%d)

# 2. Run all migrations
node src/migrations/run-all-migrations.js

# 3. Verify migration
node src/migrations/verify-migration.js
```

### Individual Scripts

Run migrations individually if needed:

```bash
# Step 1: Create profiles
node src/migrations/001-create-dating-profiles.js

# Step 2: Update matches
node src/migrations/002-update-match-references.js

# Step 3: Update actions
node src/migrations/003-update-discovery-action-references.js

# Verify
node src/migrations/verify-migration.js
```

## Environment Variables

Ensure these are set in `.env`:

```bash
MONGODB_URI=mongodb://localhost:27017/stitch
NODE_ENV=development
```

## Safety Features

### Backup Reminder
All scripts remind you to backup before running.

### Idempotent
Scripts can be run multiple times safely:
- Skips existing DatingProfiles
- Only updates records that need updating
- Logs all skipped records

### Comprehensive Logging
All operations are logged:
- Success operations
- Skipped records
- Errors with details

### Verification
Verification script checks:
- All foreign key references exist
- No orphaned records
- Data integrity maintained

## Rollback

If migration fails or causes issues:

```bash
# Restore from backup
mongorestore --uri="mongodb://localhost:27017/stitch" --drop ./backup-YYYYMMDD/
```

## Troubleshooting

### Issue: "DatingProfile already exists"

**Cause:** Migration was run before  
**Solution:** This is safe to ignore. Script skips existing profiles.

### Issue: "DatingProfile not found for user"

**Cause:** User doesn't have discovery enabled  
**Solution:** This is expected. Only users with `discoveryEnabled = true` get profiles.

### Issue: "MongoDB connection failed"

**Cause:** Database not running or wrong URI  
**Solution:** 
1. Check MongoDB is running: `mongosh`
2. Verify `MONGODB_URI` in `.env`
3. Check network connectivity

### Issue: "Reference not found"

**Cause:** Data inconsistency in database  
**Solution:**
1. Check verification output for details
2. Fix data manually
3. Re-run migration

## Migration Statistics

After running, you'll see:

```
=== Migration Summary ===
Users processed: X
Profiles created: X
Locations created: X
Skipped: X
Errors: X
```

**Skipped records** are normal:
- Users without discovery enabled
- Profiles that already exist
- Invalid data

**Errors** should be investigated:
- Check error logs
- Fix data issues
- Re-run migration

## Testing

### Test on Development First

```bash
# Use development database
export MONGODB_URI="mongodb://localhost:27017/stitch-dev"
node src/migrations/run-all-migrations.js
```

### Test on Staging

```bash
# Use staging database
export MONGODB_URI="mongodb://staging-server/stitch"
node src/migrations/run-all-migrations.js
```

### Production

Only run on production after successful staging migration:

```bash
# Backup first!
mongodump --uri="$PRODUCTION_MONGODB_URI" --out=./prod-backup-$(date +%Y%m%d-%H%M%S)

# Run migration
export MONGODB_URI="$PRODUCTION_MONGODB_URI"
node src/migrations/run-all-migrations.js

# Verify
node src/migrations/verify-migration.js
```

## Support

For issues or questions:
- Check [Deployment Guide](../../docs/DATING_DEPLOYMENT_GUIDE.md)
- Check [API Documentation](../../docs/DATING_API_DOCUMENTATION.md)
- Contact development team

## Migration Checklist

Before running migration:
- [ ] Database backup completed
- [ ] Tested on development
- [ ] Tested on staging
- [ ] Team notified
- [ ] Rollback plan ready

After running migration:
- [ ] Verification passed
- [ ] No errors in logs
- [ ] Test endpoints work
- [ ] Frontend works
- [ ] WebSocket events work

---

**Last Updated:** February 24, 2026  
**Version:** 1.0.0
