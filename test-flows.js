const axios = require('axios');

async function testFlows() {
  const API_URL = 'http://127.0.0.1:4000/api';
  let token = null;

  try {
    console.log('1. Registering test user...');
    const randomSuffix = Math.floor(Math.random() * 10000);
    const email = `testuser${randomSuffix}@example.com`;
    const password = 'Password123!';
    
    let res = await axios.post(`${API_URL}/auth/register`, {
      name: 'Test User',
      handle: `testuser${randomSuffix}`,
      email,
      password,
      dateOfBirth: '2000-01-01'
    });
    console.log('Registration success:', res.status);
    
    console.log('2. Logging in...');
    res = await axios.post(`${API_URL}/auth/login`, {
      email,
      password
    });
    token = res.data.data.token;
    console.log('Login success, got token');

    const authHeaders = { headers: { Authorization: `Bearer ${token}` } };

    console.log('3. Fetching stories...');
    res = await axios.get(`${API_URL}/stories`, authHeaders);
    console.log('Stories fetched:', res.data.success);

    console.log('4. Fetching feed...');
    res = await axios.get(`${API_URL}/posts/feed`, authHeaders);
    console.log('Feed fetched:', res.data.success);

    console.log('5. Creating a test post...');
    res = await axios.post(`${API_URL}/posts`, {
      content: 'This is a test post from automated testing flow'
    }, authHeaders);
    console.log('Post created:', res.data.success);

    console.log('ALL BACKEND FLOWS WORKING PERFECTLY!');
  } catch (err) {
    console.error('FLOW FAILED:', err.response?.status, err.response?.data || err.message);
  }
}

testFlows();
