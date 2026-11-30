import React, { useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const submitHandler = async (e) => {
    e.preventDefault();
    if (!email.trim()) return toast.error("Email is required");

    setLoading(true);
    try {
      const { data } = await axios.post("/api/user/forgot-password", {
        email: email.trim(),
      });
      toast.success(data.message);
      setEmail("");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to send reset email");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-black px-4">
      <div className="bg-[#121212] border border-white/10 text-white p-8 rounded-2xl shadow-2xl max-w-md w-full">
        <h2 className="text-3xl font-semibold text-center mb-2">
          Forgot Password
        </h2>
        <p className="text-center text-xs text-gray-400 mb-6">
          Enter your registered email to receive a 15-minute reset link
        </p>

        <form onSubmit={submitHandler}>
          <input
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full p-3 mb-5 bg-[#1f1f1f] rounded-lg border border-white/10 text-white outline-none focus:border-green-500"
          />

          <button
            disabled={loading}
            className="w-full p-3 rounded-full font-bold bg-green-500 text-black hover:bg-green-400 transition disabled:opacity-50"
          >
            {loading ? "Sending..." : "Send Reset Link"}
          </button>
        </form>

        <div className="text-center mt-6">
          <Link to="/login" className="text-sm text-gray-400 hover:text-white">
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
