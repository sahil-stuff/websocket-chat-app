const { io } = require('socket.io-client');
const jwt = require('jsonwebtoken');

// Usage: node scripts/initiate_call.js <caller> <recipient> <roomId> [serverUrl]
const caller = process.argv[2];
const recipient = process.argv[3];
const roomId = process.argv[4] || [caller, recipient].sort().join('-');
const server = process.argv[5] || 'http://localhost:4000';
if (!caller || !recipient) {
  console.error('Usage: node scripts/initiate_call.js <caller> <recipient> <roomId?> [serverUrl]');
  process.exit(1);
}

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production-2024';
const token = jwt.sign({ handle: caller }, JWT_SECRET, { expiresIn: '1h' });

const socket = io(server, { transports: ['polling', 'websocket'], auth: { token }, timeout: 20000 });

socket.on('connect', () => {
  console.log('Connected as', caller, 'socket id=', socket.id);
  socket.emit('online', caller);
  setTimeout(() => {
    console.log('Emitting initiateCall', { caller, recipient, roomId, callType: 'video', chatId: 'test-chat' });
    socket.emit('initiateCall', { caller, recipient, roomId, callType: 'video', chatId: 'test-chat' });
  }, 500);
});

socket.on('callAccepted', (data) => console.log('callAccepted ->', data));
socket.on('callDeclined', (data) => console.log('callDeclined ->', data));
socket.on('connect_error', (err) => console.error('connect_error', err.message || err));

setTimeout(() => {
  console.log('Exiting after 20s');
  socket.disconnect();
  process.exit(0);
}, 20000);
