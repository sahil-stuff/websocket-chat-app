const { io } = require('socket.io-client');
const jwt = require('jsonwebtoken');

// Usage: node scripts/accept_call.js <recipient> <caller> <roomId> [serverUrl]
const recipient = process.argv[2];
const caller = process.argv[3];
const roomId = process.argv[4] || [recipient, caller].sort().join('-');
const server = process.argv[5] || 'http://localhost:4000';
if (!recipient || !caller) {
  console.error('Usage: node scripts/accept_call.js <recipient> <caller> <roomId?> [serverUrl]');
  process.exit(1);
}

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production-2024';
const token = jwt.sign({ handle: recipient }, JWT_SECRET, { expiresIn: '1h' });

const socket = io(server, { transports: ['polling', 'websocket'], auth: { token }, timeout: 20000 });

socket.on('connect', async () => {
  console.log('Connected as', recipient, 'socket id=', socket.id);
  socket.emit('online', recipient);
  // Wait a moment to ensure initiateCall processed
  setTimeout(() => {
    console.log('Emitting acceptCall', { caller, recipient, roomId, callType: 'video' });
    socket.emit('acceptCall', { caller, recipient, roomId, callType: 'video' });
  }, 1000);
});

socket.on('connect_error', (err) => console.error('connect_error', err.message || err));

setTimeout(() => {
  console.log('Exiting after 10s');
  socket.disconnect();
  process.exit(0);
}, 10000);
