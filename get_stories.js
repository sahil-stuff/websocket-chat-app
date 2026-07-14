const axios = require('axios');
const mongoose = require('mongoose');
const User = require('./src/models/User');
require('dotenv').config();

async function run() {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat');
    
    // Get user
    const user = await User.findOne({ _id: "696e155b4ef934526aa480b5" });
    if (!user) {
        console.log("User not found in DB");
        const anyUser = await User.findOne({});
        console.log("Any user:", anyUser._id);
        
        // Let's just create a token for anyUser
        const jwt = require('jsonwebtoken');
        const token = jwt.sign({ id: anyUser._id }, process.env.JWT_SECRET || 'secret123');
        
        try {
            const res = await axios.get('http://localhost:4000/api/stories', {
                headers: { Authorization: `Bearer ${token}` }
            });
            console.log(JSON.stringify(res.data, null, 2));
        } catch (e) {
            console.error(e.response?.data || e.message);
        }
    } else {
        const jwt = require('jsonwebtoken');
        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || 'secret123');
        try {
            const res = await axios.get('http://localhost:4000/api/stories', {
                headers: { Authorization: `Bearer ${token}` }
            });
            console.log(JSON.stringify(res.data, null, 2));
        } catch (e) {
            console.error(e.response?.data || e.message);
        }
    }
    process.exit(0);
}
run();
