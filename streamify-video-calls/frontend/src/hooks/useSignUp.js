// frontend/src/hooks/useSignUp.js
import { useState } from "react";
import { signup } from "../api"; // your api.js that posts to /api/auth/signup

export default function useSignUp() {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState(null);

  // function the page calls: signupMutation(signupData)
  const signupMutation = async (payload) => {
    try {
      setIsPending(true);
      setError(null);
      const data = await signup(payload); // signup returns response.data
      setIsPending(false);
      return data;
    } catch (err) {
      setIsPending(false);
      setError(err);
      throw err;
    }
  };

  return { isPending, error, signupMutation };
}
