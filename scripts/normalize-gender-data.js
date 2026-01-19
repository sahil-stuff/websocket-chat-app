/**
 * Migration Script: Normalize Gender Data
 * 
 * This script converts all gender values in the database to lowercase
 * to ensure case-insensitive consistency.
 * 
 * Usage: node scripts/normalize-gender-data.js
 */

const mongoose = require('mongoose');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI;

async function normalizeGenderData() {
    try {
        console.log('🔌 Connecting to MongoDB...');
        await mongoose.connect(MONGODB_URI);
        console.log('✅ Connected to MongoDB');
        
        const User = mongoose.model('User', new mongoose.Schema({}, { strict: false }));
        
        // Find all users with gender values
        console.log('\n🔍 Finding users with gender values...');
        const users = await User.find({ gender: { $exists: true, $ne: null } });
        console.log(`📊 Found ${users.length} users with gender values`);
        
        if (users.length === 0) {
            console.log('✅ No users to update');
            await mongoose.connection.close();
            return;
        }
        
        // Normalize gender values
        console.log('\n🔄 Normalizing gender values...');
        let updatedCount = 0;
        
        for (const user of users) {
            const originalGender = user.gender;
            const normalizedGender = originalGender.toLowerCase();
            
            if (originalGender !== normalizedGender) {
                await User.updateOne(
                    { _id: user._id },
                    { $set: { gender: normalizedGender } }
                );
                console.log(`  ✓ Updated user ${user.email}: "${originalGender}" → "${normalizedGender}"`);
                updatedCount++;
            }
        }
        
        console.log(`\n✅ Migration complete!`);
        console.log(`📊 Updated ${updatedCount} user(s)`);
        console.log(`📊 ${users.length - updatedCount} user(s) already normalized`);
        
        await mongoose.connection.close();
        console.log('🔌 Disconnected from MongoDB');
        
    } catch (error) {
        console.error('❌ Migration failed:', error);
        process.exit(1);
    }
}

// Run migration
normalizeGenderData();
