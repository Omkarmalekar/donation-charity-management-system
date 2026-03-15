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
  InputAdornment,
  IconButton,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  OutlinedInput,
} from '@mui/material';
import { AccountCircle, ArrowBack, TrendingUp, Assessment, PhotoCamera, CloudUpload, Image as ImageIcon } from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

const UpdateProfile = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const [profileData, setProfileData] = useState({
    organizationName: '',
    description: '',
    mission: '',
    vision: '',
    website: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    country: '',
    categories: [],
  });

  const [images, setImages] = useState({
    logo: null,
    coverImage: null,
    galleryImages: [],
  });

  const [imagePreviews, setImagePreviews] = useState({
    logo: '',
    coverImage: '',
    galleryImages: [],
  });

  const [impactMetrics, setImpactMetrics] = useState({
    beneficiariesReached: 0,
    projectsCompleted: 0,
    communitiesServed: 0,
    volunteersEngaged: 0,
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      console.log('📄 Fetching NGO profile...');
      
      const response = await api.get('/ngo/profile');
      console.log('✅ Profile data:', response.data);
      
      const profile = response.data.profile;
      setProfileData({
        organizationName: profile.organizationName || '',
        description: profile.description || '',
        mission: profile.mission || '',
        vision: profile.vision || '',
        website: profile.contact?.website || '',
        phone: profile.contact?.phone || '',
        address: profile.location?.address || '',
        city: profile.location?.city || '',
        state: profile.location?.state || '',
        country: profile.location?.country || '',
        categories: profile.categories || [],
      });

      // Set existing image previews
      setImagePreviews({
        logo: profile.images?.logo?.url || '',
        coverImage: profile.images?.coverImage?.url || '',
        galleryImages: profile.images?.gallery?.map(img => img.url) || [],
      });

      setImpactMetrics({
        beneficiariesReached: profile.analytics?.impactMetrics?.beneficiariesReached || 0,
        projectsCompleted: profile.analytics?.impactMetrics?.projectsCompleted || 0,
        communitiesServed: profile.analytics?.impactMetrics?.communitiesServed || 0,
        volunteersEngaged: profile.analytics?.impactMetrics?.volunteersEngaged || 0,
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

  const handleCategoriesChange = (event) => {
    const { value } = event.target;
    setProfileData({
      ...profileData,
      categories: typeof value === 'string' ? value.split(',') : value,
    });
  };

  const availableCategories = [
    'Education', 'Healthcare', 'Environment', 'Poverty Alleviation',
    'Human Rights', 'Animal Welfare', 'Disaster Relief', 'Arts & Culture',
    'Technology', 'Sports', 'Women Empowerment', 'Child Welfare',
    'Elderly Care', 'Mental Health', 'Food Security', 'Clean Water',
    'Renewable Energy', 'Community Development'
  ];

  const handleImageChange = (e, imageType) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setError('Image size should not exceed 5MB');
        return;
      }

      // Validate file type
      if (!file.type.startsWith('image/')) {
        setError('Please upload a valid image file');
        return;
      }

      setImages({
        ...images,
        [imageType]: file,
      });

      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreviews({
          ...imagePreviews,
          [imageType]: reader.result,
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGalleryImagesChange = (e) => {
    const files = Array.from(e.target.files);
    const validFiles = files.filter(file => {
      if (file.size > 5 * 1024 * 1024) {
        setError('Each image should not exceed 5MB');
        return false;
      }
      if (!file.type.startsWith('image/')) {
        setError('Please upload valid image files');
        return false;
      }
      return true;
    });

    if (validFiles.length > 0) {
      setImages({
        ...images,
        galleryImages: [...images.galleryImages, ...validFiles],
      });

      // Create previews
      const newPreviews = [];
      validFiles.forEach(file => {
        const reader = new FileReader();
        reader.onloadend = () => {
          newPreviews.push(reader.result);
          if (newPreviews.length === validFiles.length) {
            setImagePreviews({
              ...imagePreviews,
              galleryImages: [...imagePreviews.galleryImages, ...newPreviews],
            });
          }
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const removeGalleryImage = (index) => {
    setImages({
      ...images,
      galleryImages: images.galleryImages.filter((_, i) => i !== index),
    });
    setImagePreviews({
      ...imagePreviews,
      galleryImages: imagePreviews.galleryImages.filter((_, i) => i !== index),
    });
  };

  const handleMetricsChange = (e) => {
    setImpactMetrics({
      ...impactMetrics,
      [e.target.name]: parseInt(e.target.value) || 0,
    });
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(false);

    try {
      console.log('📤 Updating profile...', profileData);
      
      // Create FormData for file upload
      const formData = new FormData();
      
      // Append profile data
      Object.keys(profileData).forEach(key => {
        if (profileData[key]) {
          // Handle arrays (like categories) specially
          if (Array.isArray(profileData[key])) {
            formData.append(key, JSON.stringify(profileData[key]));
          } else {
            formData.append(key, profileData[key]);
          }
        }
      });
      
      // Append images
      if (images.logo) {
        formData.append('logo', images.logo);
      }
      if (images.coverImage) {
        formData.append('coverImage', images.coverImage);
      }
      if (images.galleryImages.length > 0) {
        images.galleryImages.forEach((image, index) => {
          formData.append('galleryImages', image);
        });
      }
      
      await api.put('/ngo/profile', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      console.log('✅ Profile updated');
      
      setSuccess(true);
      // Refresh profile data
      await fetchProfile();
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error('❌ Profile update error:', err);
      setError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateMetrics = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(false);

    try {
      console.log('📤 Updating impact metrics...', impactMetrics);
      await api.put('/ngo/impact', impactMetrics);
      console.log('✅ Impact metrics updated');
      
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error('❌ Metrics update error:', err);
      setError(err.response?.data?.message || 'Failed to update metrics');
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
          onClick={() => navigate('/ngo/dashboard')}
          sx={{ mb: 3 }}
        >
          Back to Dashboard
        </Button>

        <Box sx={{ mb: 4 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <AccountCircle sx={{ fontSize: 40, color: 'primary.main' }} />
            <Typography variant="h4" sx={{ fontWeight: 600 }}>
              Update Profile
            </Typography>
          </Box>
          <Typography variant="body1" color="text.secondary">
            Update your organization's information and impact metrics.
          </Typography>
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

        {/* Organization Profile */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
              Organization Information
            </Typography>

            <form onSubmit={handleUpdateProfile}>
              <Grid container spacing={3}>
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

                <Grid item xs={12}>
                  <FormControl fullWidth disabled={saving}>
                    <InputLabel id="categories-label">Categories *</InputLabel>
                    <Select
                      labelId="categories-label"
                      multiple
                      value={profileData.categories}
                      onChange={handleCategoriesChange}
                      input={<OutlinedInput label="Categories *" />}
                      renderValue={(selected) => (
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                          {selected.map((value) => (
                            <Chip key={value} label={value} size="small" />
                          ))}
                        </Box>
                      )}
                    >
                      {availableCategories.map((category) => (
                        <MenuItem key={category} value={category}>
                          {category}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                    Select one or more categories that best describe your organization's focus areas
                  </Typography>
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    multiline
                    rows={3}
                    label="Description"
                    name="description"
                    value={profileData.description}
                    onChange={handleProfileChange}
                    disabled={saving}
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    multiline
                    rows={2}
                    label="Mission Statement"
                    name="mission"
                    value={profileData.mission}
                    onChange={handleProfileChange}
                    disabled={saving}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Website"
                    name="website"
                    value={profileData.website}
                    onChange={handleProfileChange}
                    disabled={saving}
                    placeholder="https://..."
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Phone"
                    name="phone"
                    value={profileData.phone}
                    onChange={handleProfileChange}
                    disabled={saving}
                    placeholder="+1 (555) 123-4567"
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    multiline
                    rows={2}
                    label="Vision Statement"
                    name="vision"
                    value={profileData.vision}
                    onChange={handleProfileChange}
                    disabled={saving}
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Address"
                    name="address"
                    value={profileData.address}
                    onChange={handleProfileChange}
                    disabled={saving}
                  />
                </Grid>

                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    label="City"
                    name="city"
                    value={profileData.city}
                    onChange={handleProfileChange}
                    disabled={saving}
                  />
                </Grid>

                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    label="State/Province"
                    name="state"
                    value={profileData.state}
                    onChange={handleProfileChange}
                    disabled={saving}
                  />
                </Grid>

                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    label="Country"
                    name="country"
                    value={profileData.country}
                    onChange={handleProfileChange}
                    disabled={saving}
                  />
                </Grid>

                <Grid item xs={12}>
                  <Divider sx={{ my: 2 }} />
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                    <PhotoCamera sx={{ color: 'primary.main' }} />
                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                      Organization Images
                    </Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                    Upload images to showcase your organization. Maximum file size: 5MB per image.
                  </Typography>
                </Grid>

                {/* Logo Upload */}
                <Grid item xs={12} md={6}>
                  <Box>
                    <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
                      Organization Logo
                    </Typography>
                    <Button
                      component="label"
                      variant="outlined"
                      startIcon={<CloudUpload />}
                      fullWidth
                      sx={{ mb: 2 }}
                      disabled={saving}
                    >
                      Upload Logo
                      <input
                        type="file"
                        hidden
                        accept="image/*"
                        onChange={(e) => handleImageChange(e, 'logo')}
                      />
                    </Button>
                    {imagePreviews.logo && (
                      <Box
                        component="img"
                        src={imagePreviews.logo}
                        alt="Logo Preview"
                        sx={{
                          width: '100%',
                          maxHeight: 200,
                          objectFit: 'contain',
                          border: '1px solid #ddd',
                          borderRadius: 1,
                          p: 1,
                        }}
                      />
                    )}
                  </Box>
                </Grid>

                {/* Cover Image Upload */}
                <Grid item xs={12} md={6}>
                  <Box>
                    <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
                      Cover Image
                    </Typography>
                    <Button
                      component="label"
                      variant="outlined"
                      startIcon={<ImageIcon />}
                      fullWidth
                      sx={{ mb: 2 }}
                      disabled={saving}
                    >
                      Upload Cover Image
                      <input
                        type="file"
                        hidden
                        accept="image/*"
                        onChange={(e) => handleImageChange(e, 'coverImage')}
                      />
                    </Button>
                    {imagePreviews.coverImage && (
                      <Box
                        component="img"
                        src={imagePreviews.coverImage}
                        alt="Cover Preview"
                        sx={{
                          width: '100%',
                          maxHeight: 200,
                          objectFit: 'cover',
                          border: '1px solid #ddd',
                          borderRadius: 1,
                        }}
                      />
                    )}
                  </Box>
                </Grid>

                {/* Gallery Images Upload */}
                <Grid item xs={12}>
                  <Box>
                    <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
                      Gallery Images (Multiple)
                    </Typography>
                    <Button
                      component="label"
                      variant="outlined"
                      startIcon={<PhotoCamera />}
                      fullWidth
                      sx={{ mb: 2 }}
                      disabled={saving}
                    >
                      Add Gallery Images
                      <input
                        type="file"
                        hidden
                        multiple
                        accept="image/*"
                        onChange={handleGalleryImagesChange}
                      />
                    </Button>
                    {imagePreviews.galleryImages.length > 0 && (
                      <Grid container spacing={2}>
                        {imagePreviews.galleryImages.map((preview, index) => (
                          <Grid item xs={6} sm={4} md={3} key={index}>
                            <Box sx={{ position: 'relative' }}>
                              <Box
                                component="img"
                                src={preview}
                                alt={`Gallery ${index + 1}`}
                                sx={{
                                  width: '100%',
                                  height: 150,
                                  objectFit: 'cover',
                                  border: '1px solid #ddd',
                                  borderRadius: 1,
                                }}
                              />
                              <IconButton
                                size="small"
                                onClick={() => removeGalleryImage(index)}
                                sx={{
                                  position: 'absolute',
                                  top: 5,
                                  right: 5,
                                  bgcolor: 'rgba(255, 255, 255, 0.9)',
                                  '&:hover': { bgcolor: 'white' },
                                }}
                              >
                                ×
                              </IconButton>
                            </Box>
                          </Grid>
                        ))}
                      </Grid>
                    )}
                  </Box>
                </Grid>

                <Grid item xs={12}>
                  <Divider sx={{ my: 2 }} />
                  <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    disabled={saving}
                    startIcon={saving ? <CircularProgress size={20} /> : <AccountCircle />}
                  >
                    {saving ? 'Saving...' : 'Update Profile'}
                  </Button>
                </Grid>
              </Grid>
            </form>
          </CardContent>
        </Card>

        {/* Impact Metrics */}
        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
              <TrendingUp sx={{ color: 'success.main' }} />
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Impact Metrics
              </Typography>
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Update your organization's impact statistics. These metrics will be displayed on your dashboard and to donors.
            </Typography>

            <form onSubmit={handleUpdateMetrics}>
              <Grid container spacing={3}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    type="number"
                    label="Lives Impacted"
                    name="beneficiariesReached"
                    value={impactMetrics.beneficiariesReached}
                    onChange={handleMetricsChange}
                    disabled={saving}
                    InputProps={{
                      startAdornment: <InputAdornment position="start">👥</InputAdornment>,
                    }}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    type="number"
                    label="Projects Completed"
                    name="projectsCompleted"
                    value={impactMetrics.projectsCompleted}
                    onChange={handleMetricsChange}
                    disabled={saving}
                    InputProps={{
                      startAdornment: <InputAdornment position="start">✅</InputAdornment>,
                    }}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    type="number"
                    label="Communities Served"
                    name="communitiesServed"
                    value={impactMetrics.communitiesServed}
                    onChange={handleMetricsChange}
                    disabled={saving}
                    InputProps={{
                      startAdornment: <InputAdornment position="start">🏘️</InputAdornment>,
                    }}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    type="number"
                    label="Volunteers Engaged"
                    name="volunteersEngaged"
                    value={impactMetrics.volunteersEngaged}
                    onChange={handleMetricsChange}
                    disabled={saving}
                    InputProps={{
                      startAdornment: <InputAdornment position="start">🙋</InputAdornment>,
                    }}
                  />
                </Grid>

                <Grid item xs={12}>
                  <Alert severity="info" sx={{ mb: 2 }}>
                    <strong>Note:</strong> These metrics are manually updated and represent your organization's real-world impact. Financial metrics (donations, donors) are automatically calculated.
                  </Alert>
                </Grid>

                <Grid item xs={12}>
                  <Button
                    type="submit"
                    variant="contained"
                    color="success"
                    disabled={saving}
                    startIcon={saving ? <CircularProgress size={20} /> : <Assessment />}
                  >
                    {saving ? 'Saving...' : 'Update Impact Metrics'}
                  </Button>
                </Grid>
              </Grid>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </Container>
  );
};

export default UpdateProfile;
