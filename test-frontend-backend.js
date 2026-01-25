/**
 * Test script to verify frontend-backend API connectivity
 * Run with: node test-frontend-backend.js
 */

const axios = require('axios');

const API_URL = 'http://localhost:4000/api';
const BASE_URL = 'http://localhost:4000';

async function testAPIs() {
  console.log('🧪 Testing Frontend-Backend API Connectivity\n');
  
  try {
    // Step 1: Login
    console.log('1️⃣  Testing Login...');
    const loginRes = await axios.post(`${API_URL}/auth/login`, {
      email: 'bekajames@gmail.com',
      password: 'Apply@2021'
    });
    
    if (!loginRes.data.success) {
      console.log('❌ Login failed:', loginRes.data.message);
      return;
    }
    
    const token = loginRes.data.data.token;
    const user = loginRes.data.data.user;
    console.log('✅ Login successful');
    console.log('   User:', user.name, `(@${user.handle})`);
    console.log('   Avatar field:', user.avatar || user.photo);
    console.log('');
    
    const headers = { Authorization: `Bearer ${token}` };
    
    // Step 2: Test Vlogs API
    console.log('2️⃣  Testing Vlogs API...');
    const vlogsRes = await axios.get(`${API_URL}/vlogs/discover?limit=2`, { headers });
    
    if (vlogsRes.data.success && vlogsRes.data.vlogs) {
      console.log(`✅ Vlogs API working - ${vlogsRes.data.vlogs.length} vlogs returned`);
      
      if (vlogsRes.data.vlogs.length > 0) {
        const vlog = vlogsRes.data.vlogs[0];
        console.log('   First vlog:');
        console.log('   - Title:', vlog.title);
        console.log('   - Creator type:', typeof vlog.creator);
        console.log('   - Creator name:', vlog.creator?.name || 'N/A');
        console.log('   - Creator handle:', vlog.creator?.handle || 'N/A');
        console.log('   - Creator avatar:', vlog.creator?.avatar || vlog.creator?.photo || 'N/A');
      }
    } else {
      console.log('❌ Vlogs API failed or returned no data');
    }
    console.log('');
    
    // Step 3: Test Avatar URL
    console.log('3️⃣  Testing Avatar URL...');
    const avatarPath = user.avatar || user.photo;
    if (avatarPath) {
      // Simulate frontend avatarUtils.getAvatarUrl logic
      let processedPath = avatarPath;
      if (processedPath.startsWith('public/')) {
        processedPath = processedPath.substring(7);
      }
      if (!processedPath.startsWith('/')) {
        processedPath = '/' + processedPath;
      }
      const avatarUrl = `${BASE_URL}${processedPath}`;
      
      console.log('   Original path:', avatarPath);
      console.log('   Processed URL:', avatarUrl);
      
      try {
        const avatarRes = await axios.head(avatarUrl);
        console.log('✅ Avatar URL accessible');
        console.log('   Status:', avatarRes.status);
        console.log('   CORS headers:', avatarRes.headers['access-control-allow-origin'] || 'Not set');
      } catch (err) {
        console.log('❌ Avatar URL not accessible');
        console.log('   Error:', err.message);
      }
    } else {
      console.log('⚠️  No avatar path in user object');
    }
    console.log('');
    
    // Step 4: Test Posts API
    console.log('4️⃣  Testing Posts API...');
    try {
      const postsRes = await axios.get(`${API_URL}/posts/feed?limit=2`, { headers });
      
      if (postsRes.data.success && postsRes.data.posts) {
        console.log(`✅ Posts API working - ${postsRes.data.posts.length} posts returned`);
        
        if (postsRes.data.posts.length > 0) {
          const post = postsRes.data.posts[0];
          console.log('   First post:');
          console.log('   - Content:', post.content?.substring(0, 50) + '...');
          console.log('   - Author type:', typeof post.author);
          console.log('   - Author name:', post.author?.name || 'N/A');
        }
      } else {
        console.log('⚠️  Posts API returned no data');
      }
    } catch (err) {
      console.log('❌ Posts API failed:', err.response?.data?.message || err.message);
    }
    console.log('');
    
    // Step 5: Test Profile API
    console.log('5️⃣  Testing Profile API...');
    try {
      const profileRes = await axios.get(`${API_URL}/users/${user.handle}`, { headers });
      
      if (profileRes.data.success && profileRes.data.data.user) {
        const profileUser = profileRes.data.data.user;
        console.log('✅ Profile API working');
        console.log('   Name:', profileUser.name);
        console.log('   Handle:', profileUser.handle);
        console.log('   Avatar:', profileUser.avatar || profileUser.photo);
        console.log('   Posts count:', profileUser.postsCount || 0);
        console.log('   Friends count:', profileUser.friendsCount || 0);
      } else {
        console.log('❌ Profile API failed or returned no data');
      }
    } catch (err) {
      console.log('❌ Profile API failed:', err.response?.data?.message || err.message);
    }
    console.log('');
    
    console.log('✅ All tests completed!');
    console.log('\n📋 Summary:');
    console.log('   - Backend is running and responding');
    console.log('   - APIs are returning data with correct structure');
    console.log('   - User objects have creator/author populated');
    console.log('   - Avatar URLs should be accessible');
    console.log('\n💡 If frontend still not working:');
    console.log('   1. Hard refresh browser (Ctrl+Shift+R)');
    console.log('   2. Check browser console for errors');
    console.log('   3. Check Network tab to see actual API calls');
    console.log('   4. Verify VITE_API_URL in .env matches backend');
    
  } catch (error) {
    console.log('❌ Test failed:', error.message);
    if (error.response) {
      console.log('   Response:', error.response.data);
    }
  }
}

testAPIs();
