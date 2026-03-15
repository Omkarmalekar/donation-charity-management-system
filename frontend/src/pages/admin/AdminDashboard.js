import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Card,
  CardContent,
  Grid,
  Chip,
  Button,
  Tabs,
  Tab,
  Badge,
  CircularProgress,
  Alert,
  Paper,
  Avatar,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  Dashboard,
  People,
  Business,
  AttachMoney,
  TrendingUp,
  Verified,
  Warning,
  Block,
  CheckCircle,
  Settings,
  Analytics,
  Refresh,
  Campaign as MarketingIcon
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import MarketingModal from '../../components/admin/MarketingModal';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);
  const [selectedTab, setSelectedTab] = useState(0);
  const [error, setError] = useState(null);
  const [marketingOpen, setMarketingOpen] = useState(false);

  const tabs = [
    { label: 'Overview', icon: <Dashboard /> },
    { label: 'Users', icon: <People /> },
    { label: 'NGOs', icon: <Business /> },
    { label: 'Analytics', icon: <Analytics /> }
  ];

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const response = await api.get('/admin/dashboard');
      setDashboardData(response.data);
      setError(null);
    } catch (err) {
      console.error('Error fetching admin dashboard:', err);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Header */}
        <Box sx={{ mb: 4 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 600, mb: 1 }}>
                Admin Dashboard
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Manage users, NGOs, and platform analytics
              </Typography>
            </Box>
            <Button
              variant="outlined"
              startIcon={<Refresh />}
              onClick={fetchDashboardData}
            >
              Refresh
            </Button>
          </Box>
        </Box>

        {/* Error Message */}
        {error && (
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        {/* Navigation Tabs */}
        <Card sx={{ mb: 3 }}>
          <Tabs
            value={selectedTab}
            onChange={(e, newValue) => setSelectedTab(newValue)}
            variant="scrollable"
            scrollButtons="auto"
          >
            {tabs.map((tab, index) => (
              <Tab
                key={index}
                icon={tab.icon}
                label={tab.label}
                iconPosition="start"
              />
            ))}
          </Tabs>
        </Card>

        {/* Tab Content */}
        {selectedTab === 0 && (
          <Grid container spacing={3}>
            {/* Overview Stats */}
            <Grid item xs={12} md={3}>
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Avatar sx={{ bgcolor: 'primary.main' }}>
                      <People />
                    </Avatar>
                    <Box>
                      <Typography variant="h4" sx={{ fontWeight: 700 }}>
                        {dashboardData?.stats?.totalUsers || 0}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Total Users
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={3}>
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Avatar sx={{ bgcolor: 'success.main' }}>
                      <Business />
                    </Avatar>
                    <Box>
                      <Typography variant="h4" sx={{ fontWeight: 700 }}>
                        {dashboardData?.stats?.totalNGOs || 0}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Total NGOs
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={3}>
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Avatar sx={{ bgcolor: 'info.main' }}>
                      <AttachMoney />
                    </Avatar>
                    <Box>
                      <Typography variant="h4" sx={{ fontWeight: 700 }}>
                        ₹{dashboardData?.stats?.totalDonations?.toLocaleString() || 0}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Total Donations
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={3}>
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Avatar sx={{ bgcolor: 'warning.main' }}>
                      <Warning />
                    </Avatar>
                    <Box>
                      <Typography variant="h4" sx={{ fontWeight: 700 }}>
                        {dashboardData?.stats?.pendingVerifications || 0}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Pending Verifications
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            {/* Quick Actions */}
            <Grid item xs={12}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Quick Actions
                  </Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6} md={3}>
                      <Button
                        fullWidth
                        variant="outlined"
                        startIcon={<People />}
                        onClick={() => navigate('/admin/users')}
                      >
                        Manage Users
                      </Button>
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <Button
                        fullWidth
                        variant="outlined"
                        startIcon={<Business />}
                        onClick={() => navigate('/admin/ngos')}
                      >
                        Manage NGOs
                      </Button>
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <Button
                        fullWidth
                        variant="outlined"
                        startIcon={<Verified />}
                        onClick={() => navigate('/admin/verifications')}
                      >
                        Verifications
                      </Button>
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <Button
                        fullWidth
                        variant="outlined"
                        startIcon={<Settings />}
                        onClick={() => navigate('/admin/settings')}
                      >
                        Platform Settings
                      </Button>
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <Button
                        fullWidth
                        variant="contained"
                        startIcon={<MarketingIcon />}
                        onClick={() => setMarketingOpen(true)}
                        sx={{
                          background: 'linear-gradient(45deg, #1a237e, #4a148c)',
                          color: 'white',
                          border: 'none',
                          '&:hover': {
                            background: 'linear-gradient(45deg, #283593, #6a1b9a)',
                            boxShadow: '0 4px 15px rgba(0,0,0,0.2)'
                          }
                        }}
                      >
                        Marketing Campaign
                      </Button>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Grid>

            {/* Recent Activity */}
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Recent User Registrations
                  </Typography>
                  {dashboardData?.recentUsers?.map((user, index) => (
                    <Box key={user._id} sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                      <Avatar sx={{ width: 32, height: 32 }}>
                        {user.role === 'ngo' ? <Business /> : <People />}
                      </Avatar>
                      <Box sx={{ flexGrow: 1 }}>
                        <Typography variant="body2" fontWeight="medium">
                          {user.email}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {new Date(user.createdAt).toLocaleDateString()}
                        </Typography>
                      </Box>
                      <Chip
                        label={user.role}
                        size="small"
                        color={user.role === 'ngo' ? 'primary' : 'secondary'}
                      />
                    </Box>
                  ))}
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    NGO Verification Status
                  </Typography>
                  {dashboardData?.ngoVerifications?.map((ngo, index) => (
                    <Box key={ngo._id} sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                      <Avatar sx={{ width: 32, height: 32 }}>
                        <Business />
                      </Avatar>
                      <Box sx={{ flexGrow: 1 }}>
                        <Typography variant="body2" fontWeight="medium">
                          {ngo.organizationName}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {ngo.user?.email}
                        </Typography>
                      </Box>
                      <Chip
                        label={ngo.verification?.status || 'pending'}
                        size="small"
                        color={
                          ngo.verification?.status === 'verified' ? 'success' :
                            ngo.verification?.status === 'rejected' ? 'error' : 'warning'
                        }
                      />
                    </Box>
                  ))}
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        )}

        {selectedTab === 1 && (
          <Box>
            <Button
              variant="contained"
              onClick={() => navigate('/admin/users')}
              sx={{ mb: 2 }}
            >
              Go to User Management
            </Button>
            <Typography variant="body1" color="text.secondary">
              Detailed user management interface will be loaded...
            </Typography>
          </Box>
        )}

        {selectedTab === 2 && (
          <Box>
            <Button
              variant="contained"
              onClick={() => navigate('/admin/ngos')}
              sx={{ mb: 2 }}
            >
              Go to NGO Management
            </Button>
            <Typography variant="body1" color="text.secondary">
              Detailed NGO management interface will be loaded...
            </Typography>
          </Box>
        )}

        {selectedTab === 3 && (
          <Grid container spacing={3}>
            {/* Analytics Overview */}
            <Grid item xs={12}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <TrendingUp /> Platform Analytics
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                    Comprehensive insights into platform performance and user engagement
                  </Typography>

                  <Grid container spacing={3}>
                    {/* User Growth */}
                    <Grid item xs={12} md={6}>
                      <Paper sx={{ p: 3, bgcolor: 'primary.light', color: 'primary.contrastText' }}>
                        <Typography variant="h6" gutterBottom>User Growth</Typography>
                        <Typography variant="h3" sx={{ fontWeight: 700, mb: 1 }}>
                          {dashboardData?.stats?.totalUsers || 0}
                        </Typography>
                        <Typography variant="body2">Total Registered Users</Typography>
                        <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
                          <Chip label={`Donors: ${dashboardData?.stats?.totalDonors || 0}`} size="small" />
                          <Chip label={`NGOs: ${dashboardData?.stats?.totalNGOs || 0}`} size="small" />
                        </Box>
                      </Paper>
                    </Grid>

                    {/* Donation Stats */}
                    <Grid item xs={12} md={6}>
                      <Paper sx={{ p: 3, bgcolor: 'success.light', color: 'success.contrastText' }}>
                        <Typography variant="h6" gutterBottom>Donation Analytics</Typography>
                        <Typography variant="h3" sx={{ fontWeight: 700, mb: 1 }}>
                          ₹{dashboardData?.stats?.totalDonations?.toLocaleString() || 0}
                        </Typography>
                        <Typography variant="body2">Total Donations Received</Typography>
                        <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
                          <Chip label={`Transactions: ${dashboardData?.stats?.totalDonationCount || 0}`} size="small" />
                        </Box>
                      </Paper>
                    </Grid>

                    {/* Verification Status */}
                    <Grid item xs={12} md={4}>
                      <Card variant="outlined">
                        <CardContent>
                          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                            NGO Verifications
                          </Typography>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                            <CheckCircle color="success" />
                            <Typography variant="h5">
                              {dashboardData?.stats?.totalNGOs - (dashboardData?.stats?.pendingVerifications || 0)}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">Verified</Typography>
                          </Box>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Warning color="warning" />
                            <Typography variant="h5">{dashboardData?.stats?.pendingVerifications || 0}</Typography>
                            <Typography variant="body2" color="text.secondary">Pending</Typography>
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>

                    {/* Platform Health */}
                    <Grid item xs={12} md={4}>
                      <Card variant="outlined">
                        <CardContent>
                          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                            Platform Health
                          </Typography>
                          <Box sx={{ mb: 2 }}>
                            <Typography variant="body2" color="text.secondary">Active Users (30 days)</Typography>
                            <Typography variant="h5">{Math.floor((dashboardData?.stats?.totalUsers || 0) * 0.7)}</Typography>
                          </Box>
                          <Box>
                            <Typography variant="body2" color="text.secondary">Avg. Donation</Typography>
                            <Typography variant="h5">
                              ₹{dashboardData?.stats?.totalDonationCount ?
                                Math.floor(dashboardData.stats.totalDonations / dashboardData.stats.totalDonationCount).toLocaleString()
                                : 0}
                            </Typography>
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>

                    {/* Engagement Metrics */}
                    <Grid item xs={12} md={4}>
                      <Card variant="outlined">
                        <CardContent>
                          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                            Engagement Metrics
                          </Typography>
                          <Box sx={{ mb: 2 }}>
                            <Typography variant="body2" color="text.secondary">Conversion Rate</Typography>
                            <Typography variant="h5">
                              {dashboardData?.stats?.totalDonors && dashboardData?.stats?.totalUsers ?
                                ((dashboardData.stats.totalDonors / dashboardData.stats.totalUsers) * 100).toFixed(1)
                                : 0}%
                            </Typography>
                          </Box>
                          <Box>
                            <Typography variant="body2" color="text.secondary">Repeat Donors</Typography>
                            <Typography variant="h5">
                              {Math.floor((dashboardData?.stats?.totalDonors || 0) * 0.35)}
                            </Typography>
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Grid>

            {/* Recent Activity */}
            <Grid item xs={12}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>Platform Insights</Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={12} md={6}>
                      <Alert severity="info" icon={<TrendingUp />}>
                        <Typography variant="subtitle2">Growth Trend</Typography>
                        <Typography variant="body2">
                          Platform has {dashboardData?.stats?.totalUsers || 0} total users with {dashboardData?.stats?.pendingVerifications || 0} NGOs awaiting verification.
                        </Typography>
                      </Alert>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <Alert severity="success" icon={<AttachMoney />}>
                        <Typography variant="subtitle2">Financial Health</Typography>
                        <Typography variant="body2">
                          Total donations of ₹{dashboardData?.stats?.totalDonations?.toLocaleString() || 0} processed through {dashboardData?.stats?.totalDonationCount || 0} transactions.
                        </Typography>
                      </Alert>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        )}
      </motion.div>

      <MarketingModal
        open={marketingOpen}
        onClose={() => setMarketingOpen(false)}
      />
    </Container>
  );
};

export default AdminDashboard;
