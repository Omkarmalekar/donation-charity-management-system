import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Grid,
  Button,
  CircularProgress,
  Alert,
  Tab,
  Tabs,
} from '@mui/material';
import {
  Analytics as AnalyticsIcon,
  ArrowBack,
  TrendingUp,
  People,
  AttachMoney,
  Assessment,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

const Analytics = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [timeframe, setTimeframe] = useState('30d');

  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      console.log(`📊 Fetching analytics for timeframe: ${timeframe}`);
      
      const response = await api.get(`/ngo/analytics?timeframe=${timeframe}`);
      console.log('✅ Analytics data:', response.data);
      
      setAnalyticsData(response.data);
      setError(null);
    } catch (err) {
      console.error('❌ Analytics fetch error:', err);
      setError('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  }, [timeframe]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const timeframes = [
    { label: '7 Days', value: '7d' },
    { label: '30 Days', value: '30d' },
    { label: '90 Days', value: '90d' },
    { label: '1 Year', value: '1y' },
  ];

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
        <Button variant="contained" onClick={fetchAnalytics}>
          Retry
        </Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Button
          startIcon={<ArrowBack />}
          onClick={() => navigate('/ngo/dashboard')}
          sx={{ mb: 3 }}
        >
          Back to Dashboard
        </Button>

        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
              <AnalyticsIcon sx={{ fontSize: 40, color: 'primary.main' }} />
              <Typography variant="h4" sx={{ fontWeight: 600 }}>
                Analytics Dashboard
              </Typography>
            </Box>
            <Typography variant="body1" color="text.secondary">
              Track your organization's performance and impact metrics.
            </Typography>
          </Box>

          <Tabs
            value={timeframe}
            onChange={(e, newValue) => setTimeframe(newValue)}
            sx={{ bgcolor: 'background.paper', borderRadius: 1 }}
          >
            {timeframes.map((tf) => (
              <Tab key={tf.value} label={tf.label} value={tf.value} />
            ))}
          </Tabs>
        </Box>

        {/* Donation Analytics */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <AttachMoney sx={{ color: '#4caf50', mr: 1 }} />
                  <Typography variant="h6">Total Donations</Typography>
                </Box>
                <Typography variant="h4" sx={{ fontWeight: 700, color: '#4caf50', mb: 1 }}>
                  ₹{analyticsData?.donations?.total?.toLocaleString() || 0}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {analyticsData?.donations?.count || 0} donations
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <TrendingUp sx={{ color: '#2196f3', mr: 1 }} />
                  <Typography variant="h6">Average Donation</Typography>
                </Box>
                <Typography variant="h4" sx={{ fontWeight: 700, color: '#2196f3', mb: 1 }}>
                  ₹{analyticsData?.donations?.average?.toFixed(2) || 0}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Per donation
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <People sx={{ color: '#ff9800', mr: 1 }} />
                  <Typography variant="h6">Total Donors</Typography>
                </Box>
                <Typography variant="h4" sx={{ fontWeight: 700, color: '#ff9800', mb: 1 }}>
                  {analyticsData?.donors?.total || 0}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {analyticsData?.donors?.active || 0} active
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <Assessment sx={{ color: '#9c27b0', mr: 1 }} />
                  <Typography variant="h6">Retention Rate</Typography>
                </Box>
                <Typography variant="h4" sx={{ fontWeight: 700, color: '#9c27b0', mb: 1 }}>
                  {analyticsData?.donors?.retention?.toFixed(0) || 0}%
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Donor retention
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Impact Metrics */}
        <Card sx={{ mb: 4 }}>
          <CardContent>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
              📊 Impact Metrics
            </Typography>
            <Grid container spacing={3}>
              <Grid item xs={12} sm={6} md={3}>
                <Box textAlign="center">
                  <Typography variant="h3" sx={{ fontWeight: 700, color: '#1976d2' }}>
                    {analyticsData?.impact?.beneficiariesReached || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Lives Impacted
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Box textAlign="center">
                  <Typography variant="h3" sx={{ fontWeight: 700, color: '#388e3c' }}>
                    {analyticsData?.impact?.projectsCompleted || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Projects Completed
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Box textAlign="center">
                  <Typography variant="h3" sx={{ fontWeight: 700, color: '#7b1fa2' }}>
                    {analyticsData?.impact?.communitiesServed || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Communities Served
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Box textAlign="center">
                  <Typography variant="h3" sx={{ fontWeight: 700, color: '#f57c00' }}>
                    {analyticsData?.impact?.volunteersEngaged || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Volunteers
                  </Typography>
                </Box>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Performance Metrics */}
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
              🎯 Performance Metrics
            </Typography>
            <Grid container spacing={3}>
              <Grid item xs={12} sm={6} md={3}>
                <Box>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    Donor Retention Rate
                  </Typography>
                  <Typography variant="h5" sx={{ fontWeight: 600 }}>
                    {analyticsData?.performance?.donorRetentionRate?.toFixed(1) || 0}%
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Box>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    Project Success Rate
                  </Typography>
                  <Typography variant="h5" sx={{ fontWeight: 600 }}>
                    {analyticsData?.performance?.projectSuccessRate?.toFixed(1) || 0}%
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Box>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    Fund Utilization Rate
                  </Typography>
                  <Typography variant="h5" sx={{ fontWeight: 600 }}>
                    {analyticsData?.performance?.fundUtilizationRate?.toFixed(1) || 0}%
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Box>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    Response Time
                  </Typography>
                  <Typography variant="h5" sx={{ fontWeight: 600 }}>
                    {analyticsData?.performance?.responseTime?.toFixed(0) || 0}h
                  </Typography>
                </Box>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      </motion.div>
    </Container>
  );
};

export default Analytics;
