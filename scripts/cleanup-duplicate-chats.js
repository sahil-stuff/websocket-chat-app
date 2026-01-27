/**
 * Cleanup Duplicate Chats Script
 * 
 * Finds and removes duplicate individual chats between the same two users.
 * Keeps the chat with the most recent activity.
 */

require('dotenv').config();
const mongoose = require('mongoose');
const Chat = require('../src/models/Chat');
const Message = require('../src/models/Message');
const User = require('../src/models/User'); // Import User model for populate

async function cleanupDuplicateChats() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected successfully\n');

    // Find all individual chats
    const chats = await Chat.find({ type: 'individual' })
      .populate('participants', 'handle name')
      .sort({ lastMessageAt: -1 });

    console.log(`Found ${chats.length} individual chats\n`);

    // Group chats by participant pairs
    const chatGroups = new Map();
    
    for (const chat of chats) {
      // Create a sorted key from participant IDs
      const participantIds = chat.participants
        .map(p => p._id.toString())
        .sort()
        .join('-');
      
      console.log(`Chat ${chat._id}: ${chat.participants.map(p => p.name || p.handle).join(' & ')} [${participantIds}]`);
      
      if (!chatGroups.has(participantIds)) {
        chatGroups.set(participantIds, []);
      }
      chatGroups.get(participantIds).push(chat);
    }

    // Find duplicates
    let duplicateCount = 0;
    let chatsToDelete = [];

    console.log('\n=== CHECKING FOR DUPLICATES ===\n');
    
    for (const [key, groupChats] of chatGroups.entries()) {
      if (groupChats.length > 1) {
        duplicateCount++;
        
        // Sort by last activity (most recent first)
        groupChats.sort((a, b) => {
          const aTime = a.lastMessageAt || a.createdAt;
          const bTime = b.lastMessageAt || b.createdAt;
          return bTime - aTime;
        });

        const keepChat = groupChats[0];
        const duplicates = groupChats.slice(1);

        console.log(`\n=== Duplicate Group ${duplicateCount} ===`);
        console.log(`Participants: ${keepChat.participants.map(p => p.name || p.handle).join(' & ')}`);
        console.log(`Participant IDs: ${key}`);
        console.log(`\nKeeping chat: ${keepChat._id}`);
        console.log(`  - Created: ${keepChat.createdAt}`);
        console.log(`  - Last message: ${keepChat.lastMessageAt || 'Never'}`);
        console.log(`  - Message count: ${keepChat.messageCount || 0}`);

        console.log(`\nRemoving ${duplicates.length} duplicate(s):`);
        for (const dup of duplicates) {
          console.log(`  - ${dup._id}`);
          console.log(`    Created: ${dup.createdAt}`);
          console.log(`    Last message: ${dup.lastMessageAt || 'Never'}`);
          console.log(`    Message count: ${dup.messageCount || 0}`);
          chatsToDelete.push(dup._id);
        }
      }
    }

    if (chatsToDelete.length === 0) {
      console.log('\n✅ No duplicate chats found!');
      console.log('\nThis means either:');
      console.log('1. The duplicates were already cleaned up');
      console.log('2. The issue is in the frontend display logic');
      console.log('3. The user appears in multiple different chats (not duplicates)');
      console.log('\n💡 Check the frontend ChatList.jsx for deduplication logic.');
      await mongoose.connection.close();
      return;
    }

    console.log(`\n\n📊 Summary:`);
    console.log(`  - Total duplicate groups: ${duplicateCount}`);
    console.log(`  - Chats to delete: ${chatsToDelete.length}`);

    // Ask for confirmation
    const readline = require('readline').createInterface({
      input: process.stdin,
      output: process.stdout
    });

    readline.question('\n⚠️  Delete these duplicate chats? (yes/no): ', async (answer) => {
      if (answer.toLowerCase() === 'yes') {
        console.log('\nDeleting duplicate chats...');
        
        // Delete messages from duplicate chats
        for (const chatId of chatsToDelete) {
          const messageCount = await Message.countDocuments({ chat: chatId });
          if (messageCount > 0) {
            await Message.deleteMany({ chat: chatId });
            console.log(`  - Deleted ${messageCount} messages from chat ${chatId}`);
          }
        }

        // Delete duplicate chats
        const result = await Chat.deleteMany({ _id: { $in: chatsToDelete } });
        console.log(`\n✅ Deleted ${result.deletedCount} duplicate chats`);
      } else {
        console.log('\n❌ Cancelled. No chats were deleted.');
      }

      readline.close();
      await mongoose.connection.close();
      console.log('\nDisconnected from MongoDB');
    });

  } catch (error) {
    console.error('Error:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
}

// Run the script
cleanupDuplicateChats();
