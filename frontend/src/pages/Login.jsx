import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserData } from "../context/User";
import { SongData } from "../context/Song";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const { loginUser, btnLoading } = UserData();
  const { fetchSongs, fetchAlbums } = SongData();
  const navigate = useNavigate();

  const submitHandler = (e) => {
    e.preventDefault();
    loginUser(email, password, navigate, fetchSongs, fetchAlbums);
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-black px-4">
      <div className="bg-[#121212] border border-white/10 text-white p-8 rounded-2xl shadow-2xl max-w-md w-full">
        <h2 className="text-3xl font-semibold text-center mb-2">
          Login to <span className="text-green-400">Spotify</span>
        </h2>
        <p className="text-center text-xs text-gray-400 mb-6">
          Stream free independent tracks & manage your playlists
        </p>

        <form onSubmit={submitHandler}>
          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">
              Email Address
            </label>
            <input
              type="email"
              placeholder="you@example.com"
              className="w-full p-3 bg-[#1f1f1f] rounded-lg border border-white/10 text-white outline-none focus:border-green-500"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="mb-2">
            <label className="block text-sm font-medium mb-1">Password</label>
            <input
              type="password"
              placeholder="Enter password"
              className="w-full p-3 bg-[#1f1f1f] rounded-lg border border-white/10 text-white outline-none focus:border-green-500"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className="text-right mb-5">
            <Link
              to="/forgot-password"
              className="text-xs text-gray-400 hover:text-green-400"
            >
              Forgot Password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={btnLoading}
            className="w-full p-3 rounded-full font-bold bg-green-500 text-black hover:bg-green-400 transition disabled:opacity-50"
          >
            {btnLoading ? "Please Wait..." : "Login"}
          </button>
        </form>

        <div className="text-center mt-6">
          <Link
            to="/register"
            className="text-sm text-gray-400 hover:text-white"
          >
            Don&apos;t have an account? <span className="text-green-400">Sign up</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
