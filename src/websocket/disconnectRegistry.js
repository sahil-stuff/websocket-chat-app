/**
 * Centralized per-socket disconnect callback registry.
 * Consolidates all handler module cleanup callbacks onto a single
 * `socket.once('disconnect', ...)` listener so Node's default
 * EventEmitter limit (10) is never exceeded and callbacks are GC'd.
 */
const socketHandlersMap = new WeakMap();
const attachedSockets = new WeakSet();

function registerDisconnectHandler(socket, handler) {
  if (!socket || typeof handler !== 'function') return;

  let handlers = socketHandlersMap.get(socket);
  if (!handlers) {
    handlers = new Set();
    socketHandlersMap.set(socket, handlers);
  }
  handlers.add(handler);

  if (!attachedSockets.has(socket)) {
    attachedSockets.add(socket);
    const runCleanup = async (reason) => {
      const registered = socketHandlersMap.get(socket);
      socketHandlersMap.delete(socket);
      attachedSockets.delete(socket);
      if (!registered) return;
      for (const fn of registered) {
        try {
          await fn(reason);
        } catch (_) {
          // Individual handler cleanup errors must not block other cleanups
        }
      }
    };

    if (typeof socket.once === 'function') {
      socket.once('disconnect', runCleanup);
    } else if (typeof socket.on === 'function') {
      const wrapper = async (reason) => {
        if (typeof socket.off === 'function') socket.off('disconnect', wrapper);
        else if (typeof socket.removeListener === 'function') socket.removeListener('disconnect', wrapper);
        await runCleanup(reason);
      };
      socket.on('disconnect', wrapper);
    }
  }
}

module.exports = { registerDisconnectHandler };
