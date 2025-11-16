// backend/src/middleware/auth.middleware.js
import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const protectRoute = async (req, res, next) => {
  try {
    // token stored in cookie name "jwt" (your code used that)
    const token = req.cookies?.jwt || null;

    if (!token) {
      return res.status(401).json({ message: "Unauthorized - No token provided" });
    }

    // support either env var name so we don't break if .env uses JWT_SECRET_KEY
    const secret = process.env.JWT_SECRET || process.env.JWT_SECRET_KEY;
    if (!secret) {
      console.error("JWT secret is not configured (JWT_SECRET or JWT_SECRET_KEY missing).");
      return res.status(500).json({ message: "Server misconfigured" });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, secret);
    } catch (err) {
      // invalid signature or expired token
      console.log("JWT verify error:", err.name, err.message);
      return res.status(401).json({ message: "Unauthorized - Invalid or expired token" });
    }

    if (!decoded || !decoded.userId) {
      return res.status(401).json({ message: "Unauthorized - Invalid token payload" });
    }

    const user = await User.findById(decoded.userId).select("-password");
    if (!user) {
      return res.status(401).json({ message: "Unauthorized - User not found" });
    }

    // attach user to request
    req.user = user;
    next();
  } catch (error) {
    console.error("Unexpected error in protectRoute middleware:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};
