import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "path";

import { connectDB } from "./lib/db.js";
import userRouter from "./routes/userRoutes.js";
import messageRouter from "./routes/messageRoutes.js";
import groupRoutes from "./routes/groupRoutes.js";
import { initializeBot } from "./lib/bot.js";

import { app, server } from "./lib/socket.js";

app.use(cors());
app.use(express.json({ limit: "50mb" }));

app.get("/api/status", (req, res) => {
  res.send("Server is live");
});

app.use("/api/auth", userRouter);
app.use("/api/messages", messageRouter);
app.use("/api/groups", groupRoutes);

const clientDistPath = path.join(process.cwd(), "client", "dist");
app.use(express.static(clientDistPath));

app.get("*", (req, res) => {
  res.sendFile(path.join(clientDistPath, "index.html"));
});

const startServer = async () => {
  try {
    await connectDB();
    await initializeBot();

    const PORT = process.env.PORT || 5000;

    server.listen(PORT, () => {
      console.log("Server running on PORT:", PORT);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();

export default server;
