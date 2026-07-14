const mongoose = require('mongoose');
require('dotenv').config();
const Group = require('./src/models/Group');

mongoose.connect(process.env.MONGODB_URI).then(async () => {
    const res = await Group.updateMany({}, { $set: { isDiscoverable: true, type: 'public', isActive: true, isArchived: false } });
    console.log('Updated Atlas DB:', res);
    process.exit(0);
});
