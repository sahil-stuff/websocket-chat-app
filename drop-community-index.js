const mongoose = require('mongoose');
require('dotenv').config();

async function dropIndex() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');
    
    const db = mongoose.connection.db;
    const collection = db.collection('communities');
    
    // List all indexes
    const indexes = await collection.indexes();
    console.log('\nCurrent indexes:');
    indexes.forEach(idx => console.log(' -', idx.name));
    
    // Drop the problematic index
    try {
      await collection.dropIndex('customInvites.code_1');
      console.log('\n✅ Dropped customInvites.code_1 index');
    } catch (err) {
      console.log('\n⚠️  Index might not exist:', err.message);
    }
    
    // List indexes after drop
    const indexesAfter = await collection.indexes();
    console.log('\nIndexes after drop:');
    indexesAfter.forEach(idx => console.log(' -', idx.name));
    
    await mongoose.connection.close();
    console.log('\n✅ Done');
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

dropIndex();
