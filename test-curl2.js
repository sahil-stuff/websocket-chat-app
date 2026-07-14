const axios = require('axios');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

async function test() {
    await mongoose.connect('mongodb+srv://websocketchathelp_db_user:5E0WUGjy2s7xb64l@cluster0.u8ops6h.mongodb.net/websocket_chat?retryWrites=true&w=majority&appName=Cluster0');
    const User = require('./src/models/User');
    const sender = await User.findOne();
    const token = jwt.sign({ id: sender._id.toString() }, 'dev-secret-replace-in-production-8f7a9c2d1e4b6a3f5c8d2e1a4b7c9f3d6e8a2c5b9d4f7e1a3c6b8d2e5f9a4c7b1', { expiresIn: '1h' });
    
    try {
        const res = await axios.post('http://localhost:4000/api/friends/request', {
            to: 'testuser123'
        }, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });
        console.log(res.data);
    } catch (error) {
        console.log(error.response ? error.response.status + ' ' + JSON.stringify(error.response.data) : error.message);
    }
    process.exit(0);
}
test();
