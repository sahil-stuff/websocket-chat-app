const axios = require('axios');

async function test() {
  try {
    // Login
    const loginRes = await axios.post('http://localhost:4000/api/auth/login', {
      email: 'bekajames@gmail.com',
      password: 'Apply@2021'
    });
    
    const token = loginRes.data.data.token;
    console.log('✅ Logged in');
    
    // Test suggestions endpoint
    console.log('\nTesting GET /api/groups/suggestions...');
    try {
      const res = await axios.get('http://localhost:4000/api/groups/suggestions', {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log('✅ Success:', res.status);
      console.log('Response:', JSON.stringify(res.data, null, 2));
    } catch (err) {
      console.log('❌ Failed:', err.response?.status);
      console.log('Error:', JSON.stringify(err.response?.data, null, 2));
    }
    
    // Test regular groups endpoint
    console.log('\nTesting GET /api/groups...');
    try {
      const res = await axios.get('http://localhost:4000/api/groups', {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log('✅ Success:', res.status);
      console.log('Groups count:', res.data.data?.groups?.length || 0);
    } catch (err) {
      console.log('❌ Failed:', err.response?.status);
      console.log('Error:', JSON.stringify(err.response?.data, null, 2));
    }
    
  } catch (error) {
    console.error('Error:', error.message);
  }
}

test();
