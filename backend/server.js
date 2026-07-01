import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import { initDb } from "./db.js";
import authRoutes from "./routes.js";

dotenv.config();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: process.env.CLIENT_URL || "*" },
});

app.set("io", io);

// track online users
const onlineUsers = new Map();
app.set("onlineUsers", onlineUsers);

app.use(cors({ origin: process.env.CLIENT_URL || "*" }));
app.use(express.json());

app.use("/api/auth", authRoutes);

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

io.on("connection", (socket) => {
  console.log("🔌 client connected:", socket.id);

  socket.on("authenticate", (token) => {
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const userId = payload.userId;

      socket.userId = userId;
      socket.join(`user:${userId}`);
      onlineUsers.set(userId, socket.id);

      // tell this user they are online
      socket.emit("authenticated", { ok: true });

      // broadcast to everyone that this user is online
      io.emit("user_online", { userId });

      console.log(`✅ user ${userId} is online`);
    } catch {
      socket.emit("authenticated", { ok: false });
    }
  });

  socket.on("disconnect", () => {
    if (socket.userId) {
      onlineUsers.delete(socket.userId);
      // broadcast to everyone that this user is offline
      io.emit("user_offline", { userId: socket.userId });
      console.log(`❌ user ${socket.userId} went offline`);
    }
  });
});

const PORT = process.env.PORT || 5000;

initDb().then(() => {
  server.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
});