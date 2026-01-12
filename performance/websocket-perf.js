/**
 * WebSocket Performance Test
 */

const io = require('socket.io-client');

const SOCKET_URL = process.env.SOCKET_URL || 'http://localhost:3000';
const NUM_CONNECTIONS = parseInt(process.env.NUM_CONNECTIONS) || 100;
const MESSAGE_RATE = parseInt(process.env.MESSAGE_RATE) || 10; // messages per second

class WebSocketPerformanceTest {
  constructor() {
    this.connections = [];
    this.messagesSent = 0;
    this.messagesReceived = 0;
    this.latencies = [];
  }

  async connect(numConnections) {
    console.log(`Creating ${numConnections} WebSocket connections...`);
    
    for (let i = 0; i < numConnections; i++) {
      const socket = io(SOCKET_URL, {
        transports: ['websocket'],
        auth: {
          token: `test-token-${i}`
        }
      });

      socket.on('connect', () => {
        console.log(`Connection ${i + 1} established`);
      });

      socket.on('message', (data) => {
        this.messagesReceived++;
        if (data.timestamp) {
          const latency = Date.now() - data.timestamp;
          this.latencies.push(latency);
        }
      });

      socket.on('error', (error) => {
        console.error(`Socket ${i} error:`, error);
      });

      this.connections.push(socket);
      
      // Stagger connections
      if (i % 10 === 0) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }

    console.log(`All ${numConnections} connections established`);
  }

  async sendMessages() {
    console.log(`Sending messages at ${MESSAGE_RATE}/sec...`);
    
    const interval = setInterval(() => {
      const socket = this.connections[Math.floor(Math.random() * this.connections.length)];
      
      if (socket && socket.connected) {
        socket.emit('message', {
          content: `Test message ${this.messagesSent}`,
          timestamp: Date.now()
        });
        this.messagesSent++;
      }
    }, 1000 / MESSAGE_RATE);

    // Run for 60 seconds
    await new Promise(resolve => setTimeout(resolve, 60000));
    clearInterval(interval);
  }

  getStats() {
    const avgLatency = this.latencies.length > 0
      ? this.latencies.reduce((a, b) => a + b, 0) / this.latencies.length
      : 0;
    
    const p95Latency = this.latencies.length > 0
      ? this.latencies.sort((a, b) => a - b)[Math.floor(this.latencies.length * 0.95)]
      : 0;

    return {
      connections: this.connections.length,
      messagesSent: this.messagesSent,
      messagesReceived: this.messagesReceived,
      avgLatency: avgLatency.toFixed(2) + 'ms',
      p95Latency: p95Latency.toFixed(2) + 'ms',
      messageRate: (this.messagesSent / 60).toFixed(2) + '/sec'
    };
  }

  disconnect() {
    console.log('Disconnecting all sockets...');
    this.connections.forEach(socket => socket.disconnect());
  }
}

// Run test
async function runTest() {
  const test = new WebSocketPerformanceTest();
  
  try {
    await test.connect(NUM_CONNECTIONS);
    await test.sendMessages();
    
    const stats = test.getStats();
    console.log('\n=== Performance Test Results ===');
    console.log(JSON.stringify(stats, null, 2));
    
  } catch (error) {
    console.error('Test failed:', error);
  } finally {
    test.disconnect();
    process.exit(0);
  }
}

if (require.main === module) {
  runTest();
}

module.exports = WebSocketPerformanceTest;
