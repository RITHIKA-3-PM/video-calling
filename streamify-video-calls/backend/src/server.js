// --- Load environment variables ---
import dotenv from "dotenv";
dotenv.config();

// --- Import packages ---
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import path from "path";

// --- Import route files ---
import authRoutes from "./routes/auth.route.js";
import userRoutes from "./routes/user.route.js";
import chatRoutes from "./routes/chat.route.js";

// --- Import database connection ---
import { connectDB } from "./lib/db.js";

// --- Initialize app ---
const app = express();
const PORT = process.env.PORT || 5001;
const __dirname = path.resolve();

// --- Middleware setup ---
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true, // allows cookies from frontend
  })
);

app.use(express.json());
app.use(cookieParser());

// --- API routes ---
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/chat", chatRoutes);

// --- Serve frontend build in production ---
if (process.env.NODE_ENV === "production") {
  app.use(express.static(path.join(__dirname, "../frontend/dist")));

  app.get("*", (req, res) => {
    res.sendFile(path.join(__dirname, "../frontend", "dist", "index.html"));
  });
}

// --- Debug check (optional: confirm env vars loaded) ---
console.log("STREAM_API_KEY present ->", !!process.env.STREAM_API_KEY);
console.log("STREAM_API_SECRET present ->", !!process.env.STREAM_API_SECRET);

// --- Start the server ---
app.listen(PORT, () => {
  console.log(`✅ Server is running on port ${PORT}`);
  connectDB();
});
