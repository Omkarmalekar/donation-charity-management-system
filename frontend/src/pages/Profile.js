import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  TextField,
  Button,
  Grid,
  Alert,
  CircularProgress,
  Divider,
  Avatar,
  Chip,
  MenuItem,
  FormControlLabel,
  Switch,
  InputAdornment,
} from '@mui/material';
import {
  AccountCircle,
  ArrowBack,
  Save,
  Edit,
  Email,
  Phone,
  Work,
  Home,
  Favorite,
  Notifications,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import api from '../services/api';

const Profile = () => {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const [profileData, setProfileData] = useState({
    donorType: 'individual',
    occupation: '',
    employer: '',
    incomeRange: '',
    organizationName: '',
  });

  const [preferences, setPreferences] = useState({
    donationStyle: 'one-time',
    frequency: 'monthly',
    newsletter: true,
    impactReports: true,
    eventInvitations: true,
    donationReminders: true,
    preferredChannel: 'email',
  });

  const [userInfo, setUserInfo] = useState({
    firstName: '',
    lastName: '',
    email: '',
  });

  // Redirect NGOs to their dedicated profile page
  useEffect(() => {
    if (user?.role === 'ngo') {
      console.log('🔄 NGO detected, redirecting to NGO profile page...');
      navigate('/ngo/profile');
      return;
    }
    fetchProfile();
  }, [user, navigate]);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      console.log('📄 Fetching donor profile...');

      const response = await api.get('/donor/profile');
      console.log('✅ Profile data:', response.data);

      const profile = response.data;
      setProfileData({
        donorType: profile.donorType || 'individual',
        occupation: profile.occupation || '',
        employer: profile.employer || '',
        incomeRange: profile.incomeRange || '',
        organizationName: profile.organizationName || '',
      });

      setPreferences({
        donationStyle: profile.preferences?.donationStyle || 'one-time',
        frequency: profile.preferences?.frequency || 'monthly',
        newsletter: profile.communication?.newsletter !== false,
        impactReports: profile.communication?.impactReports !== false,
        eventInvitations: profile.communication?.eventInvitations !== false,
        donationReminders: profile.communication?.donationReminders !== false,
        preferredChannel: profile.communication?.preferredChannel || 'email',
      });

      setUserInfo({
        firstName: profile.user?.profile?.firstName || '',
        lastName: profile.user?.profile?.lastName || '',
        email: profile.user?.email || '',
      });

      setError(null);
    } catch (err) {
      console.error('❌ Profile fetch error:', err);
      setError('Failed to load profile data');
    } finally {
      setLoading(false);
    }
  };

  const handleProfileChange = (e) => {
    setProfileData({
      ...profileData,
      [e.target.name]: e.target.value,
    });
  };

  const handlePreferenceChange = (e) => {
    const { name, value, checked, type } = e.target;
    setPreferences({
      ...preferences,
      [name]: type === 'checkbox' ? checked : value,
    });
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(false);

    try {
      console.log('📤 Updating profile...', profileData);

      await api.put('/donor/profile', profileData);
      console.log('✅ Profile updated');

      setSuccess(true);
      await fetchProfile();
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error('❌ Profile update error:', err);
      setError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdatePreferences = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(false);

    try {
      console.log('📤 Updating preferences...', preferences);

      // Split preferences into different API calls
      await api.put('/donor/preferences', {
        donationStyle: preferences.donationStyle,
        frequency: preferences.frequency,
      });

      console.log('✅ Preferences updated');

      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error('❌ Preferences update error:', err);
      setError(err.response?.data?.message || 'Failed to update preferences');
    } finally {
      setSaving(false);
    }
  };

  // Don't render anything if redirecting
  if (user?.role === 'ngo') {
    return null;
  }

  if (loading) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Button
          startIcon={<ArrowBack />}
          onClick={() => navigate(user?.role === 'donor' ? '/donor/dashboard' : '/dashboard')}
          sx={{ mb: 3 }}
        >
          Back to Dashboard
        </Button>

        <Box sx={{ mb: 4, display: 'flex', alignItems: 'center', gap: 3 }}>
          <Avatar
            sx={{
              width: 80,
              height: 80,
              bgcolor: 'primary.main',
              fontSize: '2rem',
            }}
          >
            {userInfo.firstName?.charAt(0) || 'U'}{userInfo.lastName?.charAt(0) || ''}
          </Avatar>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 600 }}>
              {userInfo.firstName} {userInfo.lastName}
            </Typography>
            <Typography variant="body1" color="text.secondary">
              {userInfo.email}
            </Typography>
            <Chip
              label={profileData.donorType}
              size="small"
              color="primary"
              sx={{ mt: 1, textTransform: 'capitalize' }}
            />
          </Box>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success" sx={{ mb: 3 }}>
            Changes saved successfully!
          </Alert>
        )}

        {/* Profile Information */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
              <AccountCircle /> Profile Information
            </Typography>

            <form onSubmit={handleUpdateProfile}>
              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    select
                    label="Donor Type"
                    name="donorType"
                    value={profileData.donorType}
                    onChange={handleProfileChange}
                    disabled={saving}
                  >
                    <MenuItem value="individual">Individual</MenuItem>
                    <MenuItem value="corporate">Corporate</MenuItem>
                    <MenuItem value="foundation">Foundation</MenuItem>
                    <MenuItem value="trust">Trust</MenuItem>
                  </TextField>
                </Grid>

                {profileData.donorType === 'individual' && (
                  <>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Occupation"
                        name="occupation"
                        value={profileData.occupation}
                        onChange={handleProfileChange}
                        disabled={saving}
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <Work />
                            </InputAdornment>
                          ),
                        }}
                      />
                    </Grid>

                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Employer"
                        name="employer"
                        value={profileData.employer}
                        onChange={handleProfileChange}
                        disabled={saving}
                      />
                    </Grid>

                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        select
                        label="Income Range"
                        name="incomeRange"
                        value={profileData.incomeRange}
                        onChange={handleProfileChange}
                        disabled={saving}
                      >
                        <MenuItem value="<25k">Less than ₹25,000</MenuItem>
                        <MenuItem value="25k-50k">₹25,000 - ₹50,000</MenuItem>
                        <MenuItem value="50k-100k">₹50,000 - ₹1,00,000</MenuItem>
                        <MenuItem value="100k-250k">₹1,00,000 - ₹2,50,000</MenuItem>
                        <MenuItem value="250k-500k">₹2,50,000 - ₹5,00,000</MenuItem>
                        <MenuItem value="500k+">Above ₹5,00,000</MenuItem>
                      </TextField>
                    </Grid>
                  </>
                )}

                {(profileData.donorType === 'corporate' ||
                  profileData.donorType === 'foundation' ||
                  profileData.donorType === 'trust') && (
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Organization Name"
                      name="organizationName"
                      value={profileData.organizationName}
                      onChange={handleProfileChange}
                      disabled={saving}
                    />
                  </Grid>
                )}

                <Grid item xs={12}>
                  <Divider sx={{ my: 2 }} />
                  <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    disabled={saving}
                    startIcon={saving ? <CircularProgress size={20} /> : <Save />}
                  >
                    {saving ? 'Saving...' : 'Update Profile'}
                  </Button>
                </Grid>
              </Grid>
            </form>
          </CardContent>
        </Card>

        {/* Donation Preferences */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
              <Favorite /> Donation Preferences
            </Typography>

            <form onSubmit={handleUpdatePreferences}>
              <Grid container spacing={3}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    select
                    label="Donation Style"
                    name="donationStyle"
                    value={preferences.donationStyle}
                    onChange={handlePreferenceChange}
                    disabled={saving}
                  >
                    <MenuItem value="one-time">One-time</MenuItem>
                    <MenuItem value="recurring">Recurring</MenuItem>
                    <MenuItem value="project-based">Project-based</MenuItem>
                    <MenuItem value="emergency-response">Emergency Response</MenuItem>
                  </TextField>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    select
                    label="Preferred Frequency"
                    name="frequency"
                    value={preferences.frequency}
                    onChange={handlePreferenceChange}
                    disabled={saving}
                  >
                    <MenuItem value="weekly">Weekly</MenuItem>
                    <MenuItem value="monthly">Monthly</MenuItem>
                    <MenuItem value="quarterly">Quarterly</MenuItem>
                    <MenuItem value="annually">Annually</MenuItem>
                    <MenuItem value="as-needed">As Needed</MenuItem>
                  </TextField>
                </Grid>

                <Grid item xs={12}>
                  <Divider sx={{ my: 2 }} />
                  <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    disabled={saving}
                    startIcon={saving ? <CircularProgress size={20} /> : <Save />}
                  >
                    {saving ? 'Saving...' : 'Update Preferences'}
                  </Button>
                </Grid>
              </Grid>
            </form>
          </CardContent>
        </Card>

        {/* Communication Preferences */}
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
              <Notifications /> Communication Preferences
            </Typography>

            <Grid container spacing={2}>
              <Grid item xs={12}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={preferences.newsletter}
                      onChange={handlePreferenceChange}
                      name="newsletter"
                      disabled={saving}
                    />
                  }
                  label="Receive newsletter updates"
                />
              </Grid>

              <Grid item xs={12}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={preferences.impactReports}
                      onChange={handlePreferenceChange}
                      name="impactReports"
                      disabled={saving}
                    />
                  }
                  label="Receive impact reports"
                />
              </Grid>

              <Grid item xs={12}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={preferences.eventInvitations}
                      onChange={handlePreferenceChange}
                      name="eventInvitations"
                      disabled={saving}
                    />
                  }
                  label="Receive event invitations"
                />
              </Grid>

              <Grid item xs={12}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={preferences.donationReminders}
                      onChange={handlePreferenceChange}
                      name="donationReminders"
                      disabled={saving}
                    />
                  }
                  label="Receive donation reminders"
                />
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  select
                  label="Preferred Communication Channel"
                  name="preferredChannel"
                  value={preferences.preferredChannel}
                  onChange={handlePreferenceChange}
                  disabled={saving}
                  sx={{ mt: 2 }}
                >
                  <MenuItem value="email">Email</MenuItem>
                  <MenuItem value="sms">SMS</MenuItem>
                  <MenuItem value="push">Push Notifications</MenuItem>
                  <MenuItem value="mail">Mail</MenuItem>
                </TextField>
              </Grid>

              <Grid item xs={12}>
                <Alert severity="info" sx={{ mt: 2 }}>
                  <strong>Note:</strong> You can update your communication preferences at any time. We respect your privacy and will only send communications you've opted into.
                </Alert>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      </motion.div>
    </Container>
  );
};

export default Profile;
