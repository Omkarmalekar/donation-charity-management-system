import React, { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';

// Components
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import LoadingSpinner from './components/common/LoadingSpinner';
import ProtectedRoute from './components/auth/ProtectedRoute';

// Pages
import Home from './pages/Home';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import Dashboard from './pages/Dashboard';
import DonorDashboard from './pages/donor/DonorDashboard';
import DonorMessages from './pages/donor/Messages';
import DonorProfile from './pages/donor/DonorProfile';
import NGOProfile from './pages/donor/NGOProfile';
import BrowseNGOs from './pages/donor/BrowseNGOs';
import BrowseCampaigns from './pages/donor/BrowseCampaigns';
import DonateToCampaign from './pages/donor/DonateToCampaign';
import MyDonations from './pages/donor/MyDonations';
import NGODashboard from './pages/ngo/NGODashboard';
import NGOMessages from './pages/ngo/Messages';
import CreateCampaign from './pages/ngo/CreateCampaign';
import ManageCampaigns from './pages/ngo/ManageCampaigns';
import Analytics from './pages/ngo/Analytics';
import ManageDonors from './pages/ngo/ManageDonors';
import UpdateProfile from './pages/ngo/UpdateProfile';
import QRCodeManager from './pages/ngo/QRCodeManager';
import MaterialDonations from './pages/ngo/MaterialDonations';
import AdminDashboard from './pages/admin/AdminDashboard';
import UserManagement from './pages/admin/UserManagement';
import NGOManagement from './pages/admin/NGOManagement';
import Profile from './pages/Profile';
import NGODirectory from './pages/NGODirectory';
import DonationHistory from './pages/DonationHistory';
import ImpactTracker from './pages/ImpactTracker';
import Messaging from './pages/Messaging';
import Settings from './pages/Settings';
import NotFound from './pages/NotFound';

// Redux actions
import { loadUser, clearAuth } from './store/slices/authSlice';

// Hooks
import { useSocket } from './hooks/useSocket';

function App() {
  const dispatch = useDispatch();
  const { isAuthenticated, loading, user } = useSelector((state) => state.auth);

  // Initialize socket connection (it will handle authentication internally)
  useSocket();

  useEffect(() => {
    // Load user on app start
    const token = localStorage.getItem('token');
    if (token) {
      dispatch(loadUser()).catch(() => {
        // If loadUser fails, clear auth state
        dispatch(clearAuth());
      });
    }
  }, [dispatch]);

  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  return (
    <div className="App">
      <Navbar />

      <AnimatePresence mode="wait">
        <motion.main
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.3 }}
          style={{ minHeight: 'calc(100vh - 140px)' }}
        >
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Home />} />
            <Route path="/login" element={
              isAuthenticated ? <Navigate to="/dashboard" /> : <Login />
            } />
            <Route path="/register" element={
              isAuthenticated ? <Navigate to="/dashboard" /> : <Register />
            } />
            <Route path="/ngos" element={<NGODirectory />} />

            {/* Protected Routes */}
            <Route path="/dashboard" element={
              <ProtectedRoute>
                {user?.role === 'donor' ? <Navigate to="/donor/dashboard" replace /> :
                  user?.role === 'ngo' ? <Navigate to="/ngo/dashboard" replace /> :
                    user?.role === 'admin' ? <Navigate to="/admin/dashboard" replace /> :
                      <Dashboard />}
              </ProtectedRoute>
            } />

            <Route path="/profile" element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            } />

            <Route path="/donations" element={
              <ProtectedRoute>
                <DonationHistory />
              </ProtectedRoute>
            } />

            <Route path="/impact" element={
              <ProtectedRoute>
                <ImpactTracker />
              </ProtectedRoute>
            } />

            <Route path="/messages" element={
              <ProtectedRoute>
                <Messaging />
              </ProtectedRoute>
            } />

            <Route path="/settings" element={
              <ProtectedRoute>
                <Settings />
              </ProtectedRoute>
            } />

            {/* Donor-specific routes */}
            <Route path="/donor/*" element={
              <ProtectedRoute requiredRole="donor">
                <Routes>
                  <Route path="dashboard" element={<DonorDashboard />} />
                  <Route path="messages" element={<DonorMessages />} />
                  <Route path="profile" element={<DonorProfile />} />
                  <Route path="ngos" element={<BrowseNGOs />} />
                  <Route path="campaigns" element={<BrowseCampaigns />} />
                  <Route path="ngos/:ngoId" element={<NGOProfile />} />
                  <Route path="donate/:ngoId" element={<DonateToCampaign />} />
                  <Route path="donations" element={<MyDonations />} />
                  <Route path="*" element={<Navigate to="/donor/dashboard" />} />
                </Routes>
              </ProtectedRoute>
            } />

            {/* NGO-specific routes */}
            <Route path="/ngo/*" element={
              <ProtectedRoute requiredRole="ngo">
                <Routes>
                  <Route path="dashboard" element={<NGODashboard />} />
                  <Route path="campaigns" element={<ManageCampaigns />} />
                  <Route path="campaigns/create" element={<CreateCampaign />} />
                  <Route path="analytics" element={<Analytics />} />
                  <Route path="donors" element={<ManageDonors />} />
                  <Route path="material-donations" element={<MaterialDonations />} />
                  <Route path="qr-code" element={<QRCodeManager />} />
                  <Route path="profile" element={<UpdateProfile />} />
                  <Route path="messages" element={<NGOMessages />} />
                  <Route path="*" element={<Navigate to="/ngo/dashboard" />} />
                </Routes>
              </ProtectedRoute>
            } />

            {/* Admin-specific routes */}
            <Route path="/admin/*" element={
              <ProtectedRoute requiredRole="admin">
                <Routes>
                  <Route path="dashboard" element={<AdminDashboard />} />
                  <Route path="users" element={<UserManagement />} />
                  <Route path="ngos" element={<NGOManagement />} />
                  <Route path="*" element={<Navigate to="/admin/dashboard" />} />
                </Routes>
              </ProtectedRoute>
            } />

            {/* 404 Route */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </motion.main>
      </AnimatePresence>

      <Footer />
    </div>
  );
}

export default App;
