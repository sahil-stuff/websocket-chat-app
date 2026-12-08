const mongoose = require('mongoose');
const User = require('./src/models/User');
const Friendship = require('./src/models/Friendship');

async function fix() {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to DB');
    
    const friendships = await Friendship.find({});
    console.log(`Found ${friendships.length} friendships`);
    
    for (let f of friendships) {
        const u1 = await User.findById(f.user1);
        const u2 = await User.findById(f.user2);
        
        if (u1 && !u1.friends.includes(f.user2)) {
            u1.friends.push(f.user2);
            await u1.save();
        }
        
        if (u2 && !u2.friends.includes(f.user1)) {
            u2.friends.push(f.user1);
            await u2.save();
        }
    }
    console.log('Done fixing friendships');
    process.exit(0);
}
fix();
