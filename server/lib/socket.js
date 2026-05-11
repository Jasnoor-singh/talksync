import { Server } from "socket.io";
import http from "http";
import express from "express";

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
  },
  transports: ["websocket", "polling"],
});

const userSocketMap = {};

export const getReceiverSocketId = (userId) => {
  return userSocketMap[userId];
};

io.on("connection", (socket) => {
  const userId = socket.handshake.query.userId;

  if (userId) {
    userSocketMap[userId] = socket.id;
    console.log("User connected:", userId, "| Socket ID:", socket.id);
  } else {
    console.log("Connection without userId");
  }

  io.emit("getOnlineUsers", Object.keys(userSocketMap));

  socket.on("call-user", ({ to, from, offer, caller }) => {
    const toSocket = userSocketMap[to];

    if (toSocket) {
      io.to(toSocket).emit("incoming-call", {
        from,
        offer,
        caller,
      });
    } else {
      socket.emit("user-offline", { userId: to });
    }
  });

  socket.on("answer-call", ({ to, answer }) => {
    const toSocket = userSocketMap[to];
    if (toSocket) {
      io.to(toSocket).emit("call-answered", { answer });
    }
  });

  socket.on("reject-call", ({ to }) => {
    const toSocket = userSocketMap[to];
    if (toSocket) {
      io.to(toSocket).emit("call-rejected");
    }
  });

  socket.on("call-ended", ({ to }) => {
    const toSocket = userSocketMap[to];
    if (toSocket) {
      io.to(toSocket).emit("call-ended");
    }
  });

  socket.on("ice-candidate", ({ to, candidate }) => {
    const toSocket = userSocketMap[to];
    if (toSocket && candidate) {
      io.to(toSocket).emit("ice-candidate", { candidate });
    }
  });

  socket.on("sendMessage", (message) => {
    const receiverSocketId = userSocketMap[message.receiverId];
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("newMessage", message);
    }
  });

  socket.on("disconnect", () => {
    if (userId) {
      delete userSocketMap[userId];
      io.emit("getOnlineUsers", Object.keys(userSocketMap));
    }
  });

  socket.on("error", (error) => {
    console.error("Socket error:", error);
  });
});

io.use((socket, next) => {
  next();
});

export { io, app, server };
