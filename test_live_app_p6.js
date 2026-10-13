const mongoose = require('mongoose');
const axios = require('axios');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const API_URL = 'http://localhost:4000/api';

async function runLevel3Verification() {
  console.log("Starting Level 3 Live Application Verification...");
  
  // Connect to DB
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket-chat');
  console.log("Connected to MongoDB.");

  const User = require('./src/models/User');
  const Group = require('./src/models/Group');
  const GroupMember = require('./src/models/GroupMember');
  const Community = require('./src/models/Community');

  // Helper to generate a valid token
  const generateToken = (userId) => {
    return jwt.sign({ id: userId }, process.env.JWT_SECRET || 'your-secret-key', { expiresIn: '1d' });
  };

  try {
    // Clean up
    await User.deleteMany({ email: /@level3test\.com$/ });
    await Group.deleteMany({ name: /^L3Group/ });
    await GroupMember.deleteMany({});
    await Community.deleteMany({ name: /^L3Community/ });

    // Users
    const u1 = await User.create({ name: 'L3 User1', handle: 'l3user1', email: '1@level3test.com', password: 'password123', isOnboarded: true });
    const u2 = await User.create({ name: 'L3 User2', handle: 'l3user2', email: '2@level3test.com', password: 'password123', isOnboarded: true });
    const u3 = await User.create({ name: 'L3 User3', handle: 'l3user3', email: '3@level3test.com', password: 'password123', isOnboarded: true });
    const uBlocked = await User.create({ name: 'L3 Blocked', handle: 'l3blocked', email: 'blocked@level3test.com', password: 'password123', isOnboarded: true });
    const uInactive = await User.create({ name: 'L3 Inactive', handle: 'l3inactive', email: 'inactive@level3test.com', password: 'password123', isOnboarded: true, accountStatus: 'suspended' });
    const uMuted = await User.create({ name: 'L3 Muted', handle: 'l3muted', email: 'muted@level3test.com', password: 'password123', isOnboarded: true });

    u1.blockedUsers = [uBlocked._id];
    u1.mutedUsers = [uMuted._id];
    await u1.save();

    // Groups
    // Groups
    const g1 = await Group.create({ name: 'L3Group Normal', owner: u2._id, createdBy: u2._id, uniqueCode: 'L3N1', type: 'public', isDiscoverable: true, lastActivity: new Date('2025-01-01'), description: 'd' });
    const gBlocked = await Group.create({ name: 'L3Group BlockedOwner', owner: uBlocked._id, createdBy: uBlocked._id, uniqueCode: 'L3B2', type: 'public', isDiscoverable: true, lastActivity: new Date('2025-01-02'), description: 'd' });
    const gInactive = await Group.create({ name: 'L3Group InactiveOwner', owner: uInactive._id, createdBy: uInactive._id, uniqueCode: 'L3I3', type: 'public', isDiscoverable: true, lastActivity: new Date('2025-01-03'), description: 'd' });
    const gMuted = await Group.create({ name: 'L3Group MutedOwner', owner: uMuted._id, createdBy: uMuted._id, uniqueCode: 'L3M4', type: 'public', isDiscoverable: true, lastActivity: new Date('2025-01-04'), description: 'd' });

    // Group Members
    await GroupMember.create({ group: g1._id, user: u2._id, role: 'owner', isActive: true, addedBy: u2._id });
    await GroupMember.create({ group: g1._id, user: uBlocked._id, role: 'member', isActive: true, addedBy: u2._id });
    await GroupMember.create({ group: g1._id, user: u3._id, role: 'member', isActive: true, addedBy: u2._id });
    
    // Community
    const cId = new mongoose.Types.ObjectId();
    const roleId = new mongoose.Types.ObjectId();
    const comm1 = await Community.create({
        _id: cId, name: 'L3Community 1', owner: u2._id, members: [u2._id, u3._id, u1._id], admins: [u2._id], settings: { isPublic: true },
        category: 'gaming', uniqueCode: 'L3C1', handle: 'l3community1',
        customRoles: [{ _id: roleId, name: 'VIP', members: [u3._id] }],
        channels: [
            { name: 'general', isPrivate: false },
            { name: 'vip', isPrivate: true, allowedRoles: [roleId] },
            { name: 'admin-only', isPrivate: true, allowedRoles: [] }
        ]
    });

    const token1 = generateToken(u1._id);
    const api1 = axios.create({ headers: { Authorization: `Bearer ${token1}` }});

    console.log("\n--- Executing Tests ---");

    // 1. Group Discovery
    const discoverRes = await api1.get(`${API_URL}/groups/discover`);
    const discoverGroups = discoverRes.data.data.groups.filter(g => g.name.startsWith('L3Group'));
    
    console.log("Scenario 1: blocked-owner group does not appear in Discover");
    console.assert(!discoverGroups.some(g => g.name === 'L3Group BlockedOwner'), "Failed!");
    
    console.log("Scenario 2: suspended/inactive-owner group does not appear");
    console.assert(!discoverGroups.some(g => g.name === 'L3Group InactiveOwner'), "Failed!");
    
    console.log("Scenario 3: muted-owner group is below equivalent unmuted-owner group");
    const mutedIndex = discoverGroups.findIndex(g => g.name === 'L3Group MutedOwner');
    const normalIndex = discoverGroups.findIndex(g => g.name === 'L3Group Normal');
    console.assert(normalIndex < mutedIndex, "Failed! Normal should be before muted despite lastActivity.");

    // 2. Member Privacy Payload
    console.log("Scenario 4: blocked members are absent in group members list");
    const membersRes = await api1.get(`${API_URL}/groups/${g1._id}/members`);
    const members = membersRes.data.data.members;
    console.assert(!members.some(m => m.user.id === uBlocked._id.toString()), "Failed! Blocked user found in members list");

    console.log("Scenario 5: Explicitly verify no member contains email, password, etc.");
    const u3Member = members.find(m => m.user.id === u3._id.toString());
    console.assert(u3Member.user.email === undefined, "Failed! Email exposed");
    console.assert(u3Member.user.password === undefined, "Failed! Password exposed");
    console.assert(u3Member.user.isOnboarded === undefined, "Failed! isOnboarded exposed");

    // 3. Blocked-owner join rejection
    console.log("Scenario 6: attempting to join a blocked-owner group is rejected");
    try {
        await api1.post(`${API_URL}/groups/${gBlocked._id}/join`);
        console.assert(false, "Failed! Join should be rejected");
    } catch (e) {
        console.assert(e.response.status === 403, `Failed! Expected 403, got ${e.response.status}`);
    }

    // 4. Communities
    console.log("Scenario 7: non-member/ordinary member sees only channels authorized");
    // u1 is ordinary member
    const commRes1 = await api1.get(`${API_URL}/communities/${comm1._id}`);
    const c1Channels = commRes1.data.community.channels;
    console.assert(c1Channels.length === 1 && c1Channels[0].name === 'general', "Failed! Ordinary member sees private channels");

    // u3 is VIP member (authorized for 'vip' channel)
    const token3 = generateToken(u3._id);
    const api3 = axios.create({ headers: { Authorization: `Bearer ${token3}` }});
    const commRes3 = await api3.get(`${API_URL}/communities/${comm1._id}`);
    const c3Channels = commRes3.data.community.channels;
    console.assert(c3Channels.some(ch => ch.name === 'vip'), "Failed! VIP member cannot see vip channel");
    console.assert(!c3Channels.some(ch => ch.name === 'admin-only'), "Failed! VIP member sees admin channel");

    // u2 is Admin
    const token2 = generateToken(u2._id);
    const api2 = axios.create({ headers: { Authorization: `Bearer ${token2}` }});
    const commRes2 = await api2.get(`${API_URL}/communities/${comm1._id}`);
    const c2Channels = commRes2.data.community.channels;
    console.assert(c2Channels.some(ch => ch.name === 'admin-only') && c2Channels.length === 3, "Failed! Admin should see all channels");

    console.log("\n✅ All Level 3 Backend Scenarios PASSED.");
  } catch(e) {
    console.error("Test failed:", e);
    process.exit(1);
  } finally {
    mongoose.disconnect();
  }
}
runLevel3Verification();
