const axios = require('axios');
(async () => {
  try {
    const res = await axios.post('http://localhost:4000/api/auth/login', {
      email: 'bekajames@gmail.com',
      password: 'password123'
    });
    const token = res.data.data.token;
    console.log("Logged in");
    
    // Create a new channel
    const createRes = await axios.post('http://localhost:4000/api/voice-channels', {
      name: 'Test Channel 123',
      description: 'test'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const channelId = createRes.data.data._id;
    console.log("Created channel", channelId);
    
    // Join the channel
    const joinRes = await axios.post(`http://localhost:4000/api/voice-channels/${channelId}/join`, {}, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log("Joined successfully");
  } catch(e) {
    console.error("ERROR:");
    console.error(e.response ? e.response.status + " " + JSON.stringify(e.response.data) : e.message);
  }
})();
