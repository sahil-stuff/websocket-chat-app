/**
 * Fix Chat Types in Database
 * 
 * This script fixes chats that are marked as "group" but only have 2 participants
 * They should be "individual" chats instead
 */

const mongoose = require('mongoose');
require('dotenv').config();

const Chat = require('./src/models/Chat');

async function fixChatTypes() {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket');
        console.log('✅ Connected to MongoDB');

        // Find all chats marked as group but with only 2 participants
        const incorrectChats = await Chat.find({
            $or: [
                { type: 'group', participants: { $size: 2 } },
                { isGroup: true, participants: { $size: 2 } }
            ]
        });

        console.log(`\n📊 Found ${incorrectChats.length} chats to fix\n`);

        for (const chat of incorrectChats) {
            console.log(`Fixing chat ${chat._id}:`);
            console.log(`  - Current type: ${chat.type}`);
            console.log(`  - Current isGroup: ${chat.isGroup}`);
            console.log(`  - Participants: ${chat.participants.length}`);

            // Update to individual chat
            chat.type = 'individual';
            chat.isGroup = false;
            await chat.save();

            console.log(`  ✅ Fixed to individual chat\n`);
        }

        console.log(`\n✅ Fixed ${incorrectChats.length} chats`);

        // Verify the fix
        const remainingIncorrect = await Chat.find({
            $or: [
                { type: 'group', participants: { $size: 2 } },
                { isGroup: true, participants: { $size: 2 } }
            ]
        });

        if (remainingIncorrect.length === 0) {
            console.log('✅ All chats are now correctly typed');
        } else {
            console.log(`⚠️  Still ${remainingIncorrect.length} incorrect chats remaining`);
        }

        await mongoose.disconnect();
        console.log('\n✅ Disconnected from MongoDB');
        process.exit(0);

    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
}

// Run the fix
fixChatTypes();
