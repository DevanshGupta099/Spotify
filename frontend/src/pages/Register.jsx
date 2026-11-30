import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { UserData } from "../context/User";
import { SongData } from "../context/Song";

const Register = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const { registerUser, btnLoading } = UserData();
  const { fetchSongs, fetchAlbums } = SongData();
  const navigate = useNavigate();

  const submitHandler = (e) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    registerUser(name, email, password, navigate, fetchSongs, fetchAlbums);
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-black px-4">
      <div className="bg-[#121212] border border-white/10 text-white p-8 rounded-2xl shadow-2xl max-w-md w-full">
        <h2 className="text-3xl font-semibold text-center mb-2">
          Sign up to start <span className="text-green-500">Listening</span>
        </h2>
        <p className="text-center text-xs text-gray-400 mb-6">
          First registered account on a fresh database automatically receives Admin access
        </p>

        <form onSubmit={submitHandler}>
          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">Display Name</label>
            <input
              type="text"
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              className="w-full p-3 bg-[#1f1f1f] rounded-lg border border-white/10 text-white placeholder-gray-400 outline-none focus:border-green-500"
            />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">
              Email Address
            </label>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full p-3 bg-[#1f1f1f] rounded-lg border border-white/10 text-white placeholder-gray-400 outline-none focus:border-green-500"
            />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">Password</label>
            <input
              type="password"
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              className="w-full p-3 bg-[#1f1f1f] rounded-lg border border-white/10 text-white placeholder-gray-400 outline-none focus:border-green-500"
            />
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium mb-1">
              Confirm Password
            </label>
            <input
              type="password"
              placeholder="Re-enter password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              className="w-full p-3 bg-[#1f1f1f] rounded-lg border border-white/10 text-white placeholder-gray-400 outline-none focus:border-green-500"
            />
          </div>

          <button
            type="submit"
            disabled={btnLoading}
            className="w-full p-3 rounded-full font-bold bg-green-500 text-black hover:bg-green-400 transition disabled:opacity-50"
          >
            {btnLoading ? "Please Wait..." : "Register"}
          </button>
        </form>

        <div className="text-center mt-6">
          <Link
            to="/login"
            className="text-sm text-gray-400 hover:text-white"
          >
            Already have an account? <span className="text-green-400">Login</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
