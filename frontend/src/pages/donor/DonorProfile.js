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
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  CircularProgress,
  Divider,
  FormControlLabel,
  Switch,
  Avatar,
  IconButton,
} from '@mui/material';
import {
  Person,
  Phone,
  Email,
  Work,
  Business,
  Save,
  ArrowBack,
  Edit,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

const DonorProfile = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  
  // User profile data
  const [userProfile, setUserProfile] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    bio: '',
    location: {
      country: '',
      state: '',
      city: ''
    }
  });

  // Donor-specific data
  const [donorProfile, setDonorProfile] = useState({
    donorType: 'individual',
    occupation: '',
    employer: '',
    incomeRange: '',
    organizationName: '',
    organizationSize: '',
    industry: '',
    preferences: {
      causes: [],
      communicationFrequency: 'monthly',
      newsletter: true,
      updates: true,
      events: false
    }
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await api.get('/donor/profile');
      
      if (response.data.user?.profile) {
        setUserProfile(prev => ({
          ...prev,
          firstName: response.data.user.profile.firstName || '',
          lastName: response.data.user.profile.lastName || '',
          phone: response.data.user.profile.phone || '',
          bio: response.data.user.profile.bio || '',
          location: {
            country: response.data.user.profile.location?.country || '',
            state: response.data.user.profile.location?.state || '',
            city: response.data.user.profile.location?.city || ''
          }
        }));
      }
      
      if (response.data.donor) {
        setDonorProfile(prev => ({
          ...prev,
          donorType: response.data.donor.donorType || 'individual',
          occupation: response.data.donor.occupation || '',
          employer: response.data.donor.employer || '',
          incomeRange: response.data.donor.incomeRange || '',
          organizationName: response.data.donor.organizationName || '',
          organizationSize: response.data.donor.organizationSize || '',
          industry: response.data.donor.industry || '',
          preferences: {
            causes: response.data.donor.preferences?.causes || [],
            communicationFrequency: response.data.donor.preferences?.communicationFrequency || 'monthly',
            newsletter: response.data.donor.preferences?.newsletter !== undefined ? response.data.donor.preferences.newsletter : true,
            updates: response.data.donor.preferences?.updates !== undefined ? response.data.donor.preferences.updates : true,
            events: response.data.donor.preferences?.events !== undefined ? response.data.donor.preferences.events : false
          }
        }));
      }
      
      setError(null);
    } catch (err) {
      console.error('Error fetching profile:', err);
      setError('Failed to load profile data');
    } finally {
      setLoading(false);
    }
  };

  const handleUserProfileChange = (field, value) => {
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      setUserProfile(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value
        }
      }));
    } else {
      setUserProfile(prev => ({
        ...prev,
        [field]: value
      }));
    }
  };

  const handleDonorProfileChange = (field, value) => {
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      setDonorProfile(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value
        }
      }));
    } else {
      setDonorProfile(prev => ({
        ...prev,
        [field]: value
      }));
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);

      console.log('💾 SAVING PROFILE DATA:');
      console.log('📱 userProfile being sent:', userProfile);
      console.log('🎯 donorProfile being sent:', donorProfile);
      console.log('📞 Phone number specifically:', userProfile.phone);
      console.log('🔗 Making request to:', '/donor/profile');

      const response = await api.put('/donor/profile', {
        userProfile,
        donorProfile
      });

      console.log('✅ Profile save response:', response.data);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error('❌ DETAILED ERROR saving profile:');
      console.error('   - Error object:', err);
      console.error('   - Response status:', err.response?.status);
      console.error('   - Response data:', err.response?.data);
      console.error('   - Request URL:', err.config?.url);
      console.error('   - Request method:', err.config?.method);
      
      if (err.response?.status === 401) {
        setError('Authentication failed. Please login again.');
      } else if (err.response?.status === 404) {
        setError('Profile update endpoint not found. Please contact support.');
      } else {
        setError(`Failed to save profile: ${err.response?.data?.message || err.message}`);
      }
    } finally {
      setSaving(false);
    }
  };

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
          onClick={() => navigate('/donor/dashboard')}
          sx={{ mb: 3 }}
        >
          Back to Dashboard
        </Button>

        <Box sx={{ mb: 4 }}>
          <Typography variant="h4" sx={{ fontWeight: 600, mb: 1 }}>
            My Profile
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Manage your personal information and donation preferences. This information helps NGOs provide better service and communication.
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success" sx={{ mb: 3 }}>
            Profile updated successfully!
          </Alert>
        )}

        {/* Personal Information */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
              <Person color="primary" />
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Personal Information
              </Typography>
            </Box>

            <Grid container spacing={3}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="First Name"
                  value={userProfile.firstName}
                  onChange={(e) => handleUserProfileChange('firstName', e.target.value)}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Last Name"
                  value={userProfile.lastName}
                  onChange={(e) => handleUserProfileChange('lastName', e.target.value)}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Phone Number"
                  value={userProfile.phone}
                  onChange={(e) => handleUserProfileChange('phone', e.target.value)}
                  InputProps={{
                    startAdornment: <Phone sx={{ mr: 1, color: 'text.secondary' }} />
                  }}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Bio (Optional)"
                  multiline
                  rows={3}
                  value={userProfile.bio}
                  onChange={(e) => handleUserProfileChange('bio', e.target.value)}
                  placeholder="Tell us a bit about yourself..."
                />
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Location Information */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
              Location
            </Typography>

            <Grid container spacing={3}>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="Country"
                  value={userProfile.location?.country || ''}
                  onChange={(e) => handleUserProfileChange('location.country', e.target.value)}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="State"
                  value={userProfile.location?.state || ''}
                  onChange={(e) => handleUserProfileChange('location.state', e.target.value)}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="City"
                  value={userProfile.location?.city || ''}
                  onChange={(e) => handleUserProfileChange('location.city', e.target.value)}
                />
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Donor Type & Professional Information */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
              <Work color="primary" />
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Donor Information
              </Typography>
            </Box>

            <Grid container spacing={3}>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth>
                  <InputLabel>Donor Type</InputLabel>
                  <Select
                    value={donorProfile.donorType || 'individual'}
                    onChange={(e) => handleDonorProfileChange('donorType', e.target.value)}
                    label="Donor Type"
                  >
                    <MenuItem value="individual">Individual</MenuItem>
                    <MenuItem value="corporate">Corporate</MenuItem>
                    <MenuItem value="foundation">Foundation</MenuItem>
                    <MenuItem value="trust">Trust</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              {donorProfile.donorType === 'individual' && (
                <>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Occupation"
                      value={donorProfile.occupation || ''}
                      onChange={(e) => handleDonorProfileChange('occupation', e.target.value)}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Employer"
                      value={donorProfile.employer || ''}
                      onChange={(e) => handleDonorProfileChange('employer', e.target.value)}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <FormControl fullWidth>
                      <InputLabel>Income Range (Optional)</InputLabel>
                      <Select
                        value={donorProfile.incomeRange || ''}
                        onChange={(e) => handleDonorProfileChange('incomeRange', e.target.value)}
                        label="Income Range (Optional)"
                      >
                        <MenuItem value="">Prefer not to say</MenuItem>
                        <MenuItem value="<25k">Less than ₹25,000</MenuItem>
                        <MenuItem value="25k-50k">₹25,000 - ₹50,000</MenuItem>
                        <MenuItem value="50k-100k">₹50,000 - ₹1,00,000</MenuItem>
                        <MenuItem value="100k-250k">₹1,00,000 - ₹2,50,000</MenuItem>
                        <MenuItem value="250k-500k">₹2,50,000 - ₹5,00,000</MenuItem>
                        <MenuItem value="500k+">₹5,00,000+</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                </>
              )}

              {(donorProfile.donorType === 'corporate' || donorProfile.donorType === 'foundation' || donorProfile.donorType === 'trust') && (
                <>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Organization Name"
                      value={donorProfile.organizationName || ''}
                      onChange={(e) => handleDonorProfileChange('organizationName', e.target.value)}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <FormControl fullWidth>
                      <InputLabel>Organization Size</InputLabel>
                      <Select
                        value={donorProfile.organizationSize || ''}
                        onChange={(e) => handleDonorProfileChange('organizationSize', e.target.value)}
                        label="Organization Size"
                      >
                        <MenuItem value="small">Small (1-50 employees)</MenuItem>
                        <MenuItem value="medium">Medium (51-200 employees)</MenuItem>
                        <MenuItem value="large">Large (201-1000 employees)</MenuItem>
                        <MenuItem value="enterprise">Enterprise (1000+ employees)</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Industry"
                      value={donorProfile.industry || ''}
                      onChange={(e) => handleDonorProfileChange('industry', e.target.value)}
                    />
                  </Grid>
                </>
              )}
            </Grid>
          </CardContent>
        </Card>

        {/* Communication Preferences */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
              Communication Preferences
            </Typography>

            <Grid container spacing={3}>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth>
                  <InputLabel>Communication Frequency</InputLabel>
                  <Select
                    value={donorProfile.preferences?.communicationFrequency || 'monthly'}
                    onChange={(e) => handleDonorProfileChange('preferences.communicationFrequency', e.target.value)}
                    label="Communication Frequency"
                  >
                    <MenuItem value="weekly">Weekly</MenuItem>
                    <MenuItem value="monthly">Monthly</MenuItem>
                    <MenuItem value="quarterly">Quarterly</MenuItem>
                    <MenuItem value="never">Never</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12}>
                <Typography variant="subtitle2" sx={{ mb: 2 }}>
                  Notification Preferences
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={donorProfile.preferences?.newsletter || false}
                        onChange={(e) => handleDonorProfileChange('preferences.newsletter', e.target.checked)}
                      />
                    }
                    label="Newsletter updates"
                  />
                  <FormControlLabel
                    control={
                      <Switch
                        checked={donorProfile.preferences?.updates || false}
                        onChange={(e) => handleDonorProfileChange('preferences.updates', e.target.checked)}
                      />
                    }
                    label="Donation impact updates"
                  />
                  <FormControlLabel
                    control={
                      <Switch
                        checked={donorProfile.preferences?.events || false}
                        onChange={(e) => handleDonorProfileChange('preferences.events', e.target.checked)}
                      />
                    }
                    label="Event invitations"
                  />
                </Box>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Save Button */}
        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, mt: 4 }}>
          <Button
            variant="contained"
            size="large"
            startIcon={saving ? <CircularProgress size={20} /> : <Save />}
            onClick={handleSave}
            disabled={saving}
            sx={{ minWidth: 200 }}
          >
            {saving ? 'Saving...' : 'Save Profile'}
          </Button>
          <Button
            variant="outlined"
            size="large"
            onClick={async () => {
              try {
                const response = await api.get('/donor/debug-profile');
                console.log('🔍 DEBUG PROFILE DATA:', response.data);
                alert('Check console for debug data');
              } catch (error) {
                console.error('Debug error:', error);
              }
            }}
            sx={{ minWidth: 150 }}
          >
            Debug Data
          </Button>
        </Box>
      </motion.div>
    </Container>
  );
};

export default DonorProfile;
