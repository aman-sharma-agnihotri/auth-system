import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import connectDB from "./config/mongodb.js";
import authRouter from "./routes/authRoutes.js";
import userRouter from "./routes/userRoutes.js";

const app = express();
const port = process.env.PORT || 4000;

// ================================
// DATABASE CONNECTION
// ================================
connectDB();

// ================================
// ALLOWED ORIGINS
// ================================
const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "https://auth-system-self-nu.vercel.app",
  process.env.FRONTEND_URL
].filter(Boolean);

// ================================
// MIDDLEWARES
// ================================
app.use(express.json());
app.use(cookieParser());

// ================================
// CORS CONFIG
// ================================
app.use(
  cors({
    origin: (origin, callback) => {
      console.log("Incoming Origin:", origin);

      // Allow server-to-server / tools / curl
      if (!origin) {
        console.log("No origin → allowed");
        return callback(null, true);
      }

      if (allowedOrigins.includes(origin)) {
        console.log("CORS Allowed:", origin);
        return callback(null, true);
      }

      console.error("❌ CORS BLOCKED:", origin);
      console.error("Allowed Origins:", allowedOrigins);

      // Block quietly
      return callback(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "Origin", "Accept"]
  })
);

// For browsers doing preflight
app.options("*", cors());

// Prevent COOP / COEP blocking
app.use((req, res, next) => {
  res.removeHeader("Cross-Origin-Opener-Policy");
  res.removeHeader("Cross-Origin-Embedder-Policy");
  next();
});

// ================================
// ROUTES
// ================================
app.get("/", (req, res) => res.send("API Working"));
app.use("/api/auth", authRouter);
app.use("/api/user", userRouter);

// ================================
// START SERVER
// ================================
app.listen(port, () => {
  console.log(`Server started on PORT: ${port}`);
  console.log("Allowed Origins:", allowedOrigins);
});
