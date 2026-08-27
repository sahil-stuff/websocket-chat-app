const axios = require('axios');
(async () => {
  try {
    const res = await axios.post('http://localhost:4000/api/auth/login', {
      email: 'bekajames@gmail.com',
      password: 'password123'
    });
    const token = res.data.data.token;
    
    // Join the existing channel 'Music Talks'
    const joinRes = await axios.post(`http://localhost:4000/api/voice-channels/6a8c0bd3162a68125c72aed9/join`, {}, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log("Joined successfully");
  } catch(e) {
    console.error("ERROR:");
    console.error(e.response ? e.response.status + " " + JSON.stringify(e.response.data) : e.message);
  }
})();
