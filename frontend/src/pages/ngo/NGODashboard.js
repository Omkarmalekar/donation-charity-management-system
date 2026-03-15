import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  Avatar,
  Chip,
  LinearProgress,
  CircularProgress,
  Alert,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Tooltip,
  Badge,
} from '@mui/material';
import {
  TrendingUp,
  People,
  AttachMoney,
  Verified,
  Campaign,
  Analytics,
  Refresh,
  Message,
  QrCode,
  Inventory,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useSocket } from '../../hooks/useSocket';

const NGODashboard = () => {
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [fundingGoalDialogOpen, setFundingGoalDialogOpen] = useState(false);
  const [newFundingGoal, setNewFundingGoal] = useState('');
  const [updatingGoal, setUpdatingGoal] = useState(false);
  useSelector((state) => state.auth);

  // Initialize socket for real-time updates
  const { socket } = useSocket();

  useEffect(() => {
    fetchDashboardData();
    fetchUnreadMessages();
  }, []);

  // Listen for donation notifications to refresh dashboard
  useEffect(() => {
    if (socket) {
      const handleDonationNotification = (data) => {
        console.log('🎉 New donation received, refreshing dashboard...', data);
        // Refresh dashboard data when new donation is received
        fetchDashboardData();
      };

      socket.on('donation-notification', handleDonationNotification);

      return () => {
        socket.off('donation-notification', handleDonationNotification);
      };
    }
  }, [socket]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      console.log('🔄 Fetching NGO dashboard data...');
      const response = await api.get('/ngo/dashboard');
      console.log('\n✅ Dashboard data received:', response.data);
      console.log('\n📊 REAL DATA (calculated from donations):');
      console.log('   💰 Total Donations: ₹' + response.data.stats.totalDonations.value);
      console.log('   📈 Growth: ' + response.data.stats.totalDonations.growth);
      console.log('   📋 Count: ' + (response.data.stats.totalDonations.count || 0) + ' donations');
      console.log('   👥 Active Donors: ' + response.data.stats.activeDonors.value);
      console.log('   🔼 Donor Growth: ' + response.data.stats.activeDonors.growth);
      console.log('\n⚙️ MANUAL METRICS (set by NGO, not auto-calculated):');
      console.log('   🎯 Lives Impacted: ' + response.data.stats.livesImpacted.value + ' (isManual: ' + (response.data.stats.livesImpacted.isManualMetric ? 'YES' : 'NO') + ')');
      console.log('   📣 Campaigns: ' + response.data.stats.campaigns.value);
      console.log('\n📊 Impact Analytics:');
      console.log('   Lives: ' + response.data.impactAnalytics.beneficiariesReached);
      console.log('   Projects: ' + response.data.impactAnalytics.projectsCompleted);
      console.log('   Communities: ' + response.data.impactAnalytics.communitiesServed);

      // Log recent donations
      console.log('\n📋 RECENT DONATIONS (Frontend):');
      if (response.data.recentDonations && response.data.recentDonations.length > 0) {
        console.log(`   Found ${response.data.recentDonations.length} recent donations`);
        response.data.recentDonations.forEach((donation, index) => {
          const donorName = donation.donor?.user?.profile?.firstName && donation.donor?.user?.profile?.lastName
            ? `${donation.donor.user.profile.firstName} ${donation.donor.user.profile.lastName}`
            : 'Unknown';
          console.log(`   ${index + 1}. ${donorName} - ₹${donation.amount}`);
        });
      } else {
        console.log('   ⚠️ No recent donations in response');
        console.log('   recentDonations exists:', !!response.data.recentDonations);
        console.log('   recentDonations length:', response.data.recentDonations?.length);
      }
      console.log('\n');

      setDashboardData(response.data);
      setError(null);
    } catch (error) {
      console.error('❌ Error fetching dashboard data:', error);
      console.error('Error details:', error.response?.data);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const fetchUnreadMessages = async () => {
    try {
      const response = await api.get('/messages/unread/count');
      setUnreadMessages(response.data.unreadCount);
    } catch (error) {
      console.error('Error fetching unread messages:', error);
    }
  };

  const handleUpdateFundingGoal = async () => {
    try {
      setUpdatingGoal(true);
      const goalAmount = parseFloat(newFundingGoal);

      if (isNaN(goalAmount) || goalAmount <= 0) {
        alert('Please enter a valid funding goal amount');
        return;
      }

      await api.put('/ngo/funding-goal', {
        annualGoal: goalAmount
      });

      // Refresh dashboard data to show updated goal
      await fetchDashboardData();

      setFundingGoalDialogOpen(false);
      setNewFundingGoal('');
    } catch (error) {
      console.error('Error updating funding goal:', error);
      alert('Failed to update funding goal. Please try again.');
    } finally {
      setUpdatingGoal(false);
    }
  };

  const handleOpenFundingGoalDialog = () => {
    setNewFundingGoal(dashboardData?.fundingGoal?.target?.toString() || '');
    setFundingGoalDialogOpen(true);
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
        <Button variant="contained" onClick={fetchDashboardData}>
          Retry
        </Button>
      </Container>
    );
  }

  if (!dashboardData) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Alert severity="info">
          No dashboard data available
        </Alert>
      </Container>
    );
  }

  const stats = [
    {
      title: 'Total Donations',
      value: `₹${dashboardData.stats.totalDonations.value.toLocaleString()}`,
      change: dashboardData.stats.totalDonations.growth,
      icon: <AttachMoney />,
      color: '#4caf50',
      isReal: true,
      subtitle: `${dashboardData.stats.totalDonations.count || 0} donations`,
    },
    {
      title: 'Active Donors',
      value: dashboardData.stats.activeDonors.value.toString(),
      change: dashboardData.stats.activeDonors.growth,
      icon: <People />,
      color: '#2196f3',
      isReal: true,
      subtitle: 'Unique donors',
    },
    {
      title: 'Lives Impacted',
      value: dashboardData.stats.livesImpacted.value.toLocaleString(),
      change: dashboardData.stats.livesImpacted.growth,
      icon: <TrendingUp />,
      color: '#ff9800',
      isReal: false,
      subtitle: dashboardData.stats.livesImpacted.isManualMetric ? '⚙️ Manual metric' : 'Calculated',
    },
    {
      title: 'Campaigns',
      value: dashboardData.stats.campaigns.value.toString(),
      change: dashboardData.stats.campaigns.growth,
      icon: <Campaign />,
      color: '#9c27b0',
      isReal: true,
      subtitle: `${dashboardData.stats.campaigns.active || 0} active`,
    },
  ];

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 600, mb: 1 }}>
              NGO Dashboard 🏢
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Manage your organization and track your impact.
            </Typography>
          </Box>
          <Tooltip title="Refresh Dashboard">
            <IconButton
              onClick={fetchDashboardData}
              disabled={loading}
              color="primary"
              sx={{
                bgcolor: 'primary.light',
                '&:hover': { bgcolor: 'primary.main', color: 'white' }
              }}
            >
              <Refresh />
            </IconButton>
          </Tooltip>
        </Box>
      </motion.div>

      {/* Verification Status */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
      >
        <Card sx={{ mb: 4, background: 'linear-gradient(135deg, #e8f5e8 0%, #f1f8e9 100%)' }}>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Avatar sx={{ bgcolor: '#4caf50', mr: 2 }}>
                <Verified />
              </Avatar>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 600, color: dashboardData.organization.verification.status === 'verified' ? '#2e7d32' : '#f57c00' }}>
                  Verification Status: {dashboardData.organization.verification.status === 'verified' ? 'Verified ✅' : 'Pending ⏳'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {dashboardData.organization.verification.status === 'verified'
                    ? 'Your organization has been verified and can receive donations.'
                    : 'Your verification is pending. You can receive donations once verified.'}
                </Typography>
              </Box>
            </Box>
          </CardContent>
        </Card>
      </motion.div>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {stats.map((stat, index) => (
          <Grid item xs={12} sm={6} md={3} key={stat.title}>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
            >
              <Card sx={{ height: '100%' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <Avatar sx={{ bgcolor: stat.color, mr: 2 }}>
                      {stat.icon}
                    </Avatar>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="h5" sx={{ fontWeight: 700 }}>
                        {stat.value}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {stat.title}
                      </Typography>
                      {stat.subtitle && (
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                          {stat.subtitle}
                        </Typography>
                      )}
                    </Box>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Chip
                      label={stat.change}
                      size="small"
                      color={stat.isReal ? "success" : "default"}
                      variant="outlined"
                    />
                    {!stat.isReal && (
                      <Tooltip title="This metric is set manually by your organization. Update it in your profile settings.">
                        <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                          ⚙️
                        </Typography>
                      </Tooltip>
                    )}
                  </Box>
                </CardContent>
              </Card>
            </motion.div>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={3}>
        {/* Funding Goal Progress */}
        <Grid item xs={12} md={8}>
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
                  🎯 Annual Funding Goal
                </Typography>

                <Box sx={{ mb: 2 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                    <Typography variant="body1">
                      ₹{dashboardData.fundingGoal.raised.toLocaleString()} of ₹{dashboardData.fundingGoal.target.toLocaleString()} raised
                    </Typography>
                    <Typography variant="body1" sx={{ fontWeight: 600 }}>
                      {dashboardData.fundingGoal.percentage.toFixed(0)}%
                    </Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={dashboardData.fundingGoal.percentage}
                    sx={{ height: 8, borderRadius: 4 }}
                  />
                </Box>

                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    ₹{(dashboardData.fundingGoal.target - dashboardData.fundingGoal.raised).toLocaleString()} remaining to reach your annual goal
                  </Typography>
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={handleOpenFundingGoalDialog}
                    sx={{ ml: 2 }}
                  >
                    Update Goal
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
                  📊 Impact Analytics
                </Typography>

                <Grid container spacing={3}>
                  <Grid item xs={12} sm={4}>
                    <Box textAlign="center">
                      <Typography variant="h3" sx={{ fontWeight: 700, color: '#1976d2' }}>
                        {dashboardData.impactAnalytics.beneficiariesReached.toLocaleString()}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Lives Impacted
                      </Typography>
                    </Box>
                  </Grid>

                  <Grid item xs={12} sm={4}>
                    <Box textAlign="center">
                      <Typography variant="h3" sx={{ fontWeight: 700, color: '#388e3c' }}>
                        {dashboardData.impactAnalytics.projectsCompleted}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Projects Completed
                      </Typography>
                    </Box>
                  </Grid>

                  <Grid item xs={12} sm={4}>
                    <Box textAlign="center">
                      <Typography variant="h3" sx={{ fontWeight: 700, color: '#7b1fa2' }}>
                        {dashboardData.impactAnalytics.communitiesServed}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Communities Served
                      </Typography>
                    </Box>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </motion.div>
        </Grid>

        {/* Quick Actions */}
        <Grid item xs={12} md={4}>
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
                  🚀 Quick Actions
                </Typography>

                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <Button
                    fullWidth
                    variant="contained"
                    startIcon={<Campaign />}
                    onClick={() => navigate('/ngo/campaigns/create')}
                    sx={{
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    }}
                  >
                    Create Campaign
                  </Button>

                  <Button
                    fullWidth
                    variant="outlined"
                    startIcon={<Campaign />}
                    onClick={() => navigate('/ngo/campaigns')}
                  >
                    Manage Campaigns
                  </Button>

                  <Button
                    fullWidth
                    variant="outlined"
                    startIcon={<Analytics />}
                    onClick={() => navigate('/ngo/analytics')}
                  >
                    View Analytics
                  </Button>

                  <Button
                    fullWidth
                    variant="outlined"
                    startIcon={<People />}
                    onClick={() => navigate('/ngo/donors')}
                  >
                    Manage Donors
                  </Button>

                  <Button
                    fullWidth
                    variant="outlined"
                    startIcon={<Inventory />}
                    onClick={() => navigate('/ngo/material-donations')}
                  >
                    Material Donations
                  </Button>

                  <Button
                    fullWidth
                    variant="outlined"
                    startIcon={<QrCode />}
                    onClick={() => navigate('/ngo/qr-code')}
                  >
                    QR Code Payments
                  </Button>

                  <Button
                    fullWidth
                    variant="outlined"
                    startIcon={
                      <Badge badgeContent={unreadMessages} color="error">
                        <Message />
                      </Badge>
                    }
                    onClick={() => navigate('/ngo/messages')}
                    color="primary"
                    sx={{
                      position: 'relative',
                    }}
                  >
                    View Messages
                    {unreadMessages > 0 && (
                      <Chip
                        label={unreadMessages}
                        color="error"
                        size="small"
                        sx={{ ml: 1 }}
                      />
                    )}
                  </Button>

                  <Button
                    fullWidth
                    variant="outlined"
                    onClick={() => navigate('/ngo/profile')}
                  >
                    Update Profile
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </motion.div>
        </Grid>
      </Grid>

      {/* Recent Donations Section */}
      {dashboardData?.recentDonations && dashboardData.recentDonations.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
        >
          <Card sx={{ mt: 3 }}>
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
                💝 Recent Donations
              </Typography>

              <Grid container spacing={2}>
                {dashboardData.recentDonations.map((donation, index) => (
                  <Grid item xs={12} key={donation._id}>
                    <Card variant="outlined" sx={{ p: 2 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <Avatar sx={{ bgcolor: 'primary.main' }}>
                            {donation.donor?.user?.profile?.firstName?.charAt(0) || 'D'}
                          </Avatar>
                          <Box>
                            <Typography variant="body1" sx={{ fontWeight: 600 }}>
                              {(() => {
                                const firstName = donation.donor?.user?.profile?.firstName || '';
                                const lastName = donation.donor?.user?.profile?.lastName || '';
                                const fullName = `${firstName} ${lastName}`.trim();

                                if (fullName) {
                                  return fullName;
                                } else if (donation.donor?.user) {
                                  return `Donor ${donation.donor._id?.substring(0, 8) || 'Unknown'}`;
                                } else {
                                  return 'Unknown Donor (No data)';
                                }
                              })()}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              {new Date(donation.createdAt).toLocaleDateString()} •
                              {donation.publicMessage && ` "${donation.publicMessage}"`}
                            </Typography>
                          </Box>
                        </Box>
                        <Box sx={{ textAlign: 'right' }}>
                          <Typography variant="h6" sx={{ fontWeight: 700, color: 'primary.main' }}>
                            ₹{donation.amount?.toLocaleString()}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {donation.type === 'recurring' ? 'Recurring' : 'One-time'}
                          </Typography>
                        </Box>
                      </Box>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Funding Goal Update Dialog */}
      <Dialog open={fundingGoalDialogOpen} onClose={() => setFundingGoalDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Update Annual Funding Goal</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Set your organization's annual fundraising target. This helps track your progress and shows donors your goals.
          </Typography>
          <TextField
            autoFocus
            margin="dense"
            label="Annual Funding Goal (₹)"
            type="number"
            fullWidth
            variant="outlined"
            value={newFundingGoal}
            onChange={(e) => setNewFundingGoal(e.target.value)}
            placeholder="e.g., 500000"
            InputProps={{
              startAdornment: <Typography sx={{ mr: 1 }}>₹</Typography>,
            }}
          />
          <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
            Current goal: ₹{dashboardData?.fundingGoal?.target?.toLocaleString() || '0'}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setFundingGoalDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleUpdateFundingGoal}
            variant="contained"
            disabled={updatingGoal}
          >
            {updatingGoal ? 'Updating...' : 'Update Goal'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default NGODashboard;
