/**
 * Chat WebSocket Handlers Tests
 */

const { Server } = require('socket.io');
const Client = require('socket.io-client');
const http = require('http');

describe('Chat WebSocket Handlers', () => {
    let io, serverSocket, clientSocket, httpServer;

    beforeAll((done) => {
        httpServer = http.createServer();
        io = new Server(httpServer);
        httpServer.listen(() => {
            const port = httpServer.address().port;
            clientSocket = Client(`http://localhost:${port}`);
            io.on('connection', (socket) => {
                serverSocket = socket;
            });
            clientSocket.on('connect', done);
        });
    });

    afterAll(() => {
        io.close();
        clientSocket.close();
        httpServer.close();
    });

    it('should handle message send event', (done) => {
        clientSocket.emit('message:send', {
            chatId: 'chat123',
            content: 'Hello',
            type: 'text'
        });
        
        serverSocket.on('message:send', (data) => {
            expect(data.chatId).toBe('chat123');
            expect(data.content).toBe('Hello');
            done();
        });
    });

    it('should handle typing event', (done) => {
        clientSocket.emit('typing:start', { chatId: 'chat123' });
        
        serverSocket.on('typing:start', (data) => {
            expect(data.chatId).toBe('chat123');
            done();
        });
    });

    it('should handle typing stop event', (done) => {
        clientSocket.emit('typing:stop', { chatId: 'chat123' });
        
        serverSocket.on('typing:stop', (data) => {
            expect(data.chatId).toBe('chat123');
            done();
        });
    });

    it('should handle message read event', (done) => {
        clientSocket.emit('message:read', { 
            chatId: 'chat123',
            messageId: 'msg123'
        });
        
        serverSocket.on('message:read', (data) => {
            expect(data.messageId).toBe('msg123');
            done();
        });
    });

    it('should handle join chat room event', (done) => {
        clientSocket.emit('chat:join', { chatId: 'chat123' });
        
        serverSocket.on('chat:join', (data) => {
            expect(data.chatId).toBe('chat123');
            done();
        });
    });

    it('should handle leave chat room event', (done) => {
        clientSocket.emit('chat:leave', { chatId: 'chat123' });
        
        serverSocket.on('chat:leave', (data) => {
            expect(data.chatId).toBe('chat123');
            done();
        });
    });
});
