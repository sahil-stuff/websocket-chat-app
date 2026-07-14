const axios = require('axios');
const jwt = require('jsonwebtoken');

const JWT_SECRET = 'dev-secret-replace-in-production-8f7a9c2d1e4b6a3f5c8d2e1a4b7c9f3d6e8a2c5b9d4f7e1a3c6b8d2e5f9a4c7b1';

// Create a meeting
async function runTest() {
  try {
    const token1 = jwt.sign({ id: '64b1f1a5c6d59c001f3e8f81' }, JWT_SECRET, { expiresIn: '1h' });
    const token2 = jwt.sign({ id: '64b1f1a5c6d59c001f3e8f82' }, JWT_SECRET, { expiresIn: '1h' });
    
    // 3. User 1 creates a meeting
    const meetRes = await axios.post('http://localhost:4000/api/meetings', {
      name: 'Test Meeting',
      description: 'Testing join code',
      isPublic: false
    }, {
      headers: { Authorization: `Bearer ${token1}` }
    });
    
    const meeting = meetRes.data.data.meeting;
    console.log('Meeting Created:', meeting._id, 'Code:', meeting.uniqueCode);
    
    // 4. User 2 joins the meeting using the code
    try {
      const joinRes = await axios.post(`http://localhost:4000/api/meetings/${meeting._id}/join`, {
        code: meeting.uniqueCode
      }, {
        headers: { Authorization: `Bearer ${token2}` }
      });
      console.log('Join Success:', joinRes.data.success);
    } catch (joinErr) {
      console.error('Join Failed! Status:', joinErr.response?.status);
      console.error('Join Failed! Data:', joinErr.response?.data);
    }

  } catch (error) {
    console.error('Test script error:', error.response?.data || error.message);
  }
}

runTest();
