import axios from "axios";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { DEFAULT_USER_SETTINGS } from "../utils/media";

axios.defaults.withCredentials = true;

const UserContext = createContext();

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuth, setIsAuth] = useState(false);
  const [btnLoading, setBtnLoading] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchUser = useCallback(async () => {
    try {
      const { data } = await axios.get("/api/user/me");
      setUser(data);
      setIsAuth(true);
    } catch {
      setIsAuth(false);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await axios.get("/api/user/me");
        if (active) {
          setUser(data);
          setIsAuth(true);
        }
      } catch {
        if (active) {
          setIsAuth(false);
          setUser(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  async function registerUser(name, email, password, navigate, fetchSongs, fetchAlbums) {
    setBtnLoading(true);
    try {
      const { data } = await axios.post("/api/user/register", {
        name,
        email,
        password,
      });

      toast.success(data.message);
      setUser(data.user);
      setIsAuth(true);
      navigate("/");

      fetchSongs?.();
      fetchAlbums?.();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Registration failed");
    } finally {
      setBtnLoading(false);
    }
  }

  async function loginUser(email, password, navigate, fetchSongs, fetchAlbums) {
    setBtnLoading(true);
    try {
      const { data } = await axios.post("/api/user/login", {
        email,
        password,
      });

      toast.success(data.message);
      setUser(data.user);
      setIsAuth(true);
      navigate("/");

      fetchSongs?.();
      fetchAlbums?.();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Login failed");
    } finally {
      setBtnLoading(false);
    }
  }

  async function logoutUser(navigate) {
    try {
      const { data } = await axios.get("/api/user/logout");
      setUser(null);
      setIsAuth(false);
      toast.success(data.message || "Logged out");
      navigate?.("/login");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Logout failed");
    }
  }

  async function updateProfile(payload) {
    setBtnLoading(true);
    try {
      const { data } = await axios.put("/api/user/profile", payload);
      setUser(data.user);
      toast.success(data.message);
      return true;
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to update profile");
      return false;
    } finally {
      setBtnLoading(false);
    }
  }

  async function updatePlan(plan) {
    setBtnLoading(true);
    try {
      const { data } = await axios.put("/api/user/plan", { plan });
      setUser(data.user);
      toast.success(data.message);
      return true;
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to update plan");
      return false;
    } finally {
      setBtnLoading(false);
    }
  }

  async function updateSettings(partialSettings, silent = false) {
    setUser((prev) =>
      prev
        ? {
            ...prev,
            settings: {
              ...DEFAULT_USER_SETTINGS,
              ...(prev.settings || {}),
              ...partialSettings,
            },
          }
        : prev
    );

    if (!isAuth) return true;
    try {
      const { data } = await axios.put("/api/user/settings", partialSettings);
      setUser(data.user);
      if (!silent) toast.success(data.message);
      return true;
    } catch (error) {
      if (!silent) {
        toast.error(error?.response?.data?.message || "Failed to save settings");
      }
      return false;
    }
  }

  async function toggleLike(id) {
    if (!isAuth) {
      toast.error("Please login to like songs");
      return null;
    }

    try {
      const { data } = await axios.post(`/api/user/like/${id}`);
      setUser((prev) =>
        prev ? { ...prev, likedSongs: data.likedSongs } : prev
      );
      if (String(id).startsWith("audius-")) {
        window.dispatchEvent(new CustomEvent("spotify:catalog-updated"));
      }
      toast.success(data.message);
      return data;
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to update liked songs");
      return null;
    }
  }

  async function toggleFollowArtist(artistPayload) {
    if (!isAuth) {
      toast.error("Please login to follow artists");
      return false;
    }

    try {
      const { data } = await axios.post("/api/user/follow-artist", artistPayload);
      setUser((prev) =>
        prev ? { ...prev, followedArtists: data.followedArtists } : prev
      );
      toast.success(data.message);
      return data.following;
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to update artist follow");
      return false;
    }
  }

  const isArtistFollowed = useCallback(
    (artistName) => {
      if (!artistName || !user?.followedArtists) return false;
      const target = artistName.trim().toLowerCase();
      return user.followedArtists.some(
        (a) => a.name?.trim().toLowerCase() === target
      );
    },
    [user]
  );

  async function createPlaylist(name, description = "") {
    try {
      const { data } = await axios.post("/api/user/playlist/new", {
        name,
        description,
      });

      setUser((prev) =>
        prev ? { ...prev, playlists: data.playlists } : prev
      );
      toast.success(data.message);
      return data.playlist;
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to create playlist");
      return null;
    }
  }

  async function updatePlaylist(playlistId, payload) {
    try {
      const { data } = await axios.put(`/api/user/playlist/${playlistId}`, payload);
      setUser((prev) =>
        prev ? { ...prev, playlists: data.playlists } : prev
      );
      toast.success(data.message);
      return true;
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to update playlist");
      return false;
    }
  }

  async function addSongToPlaylist(playlistId, songId) {
    try {
      const { data } = await axios.post("/api/user/playlist/add-song", {
        playlistId,
        songId,
      });

      setUser((prev) =>
        prev ? { ...prev, playlists: data.playlists } : prev
      );
      if (String(songId).startsWith("audius-")) {
        window.dispatchEvent(new CustomEvent("spotify:catalog-updated"));
      }
      toast.success(data.message);
    } catch (error) {
      toast.error(error?.response?.data?.message || "Playlist update failed");
    }
  }

  async function removeSongFromPlaylist(playlistId, songId) {
    try {
      const { data } = await axios.post("/api/user/playlist/remove-song", {
        playlistId,
        songId,
      });

      setUser((prev) =>
        prev ? { ...prev, playlists: data.playlists } : prev
      );
      toast.success(data.message);
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to remove song");
    }
  }

  async function deletePlaylist(playlistId) {
    try {
      const { data } = await axios.delete(`/api/user/playlist/${playlistId}`);
      setUser((prev) =>
        prev ? { ...prev, playlists: data.playlists } : prev
      );
      toast.success(data.message || "Playlist deleted");
      return true;
    } catch (error) {
      toast.error(error?.response?.data?.message || "Delete failed");
      return false;
    }
  }

  const recordRecentlyPlayed = useCallback(
    async (songId) => {
      if (!isAuth || !songId || String(songId).startsWith("podcast-")) return;
      try {
        const { data } = await axios.post(`/api/user/recently-played/${songId}`);
        setUser((prev) =>
          prev ? { ...prev, recentlyPlayed: data.recentlyPlayed } : prev
        );
        if (String(songId).startsWith("audius-")) {
          window.dispatchEvent(new CustomEvent("spotify:catalog-updated"));
        }
      } catch {
        // Non-blocking telemetry
      }
    },
    [isAuth]
  );

  const clearRecentlyPlayed = useCallback(async () => {
    if (!isAuth) return false;
    try {
      const { data } = await axios.delete("/api/user/recently-played");
      setUser((prev) =>
        prev ? { ...prev, recentlyPlayed: data.recentlyPlayed || [] } : prev
      );
      toast.success(data.message || "Listening history cleared");
      return true;
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to clear history");
      return false;
    }
  }, [isAuth]);

  const settings = {
    ...DEFAULT_USER_SETTINGS,
    ...(user?.settings || {}),
  };

  return (
    <UserContext.Provider
      value={{
        registerUser,
        loginUser,
        logoutUser,
        fetchUser,
        updateProfile,
        updatePlan,
        updateSettings,
        settings,
        user,
        isAuth,
        btnLoading,
        loading,
        toggleLike,
        toggleFollowArtist,
        isArtistFollowed,
        createPlaylist,
        updatePlaylist,
        addSongToPlaylist,
        removeSongFromPlaylist,
        deletePlaylist,
        recordRecentlyPlayed,
        clearRecentlyPlayed,
      }}
    >
      {children}
    </UserContext.Provider>
  );
};

export const UserData = () => useContext(UserContext);
