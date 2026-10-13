const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { app, server } = require('./index');
const User = require('./src/models/User');

async function run() {
    let mongoServer;
    try {
        mongoServer = await MongoMemoryServer.create();
        await mongoose.disconnect();
        await mongoose.connect(mongoServer.getUri());
        
        await User.create({ name: 'Test User', email: 'test@t.com', handle: 'testuser', password: 'password123', accountStatus: 'active' });

        const res = await request(app).get('/api/users/search?q=testuser');
        console.log('SEARCH RESPONSE:', JSON.stringify(res.body, null, 2));
    } catch(e) {
        console.error(e);
    } finally {
        server.close();
        await mongoose.disconnect();
        if (mongoServer) await mongoServer.stop();
        process.exit(0);
    }
}
run();
