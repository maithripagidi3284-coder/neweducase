import { io } from "socket.io-client";

const SOCKET_URL = "educase-production-c5ea.up.railway.app";

export const socket = io(SOCKET_URL, { autoConnect: false });

export function connectAndAuth(token) {
  if (!socket.connected) socket.connect();
  socket.emit("authenticate", token);
}