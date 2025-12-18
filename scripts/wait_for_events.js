// Wait for incoming events for a specific handle
// Usage: node scripts/wait_for_events.js <serverUrl> <handle>

const io = require('socket.io-client');
const jwt = require('jsonwebtoken');

const server = process.argv[2] || 'http://localhost:4000';
const handle = process.argv[3] || 'alice';
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production-2024';

const token = jwt.sign({ userId: `test-${handle}`, handle }, JWT_SECRET, { expiresIn: '1h' });

console.log('Connecting as', handle);
const socket = io(server, { auth: { token }, transports: ['websocket','polling'] });

socket.on('connect', () => console.log('Connected:', socket.id));
socket.on('callAccepted', (d) => console.log('callAccepted received:', d));
socket.on('callDeclined', (d) => console.log('callDeclined received:', d));
socket.on('incomingCall', (d) => console.log('incomingCall received:', d));
socket.on('callMissedNotification', (d) => console.log('callMissedNotification:', d));

socket.on('connect_error', (err) => { console.error('connect_error', err.message || err); process.exit(1); });

// Keep alive
setInterval(()=>{}, 1000);
