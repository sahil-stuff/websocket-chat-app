const mongoose = require('mongoose');
async function test() {
  await mongoose.connect('mongodb://localhost:27017/websocket-chat');
  const GroupMember = require('./src/models/GroupMember');
  const m = await GroupMember.findOne().populate('user').lean();
  console.log("Is member plain object?", m.constructor.name === 'Object');
  console.log("Is user plain object?", m.user.constructor.name === 'Object');
  m.user = { dummy: true };
  console.log("After mutation user:", m.user);
  mongoose.disconnect();
}
test();
