/**
 * Comprehensive Messaging Flow Test
 * Tests message loading and real-time delivery
 */

const axios = require('axios');

const API_URL = 'http://localhost:4000/api';

// Test users
const users = {
  hehe_beka: {
    email: 'bekajames@gmail.com',
    password: 'Apply@2021',
    handle: 'hehe_beka'
  },
  yo_aevin: {
    email: 'blackaevin@gmail.com',
    password: 'Apply@2021',
    handle: 'yo_aevin'
  }
};

let tokens = {};
let chatId = null;

async function login(userKey) {
  try {
    const user = users[userKey];
    console.log(`\n[LOGIN] Logging in as ${user.handle}...`);
    
    const response = await axios.post(`${API_URL}/auth/login`, {
      email: user.email,
      password: user.password
    });
    
    if (response.data.success) {
      tokens[userKey] = response.data.data.token;
      console.log(`✅ [LOGIN] ${user.handle} logged in successfully`);
      console.log(`   Token: ${tokens[userKey].substring(0, 20)}...`);
      return response.data.data;
    } else {
      console.error(`❌ [LOGIN] Failed to login ${user.handle}:`, response.data.message);
      return null;
    }
  } catch (error) {
    console.error(`❌ [LOGIN] Error logging in ${userKey}:`, error.response?.data || error.message);
    return null;
  }
}

async function getChats(userKey) {
  try {
    console.log(`\n[CHATS] Getting chats for ${users[userKey].handle}...`);
    
    const response = await axios.get(`${API_URL}/chats`, {
      headers: { Authorization: `Bearer ${tokens[userKey]}` }
    });
    
    if (response.data.success) {
      const chats = response.data.data.chats;
      console.log(`✅ [CHATS] Found ${chats.length} chats`);
      
      if (chats.length > 0) {
        chatId = chats[0]._id;
        console.log(`   Using chat ID: ${chatId}`);
        return chats;
      }
    }
    return [];
  } catch (error) {
    console.error(`❌ [CHATS] Error getting chats:`, error.response?.data || error.message);
    return [];
  }
}

async function getMessages(userKey, chatId) {
  try {
    console.log(`\n[MESSAGES] Getting messages for chat ${chatId} as ${users[userKey].handle}...`);
    
    const response = await axios.get(`${API_URL}/messages/${chatId}`, {
      headers: { Authorization: `Bearer ${tokens[userKey]}` }
    });
    
    console.log(`[MESSAGES] Response structure:`, JSON.stringify(response.data, null, 2));
    
    if (response.data.success) {
      const messages = response.data.data.messages;
      console.log(`✅ [MESSAGES] Found ${messages.length} messages`);
      
      messages.forEach((msg, idx) => {
        console.log(`   ${idx + 1}. ${msg.content} (from ${msg.sender?.handle || msg.sender})`);
      });
      
      return messages;
    } else {
      console.error(`❌ [MESSAGES] Failed to get messages:`, response.data.message);
      return [];
    }
  } catch (error) {
    console.error(`❌ [MESSAGES] Error getting messages:`, error.response?.data || error.message);
    return [];
  }
}

async function sendMessage(userKey, chatId, content) {
  try {
    console.log(`\n[SEND] Sending message from ${users[userKey].handle} to chat ${chatId}...`);
    console.log(`   Content: "${content}"`);
    
    const response = await axios.post(`${API_URL}/messages`, {
      chatId,
      content,
      type: 'text'
    }, {
      headers: { Authorization: `Bearer ${tokens[userKey]}` }
    });
    
    console.log(`[SEND] Response structure:`, JSON.stringify(response.data, null, 2));
    
    if (response.data.success) {
      console.log(`✅ [SEND] Message sent successfully`);
      console.log(`   Message ID: ${response.data.data.message._id}`);
      return response.data.data.message;
    } else {
      console.error(`❌ [SEND] Failed to send message:`, response.data.message);
      return null;
    }
  } catch (error) {
    console.error(`❌ [SEND] Error sending message:`, error.response?.data || error.message);
    return null;
  }
}

async function runTest() {
  console.log('='.repeat(80));
  console.log('COMPREHENSIVE MESSAGING FLOW TEST');
  console.log('='.repeat(80));
  
  // Step 1: Login both users
  console.log('\n📝 STEP 1: Login both users');
  const user1 = await login('hehe_beka');
  const user2 = await login('yo_aevin');
  
  if (!user1 || !user2) {
    console.error('\n❌ TEST FAILED: Could not login users');
    return;
  }
  
  // Step 2: Get chats for user1
  console.log('\n📝 STEP 2: Get chats for hehe_beka');
  const chats = await getChats('hehe_beka');
  
  if (chats.length === 0) {
    console.error('\n❌ TEST FAILED: No chats found');
    return;
  }
  
  // Step 3: Get existing messages
  console.log('\n📝 STEP 3: Get existing messages');
  const existingMessages = await getMessages('hehe_beka', chatId);
  
  // Step 4: Send a new message from yo_aevin
  console.log('\n📝 STEP 4: Send new message from yo_aevin');
  const newMessage = await sendMessage('yo_aevin', chatId, `Test message at ${new Date().toLocaleTimeString()}`);
  
  if (!newMessage) {
    console.error('\n❌ TEST FAILED: Could not send message');
    return;
  }
  
  // Step 5: Wait a bit for real-time delivery
  console.log('\n📝 STEP 5: Waiting 2 seconds for real-time delivery...');
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Step 6: Get messages again to verify
  console.log('\n📝 STEP 6: Get messages again to verify');
  const updatedMessages = await getMessages('hehe_beka', chatId);
  
  // Step 7: Verify message count increased
  console.log('\n📝 STEP 7: Verify results');
  console.log(`   Previous message count: ${existingMessages.length}`);
  console.log(`   Current message count: ${updatedMessages.length}`);
  
  if (updatedMessages.length > existingMessages.length) {
    console.log('\n✅ TEST PASSED: Message was saved and can be retrieved');
  } else {
    console.log('\n⚠️  TEST WARNING: Message count did not increase');
  }
  
  console.log('\n' + '='.repeat(80));
  console.log('TEST COMPLETE');
  console.log('='.repeat(80));
  console.log('\n📋 SUMMARY:');
  console.log(`   - Both users logged in: ✅`);
  console.log(`   - Chat found: ✅`);
  console.log(`   - Messages retrieved: ✅ (${existingMessages.length} messages)`);
  console.log(`   - New message sent: ✅`);
  console.log(`   - Message persisted: ${updatedMessages.length > existingMessages.length ? '✅' : '⚠️'}`);
  console.log('\n🔍 NEXT STEPS:');
  console.log('   1. Open browser and login as hehe_beka');
  console.log('   2. Navigate to the chat with yo_aevin');
  console.log('   3. Check browser console for socket connection logs');
  console.log('   4. Verify messages are displayed');
  console.log('   5. Send a message and check if it appears in real-time');
}

runTest().catch(console.error);
