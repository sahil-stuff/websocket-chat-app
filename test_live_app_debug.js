const axios = require('axios');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const API_URL = 'http://localhost:4000/api';
const mongoose = require('mongoose');

async function debug() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket-chat');
  const User = require('./src/models/User');
  const u1 = await User.findOne({ handle: 'l3user1' });
  const g1 = await require('./src/models/Group').findOne({ name: 'L3Group Normal' });
  const c1 = await require('./src/models/Community').findOne({ name: 'L3Community 1' });
  
  const token = jwt.sign({ id: u1._id }, process.env.JWT_SECRET || 'your-secret-key', { expiresIn: '1d' });
  const api = axios.create({ headers: { Authorization: `Bearer ${token}` } });

  const discoverRes = await api.get(`${API_URL}/groups/discover`);
  console.log("Discover:", JSON.stringify(discoverRes.data.data.groups.filter(g => g.name.startsWith('L3Group')), null, 2));

  const membersRes = await api.get(`${API_URL}/groups/${g1._id}/members`);
  console.log("Members:", JSON.stringify(membersRes.data.data.members, null, 2));

  const commRes = await api.get(`${API_URL}/communities/${c1._id}`);
  console.log("Community Channels (User1):", JSON.stringify(commRes.data.community.channels, null, 2));
  
  mongoose.disconnect();
}
debug();
