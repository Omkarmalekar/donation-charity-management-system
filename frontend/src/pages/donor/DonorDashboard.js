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
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
} from '@mui/material';
import {
  TrendingUp,
  Favorite,
  EmojiEvents,
  Add,
  Notifications,
  Close,
  Info,
  Message as MessageIcon,
  Explore,
  Person,
  Campaign as CampaignIcon,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import DonationForm from '../../components/common/DonationForm';
import CampaignNewsTicker from '../../components/donor/CampaignNewsTicker';
import RewardsBadges from '../../components/donor/RewardsBadges';

const DonorDashboard = () => {
  useSelector((state) => state.auth);
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [donationModalOpen, setDonationModalOpen] = useState(false);
  const [selectedNGO, setSelectedNGO] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const response = await api.get('/donor/dashboard');
      setDashboardData(response.data);
      setError(null);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleDonateClick = (ngo) => {
    setSelectedNGO(ngo);
    setDonationModalOpen(true);
  };

  const handleDonationSuccess = (data) => {
    console.log('Donation successful:', data);
    setDonationModalOpen(false);
    // Refresh dashboard data to show updated stats
    fetchDashboardData();
  };

  const handleCloseDonationModal = () => {
    setDonationModalOpen(false);
    setSelectedNGO(null);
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
      title: 'Total Donated',
      value: `₹${dashboardData.stats.totalDonated.value.toLocaleString()}`,
      change: `${dashboardData.stats.totalDonated.growth}%`,
      icon: <Favorite />,
      color: '#e91e63',
    },
    {
      title: 'NGOs Supported',
      value: dashboardData.stats.ngoSupported.value.toString(),
      change: dashboardData.stats.ngoSupported.growth,
      icon: <TrendingUp />,
      color: '#2196f3',
    },
    {
      title: 'Lives Impacted',
      value: dashboardData.stats.livesImpacted.value.toLocaleString(),
      change: dashboardData.stats.livesImpacted.growth,
      icon: <EmojiEvents />,
      color: '#ff9800',
    },
    {
      title: 'Donations Made',
      value: dashboardData.stats.donationCount.value.toString(),
      change: dashboardData.stats.donationCount.growth,
      icon: <Notifications />,
      color: '#4caf50',
    },
  ];

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Box sx={{ mb: 4 }}>
          <Box sx={{ mb: { xs: 3, md: 2 } }}>
            <Typography variant="h4" sx={{ fontWeight: 600, mb: 1, fontSize: { xs: '1.75rem', md: '2.125rem' } }}>
              Welcome Back, {dashboardData.profile.name}! 👋
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ fontSize: { xs: '0.875rem', md: '1rem' } }}>
              Here's your impact summary and recommended opportunities to make a difference.
            </Typography>
          </Box>
          <Box sx={{
            display: 'flex',
            gap: { xs: 1, sm: 1.5, md: 2 },
            flexWrap: 'wrap',
            justifyContent: { xs: 'flex-start', sm: 'flex-start' }
          }}>
            <Button
              variant="outlined"
              startIcon={<CampaignIcon />}
              onClick={() => navigate('/donor/campaigns')}
              sx={{
                height: 'fit-content',
                fontSize: { xs: '0.75rem', sm: '0.875rem' },
                px: { xs: 1.5, sm: 2 },
                py: { xs: 0.5, sm: 0.75 }
              }}
            >
              Campaigns
            </Button>
            <Button
              variant="outlined"
              startIcon={<Explore />}
              onClick={() => navigate('/donor/ngos')}
              sx={{
                height: 'fit-content',
                fontSize: { xs: '0.75rem', sm: '0.875rem' },
                px: { xs: 1.5, sm: 2 },
                py: { xs: 0.5, sm: 0.75 }
              }}
            >
              <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>Browse NGOs</Box>
              <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>Browse</Box>
            </Button>
            <Button
              variant="contained"
              startIcon={<Favorite />}
              onClick={() => navigate('/donor/donations')}
              sx={{
                height: 'fit-content',
                fontSize: { xs: '0.75rem', sm: '0.875rem' },
                px: { xs: 1.5, sm: 2 },
                py: { xs: 0.5, sm: 0.75 }
              }}
            >
              <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>My Donations</Box>
              <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>Donations</Box>
            </Button>
            <Button
              variant="outlined"
              startIcon={<MessageIcon />}
              onClick={() => navigate('/donor/messages')}
              sx={{
                height: 'fit-content',
                fontSize: { xs: '0.75rem', sm: '0.875rem' },
                px: { xs: 1.5, sm: 2 },
                py: { xs: 0.5, sm: 0.75 }
              }}
            >
              Messages
            </Button>
            <Button
              variant="outlined"
              startIcon={<Person />}
              onClick={() => navigate('/donor/profile')}
              sx={{
                height: 'fit-content',
                fontSize: { xs: '0.75rem', sm: '0.875rem' },
                px: { xs: 1.5, sm: 2 },
                py: { xs: 0.5, sm: 0.75 }
              }}
            >
              Profile
            </Button>
          </Box>
        </Box>
        <CampaignNewsTicker />

        {/* Rewards and milestones */}
        {dashboardData && (
          <Box sx={{ mt: 4 }}>
            <RewardsBadges
              donorData={{
                engagement: dashboardData.engagement,
                donationHistory: {
                  totalDonations: dashboardData.stats.donationCount.value
                }
              }}
            />
          </Box>
        )}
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
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {stat.value}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {stat.title}
                      </Typography>
                    </Box>
                  </Box>
                  <Chip
                    label={stat.change}
                    size="small"
                    color="success"
                    variant="outlined"
                  />
                </CardContent>
              </Card>
            </motion.div>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={3}>
        {/* AI Recommendations */}
        <Grid item xs={12}>
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                  <Typography variant="h6" sx={{ fontWeight: 600, mb: 3, fontSize: { xs: '1rem', md: '1.25rem' } }}>
                    Recommendations for You
                  </Typography>
                  <Button
                    variant="outlined"
                    size="small"
                    onClick={() => navigate('/donor/ngos')}
                    sx={{ fontSize: { xs: '0.75rem', md: '0.875rem' } }}
                  >
                    View All
                  </Button>
                </Box>

                <Grid container spacing={2}>
                  {dashboardData.recommendedNGOs.slice(0, 4).map((ngo, index) => (
                    <Grid item xs={12} sm={6} md={6} lg={6} key={ngo.id}>
                      <Card variant="outlined" sx={{ height: '100%' }}>
                        <CardContent>
                          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                            <Avatar
                              sx={{ width: 48, height: 48, mr: 2 }}
                            >
                              {ngo.name ? ngo.name[0] : 'N'}
                            </Avatar>
                            <Box sx={{ flexGrow: 1 }}>
                              <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                                {ngo.name || 'Unknown NGO'}
                              </Typography>
                              <Box sx={{ display: 'flex', gap: 0.5, mb: 1 }}>
                                {(ngo.categories || []).slice(0, 2).map((category) => (
                                  <Chip
                                    key={category}
                                    label={category}
                                    size="small"
                                    variant="outlined"
                                  />
                                ))}
                              </Box>
                            </Box>
                          </Box>

                          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                            {ngo.description || 'No description available'}
                          </Typography>

                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                            <Typography variant="body2">
                              Match Score: <strong>{ngo.matchScore || 0}%</strong>
                            </Typography>
                            <Typography variant="body2">
                              Impact: <strong>{ngo.impactScore || 0}/100</strong>
                            </Typography>
                          </Box>

                          <LinearProgress
                            variant="determinate"
                            value={ngo.matchScore || 0}
                            sx={{ mb: 2 }}
                          />

                          <Box sx={{ display: 'flex', gap: 1 }}>
                            <Button
                              fullWidth
                              variant="outlined"
                              size="small"
                              startIcon={<Info />}
                              onClick={() => navigate(`/donor/ngos/${ngo.id}`)}
                            >
                              View Details
                            </Button>
                            <Button
                              fullWidth
                              variant="contained"
                              size="small"
                              startIcon={<Add />}
                              onClick={() => handleDonateClick(ngo)}
                            >
                              Donate
                            </Button>
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
              </CardContent>
            </Card>
          </motion.div>
        </Grid>
      </Grid>

      {/* Donation Modal */}
      <Dialog
        open={donationModalOpen}
        onClose={handleCloseDonationModal}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6">
              Make a Donation
            </Typography>
            <IconButton onClick={handleCloseDonationModal}>
              <Close />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent>
          {selectedNGO && (
            <DonationForm
              ngo={selectedNGO}
              onSuccess={handleDonationSuccess}
            />
          )}
        </DialogContent>
      </Dialog>
    </Container>
  );
};

export default DonorDashboard;
