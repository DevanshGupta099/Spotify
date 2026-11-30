import React, { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AnimatePresence, motion } from "framer-motion";
import { UserData } from "./context/User";
import Loading from "./components/Loading";

const Home = lazy(() => import("./pages/Home"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const PlayList = lazy(() => import("./pages/PlayList"));
const Album = lazy(() => import("./pages/Album"));
const Search = lazy(() => import("./pages/Search"));
const Discover = lazy(() => import("./pages/Discover"));
const Admin = lazy(() => import("./pages/Admin"));
const ExplorePremium = lazy(() => import("./pages/ExplorePremium"));
const MyPlaylists = lazy(() => import("./pages/MyPlaylists"));
const CreatePlaylist = lazy(() => import("./pages/CreatePlaylist"));
const Profile = lazy(() => import("./pages/Profile"));
const Settings = lazy(() => import("./pages/Settings"));
const WhatsNew = lazy(() => import("./pages/WhatsNew"));
const Recents = lazy(() => import("./pages/Recents"));
const Artist = lazy(() => import("./pages/Artist"));
const Lyrics = lazy(() => import("./pages/Lyrics"));
const Podcasts = lazy(() => import("./pages/Podcasts"));

const ProtectedRoute = ({ children }) => {
  const { isAuth } = UserData();
  return isAuth ? children : <Navigate to="/login" replace />;
};

const AdminRoute = ({ children }) => {
  const { isAuth, user } = UserData();
  if (!isAuth) return <Navigate to="/login" replace />;
  if (user?.role !== "admin") return <Navigate to="/" replace />;
  return children;
};

const GuestRoute = ({ children }) => {
  const { isAuth } = UserData();
  return isAuth ? <Navigate to="/" replace /> : children;
};

const PageFrame = ({ children }) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -10 }}
    transition={{ duration: 0.2 }}
  >
    {children}
  </motion.div>
);

const AnimatedRoutes = () => {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Suspense fallback={<Loading />}>
        <Routes location={location} key={location.pathname}>
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <PageFrame>
                  <Home />
                </PageFrame>
              </ProtectedRoute>
            }
          />

          <Route
            path="/discover"
            element={
              <ProtectedRoute>
                <PageFrame>
                  <Discover />
                </PageFrame>
              </ProtectedRoute>
            }
          />

          <Route
            path="/podcasts"
            element={
              <ProtectedRoute>
                <PageFrame>
                  <Podcasts />
                </PageFrame>
              </ProtectedRoute>
            }
          />

          <Route
            path="/search"
            element={
              <ProtectedRoute>
                <PageFrame>
                  <Search />
                </PageFrame>
              </ProtectedRoute>
            }
          />

          <Route
            path="/album/:id"
            element={
              <ProtectedRoute>
                <PageFrame>
                  <Album />
                </PageFrame>
              </ProtectedRoute>
            }
          />

          <Route
            path="/artist/:name"
            element={
              <ProtectedRoute>
                <PageFrame>
                  <Artist />
                </PageFrame>
              </ProtectedRoute>
            }
          />

          <Route
            path="/lyrics"
            element={
              <ProtectedRoute>
                <PageFrame>
                  <Lyrics />
                </PageFrame>
              </ProtectedRoute>
            }
          />

          <Route
            path="/playlist"
            element={
              <ProtectedRoute>
                <PageFrame>
                  <PlayList />
                </PageFrame>
              </ProtectedRoute>
            }
          />

          <Route
            path="/playlist/:id"
            element={
              <ProtectedRoute>
                <PageFrame>
                  <PlayList />
                </PageFrame>
              </ProtectedRoute>
            }
          />

          <Route
            path="/my-playlists"
            element={
              <ProtectedRoute>
                <PageFrame>
                  <MyPlaylists />
                </PageFrame>
              </ProtectedRoute>
            }
          />

          <Route
            path="/create-playlist"
            element={
              <ProtectedRoute>
                <PageFrame>
                  <CreatePlaylist />
                </PageFrame>
              </ProtectedRoute>
            }
          />

          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <PageFrame>
                  <Profile />
                </PageFrame>
              </ProtectedRoute>
            }
          />

          <Route
            path="/settings"
            element={
              <ProtectedRoute>
                <PageFrame>
                  <Settings />
                </PageFrame>
              </ProtectedRoute>
            }
          />

          <Route
            path="/whats-new"
            element={
              <ProtectedRoute>
                <PageFrame>
                  <WhatsNew />
                </PageFrame>
              </ProtectedRoute>
            }
          />

          <Route
            path="/recents"
            element={
              <ProtectedRoute>
                <PageFrame>
                  <Recents />
                </PageFrame>
              </ProtectedRoute>
            }
          />

          <Route
            path="/premium"
            element={
              <ProtectedRoute>
                <PageFrame>
                  <ExplorePremium />
                </PageFrame>
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <AdminRoute>
                <PageFrame>
                  <Admin />
                </PageFrame>
              </AdminRoute>
            }
          />

          <Route
            path="/login"
            element={
              <GuestRoute>
                <PageFrame>
                  <Login />
                </PageFrame>
              </GuestRoute>
            }
          />

          <Route
            path="/register"
            element={
              <GuestRoute>
                <PageFrame>
                  <Register />
                </PageFrame>
              </GuestRoute>
            }
          />

          <Route
            path="/forgot-password"
            element={
              <GuestRoute>
                <PageFrame>
                  <ForgotPassword />
                </PageFrame>
              </GuestRoute>
            }
          />

          <Route path="/reset-password/:token" element={<ResetPassword />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </AnimatePresence>
  );
};

const App = () => {
  const { loading } = UserData();

  if (loading) return <Loading />;

  return (
    <div className="min-h-screen bg-black text-white">
      <Toaster position="top-right" />
      <BrowserRouter>
        <AnimatedRoutes />
      </BrowserRouter>
    </div>
  );
};

export default App;
