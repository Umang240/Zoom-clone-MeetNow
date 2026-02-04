import dotenv from "dotenv";
dotenv.config();

import { connectDB } from "./config/db.js";
import { server, app } from "./app.js";
import authRoutes from "./routes/authRoutes.js";
import roomRoutes from "./routes/roomRoutes.js";

const PORT = process.env.PORT || 4000;

// Register routes
app.use("/api/auth", authRoutes);
app.use("/api/rooms", roomRoutes);

// Start server
server.listen(PORT, () => {
  console.log(` Server is running on port ${PORT}`);
  connectDB().catch(err => console.error("Database connection failed:", err));
});