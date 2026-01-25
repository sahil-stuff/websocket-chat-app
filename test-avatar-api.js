const axios = require('axios');

const API_URL = 'http://localhost:4000';

async function testAvatarAPI() {
  try {
    // Login
    console.log('1. Logging in...');
    const loginResponse = await axios.post(`${API_URL}/api/auth/login`, {
      email: 'bekajames@gmail.com',
      password: 'Apply@2021'
    });
    
    const token = loginResponse.data.data.token;
    const user = loginResponse.data.data.user;
    
    console.log('✅ Login successful');
    console.log('User:', user.name, '(@' + user.handle + ')');
    console.log('Avatar field:', user.avatar);
    
    // Check if avatar field exists
    if (user.avatar) {
      console.log('\n2. Avatar path in database:', user.avatar);
      
      // Transform the path
      let avatarPath = user.avatar;
      if (avatarPath.startsWith('public/')) {
        avatarPath = avatarPath.replace('public/', '/');
      }
      const fullAvatarUrl = `${API_URL}${avatarPath}`;
      
      console.log('3. Transformed URL:', fullAvatarUrl);
      
      // Test if avatar is accessible
      try {
        const avatarResponse = await axios.head(fullAvatarUrl);
        console.log('✅ Avatar is accessible!');
        console.log('   Status:', avatarResponse.status);
        console.log('   Content-Type:', avatarResponse.headers['content-type']);
      } catch (error) {
        console.log('❌ Avatar NOT accessible');
        console.log('   Error:', error.message);
      }
    } else {
      console.log('❌ No avatar set in database');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
  }
}

testAvatarAPI();
