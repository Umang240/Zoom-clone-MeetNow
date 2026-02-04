import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";
import setupSignaling from "./sockets/signaling.js";

const app = express();

// Middleware
app.use(cors());
app.use(express.json({limit: "40kb"}));
app.use(express.urlencoded({limit: "40kb", extended: true}))

// Example routes
app.get("/", (req, res) => {
  res.send("MeetNow backend running!");
});

// Create HTTP server from Express app
const server = http.createServer(app);

// Attach Socket.io to the HTTP server
const io = new Server(server, {
  cors: { origin: "http://localhost:5173", methods: ["GET", "POST"] }
});

// Setup signaling handlers
setupSignaling(io);

// Export app and server instead of starting here
export { app, server };