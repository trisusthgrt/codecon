import { io } from 'socket.io-client';

export function createRoomSocket() {
  return io(process.env.REACT_APP_BACKEND_URL, {
    autoConnect: false,
    forceNew: true,
    timeout: 10000,
    transports: ['websocket'],
  });
}
