// frontend/src/api.js
import axios from "axios";

// Create a pre-configured Axios instance for your backend
const api = axios.create({
  baseURL: "http://localhost:5001", // 👈 your backend URL
  withCredentials: true, // allow sending cookies if backend uses them
});

// Signup API call
export const signup = async (userData) => {
  try {
    const response = await api.post("/api/auth/signup", userData);
    return response.data;
  } catch (error) {
    console.error("Signup API error:", error);
    throw error;
  }
};

// Export axios instance in case you want to reuse it
export default api;
