const axios = require('axios');
const jwt = require('jsonwebtoken');

const token = jwt.sign({ id: '64b1f1a5c6d59c001f3e8f81' }, 'dev-secret-replace-in-production-8f7a9c2d1e4b6a3f5c8d2e1a4b7c9f3d6e8a2c5b9d4f7e1a3c6b8d2e5f9a4c7b1', { expiresIn: '1h' });

async function test() {
    try {
        const res = await axios.post('http://localhost:4000/api/friends/request', {
            to: 'testuser123'
        }, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });
        console.log(res.data);
    } catch (error) {
        console.log(error.response ? error.response.data : error.message);
    }
}
test();
