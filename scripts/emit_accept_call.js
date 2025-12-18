// Simple script to emit acceptCall via socket.io-client
// Usage: node scripts/emit_accept_call.js <serverUrl> <caller> <recipient> <roomId> [callType]

const io = require('socket.io-client');
const jwt = require('jsonwebtoken');

const server = process.argv[2] || 'http://localhost:4000';
const caller = process.argv[3] || 'alice';
const recipient = process.argv[4] || 'bob';
const roomId = process.argv[5] || `${caller}-${recipient}`;
const callType = process.argv[6] || 'video';

// Create a JWT token that matches server expectations
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production-2024';
const tokenPayload = {
  userId: `test-${recipient}`,
  handle: recipient
};
const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: '1h' });

console.log('Connecting to', server, 'as', recipient);
const socket = io(server, {
  transports: ['websocket','polling'],
  reconnection: false,
  auth: {
    token: token
  }
});

socket.on('connect', () => {
  console.log('Connected, id=', socket.id);
  console.log('Emitting acceptCall', { caller, recipient, roomId, callType });
  socket.emit('acceptCall', { caller, recipient, roomId, callType });
});

socket.on('connect_error', (err) => {
  console.error('Connect error', err.message || err);
  process.exit(1);
});

socket.on('callAccepted', (data) => {
  console.log('callAccepted event received:', data);
});

socket.on('callDeclined', (data) => {
  console.log('callDeclined event received:', data);
});

setTimeout(() => {
  console.log('Exiting script');
  socket.close();
  process.exit(0);
}, 5000);
