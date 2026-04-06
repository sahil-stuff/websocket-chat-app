/**
 * Shared WebRTC / ICE server configuration for the client.
 * Reads TURN credentials from Vite env vars (VITE_TURN_*).
 */

const iceServers = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
];

if (import.meta.env.VITE_TURN_SERVER_URL) {
  iceServers.push({
    urls: import.meta.env.VITE_TURN_SERVER_URL,
    username: import.meta.env.VITE_TURN_USERNAME || '',
    credential: import.meta.env.VITE_TURN_CREDENTIAL || '',
  });
}

export const ICE_SERVERS = {
  iceServers,
  iceCandidatePoolSize: 10,
};

export default ICE_SERVERS;
