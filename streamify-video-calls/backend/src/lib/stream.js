// backend/src/lib/stream.js
import dotenv from "dotenv";
dotenv.config();

import { StreamChat } from "stream-chat";

const STREAM_API_KEY = process.env.STREAM_API_KEY;
const STREAM_API_SECRET = process.env.STREAM_API_SECRET;

if (!STREAM_API_KEY || !STREAM_API_SECRET) {
  console.warn("⚠️ Stream API key or secret missing — stream features disabled.");
}

let streamClient = null;
if (STREAM_API_KEY && STREAM_API_SECRET) {
  // Initialize server-side Stream client
  streamClient = StreamChat.getInstance(STREAM_API_KEY, STREAM_API_SECRET);
  console.log("✅ Stream client initialized.");
}

export { streamClient };

/**
 * Create or update a Stream user (server-side)
 * @param {Object} userData - Example: { id: 'user123', name: 'Rithika' }
 */
export const upsertStreamUser = async (userData) => {
  if (!streamClient) {
    const err = new Error("Stream client not initialized. Cannot upsert user.");
    console.error(err.message);
    throw err;
  }

  try {
    await streamClient.upsertUsers([userData]);
    return userData;
  } catch (error) {
    console.error("Error upserting Stream user:", error);
    throw error;
  }
};

/**
 * Generate a server-side token for a Stream user
 * @param {string|number} userId
 * @returns {string} token
 */
export const generateStreamToken = (userId) => {
  if (!streamClient) {
    const err = new Error("Stream client not initialized. Cannot generate token.");
    console.error(err.message);
    throw err;
  }

  try {
    return streamClient.createToken(String(userId));
  } catch (error) {
    console.error("Error generating Stream token:", error);
    throw error;
  }
};
