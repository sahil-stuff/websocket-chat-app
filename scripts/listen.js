const { io } = require('socket.io-client');
const jwt = require('jsonwebtoken');

// Usage: node scripts/listen.js <handle> [serverUrl]
const handle = process.argv[2];
const server = process.argv[3] || 'http://localhost:4000';
if (!handle) {
  console.error('Usage: node scripts/listen.js <handle> [serverUrl]');
  process.exit(1);
}

// If server expects a JWT, sign a dummy token with the same JWT_SECRET in .env (or fallback)
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production-2024';
const token = jwt.sign({ handle }, JWT_SECRET, { expiresIn: '1h' });

console.log('Connecting as', handle, 'to', server);

const socket = io(server, {
  transports: ['polling', 'websocket'],
  auth: { token },
  timeout: 20000
});

socket.on('connect', () => {
  console.log('Connected. socket id=', socket.id);
  socket.emit('online', handle);
});

socket.on('incomingCall', (data) => {
  console.log('incomingCall ->', data);
});

socket.on('callAccepted', (data) => {
  console.log('callAccepted ->', data);
});

socket.on('callDeclined', (data) => {
  console.log('callDeclined ->', data);
});

socket.on('callMissedNotification', (data) => {
  console.log('callMissedNotification ->', data);
});

socket.on('connect_error', (err) => {
  console.error('connect_error', err.message || err);
});

process.on('SIGINT', () => {
  console.log('Disconnecting...');
  socket.disconnect();
  process.exit(0);
});
