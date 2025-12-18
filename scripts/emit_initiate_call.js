// Emits initiateCall as a signed user
// Usage: node scripts/emit_initiate_call.js <server> <caller> <recipient> <roomId> [callType]

const io = require('socket.io-client');
const jwt = require('jsonwebtoken');

const server = process.argv[2] || 'http://localhost:4000';
const caller = process.argv[3] || 'alice';
const recipient = process.argv[4] || 'bob';
const roomId = process.argv[5] || `${caller}-${recipient}`;
const callType = process.argv[6] || 'video';
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production-2024';

const token = jwt.sign({ userId: `test-${caller}`, handle: caller }, JWT_SECRET, { expiresIn: '1h' });
const socket = io(server, { auth: { token }, transports: ['websocket','polling'] });

socket.on('connect', () => {
  console.log('Connected as', caller, socket.id);
  console.log('Emitting initiateCall', { caller, recipient, roomId, callType });
  socket.emit('initiateCall', { caller, recipient, roomId, callType, chatId: 'test-chat' });
  setTimeout(()=>{ console.log('Done'); socket.close(); process.exit(0); }, 1200);
});

socket.on('connect_error', (err) => { console.error('connect_error', err.message || err); process.exit(1); });
