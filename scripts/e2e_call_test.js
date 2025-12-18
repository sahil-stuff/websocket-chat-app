const { io } = require('socket.io-client');
const jwt = require('jsonwebtoken');

const server = process.argv[2] || 'http://localhost:4000';
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production-2024';

function createClient(handle) {
  const token = jwt.sign({ handle }, JWT_SECRET, { expiresIn: '1h' });
  const socket = io(server, { transports: ['polling','websocket'], auth: { token }, timeout: 10000 });
  socket._handle = handle;
  socket.on('connect', () => {
    console.log(`[${handle}] connected id=${socket.id}`);
    socket.emit('online', handle);
  });
  socket.on('connect_error', (err) => console.error(`[${handle}] connect_error`, err && err.message));
  socket.on('incomingCall', (d)=>console.log(`[${handle}] incomingCall ->`, d));
  socket.on('callAccepted', (d)=>console.log(`[${handle}] callAccepted ->`, d));
  socket.on('callDeclined', (d)=>console.log(`[${handle}] callDeclined ->`, d));
  socket.on('callMissedNotification', (d)=>console.log(`[${handle}] callMissedNotification ->`, d));
  return socket;
}

(async function(){
  const alice = createClient('alice');
  const bob = createClient('bob');

  // Wait for both to connect
  await new Promise(r=>setTimeout(r, 1200));

  const roomId = 'alice-bob';
  console.log('[test] Alice emitting initiateCall');
  alice.emit('initiateCall', { caller: 'alice', recipient: 'bob', roomId, callType: 'video', chatId: 'test-chat' });

  // Wait a moment then have bob accept
  await new Promise(r=>setTimeout(r, 800));
  console.log('[test] Bob emitting acceptCall');
  bob.emit('acceptCall', { caller: 'alice', recipient: 'bob', roomId, callType: 'video' });

  // Wait to observe events
  await new Promise(r=>setTimeout(r, 2000));
  console.log('[test] Done waiting; closing sockets');
  alice.disconnect();
  bob.disconnect();
  process.exit(0);
})();
