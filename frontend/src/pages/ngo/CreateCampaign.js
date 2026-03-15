import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  TextField,
  Button,
  Grid,
  MenuItem,
  Alert,
  CircularProgress,
  InputAdornment,
} from '@mui/material';
import { Campaign, ArrowBack } from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

const CreateCampaign = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    targetAmount: '',
    category: '',
    endDate: '',
  });

  const categories = [
    'General',
    'Education',
    'Healthcare',
    'Environment',
    'Poverty Alleviation',
    'Human Rights',
    'Animal Welfare',
    'Disaster Relief',
    'Arts & Culture',
    'Technology',
    'Sports',
    'Women Empowerment',
    'Child Welfare',
    'Elderly Care',
    'Mental Health',
    'Food Security',
    'Clean Water',
    'Renewable Energy',
    'Community Development',
  ];

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Frontend validation
    if (!formData.title.trim()) {
      setError('Please enter a campaign title');
      setLoading(false);
      return;
    }

    if (formData.description.trim().length < 10) {
      setError('Description must be at least 10 characters long');
      setLoading(false);
      return;
    }

    if (!formData.targetAmount || parseFloat(formData.targetAmount) <= 0) {
      setError('Please enter a valid target amount greater than 0');
      setLoading(false);
      return;
    }

    if (!formData.category) {
      setError('Please select a category');
      setLoading(false);
      return;
    }

    if (!formData.endDate) {
      setError('Please select an end date');
      setLoading(false);
      return;
    }

    try {
      console.log('📤 Submitting campaign:', formData);
      console.log('Form validation:');
      console.log('  - Title:', formData.title, '(length:', formData.title.length, ')');
      console.log('  - Description:', formData.description, '(length:', formData.description.length, ')');
      console.log('  - Target Amount:', formData.targetAmount, '(type:', typeof formData.targetAmount, ')');
      console.log('  - Category:', formData.category);
      console.log('  - End Date:', formData.endDate);

      const response = await api.post('/ngo/campaigns', formData);

      console.log('✅ Campaign created:', response.data);
      setSuccess(true);

      // Redirect to dashboard after 2 seconds
      setTimeout(() => {
        navigate('/ngo/dashboard');
      }, 2000);
    } catch (err) {
      console.error('❌ Campaign creation error:', err);
      console.error('Error response:', err.response?.data);
      console.error('Error status:', err.response?.status);
      
      // Show detailed validation errors if available
      if (err.response?.data?.errors) {
        const errorMessages = err.response.data.errors.map(e => e.msg).join(', ');
        setError(`Validation errors: ${errorMessages}`);
      } else {
        setError(err.response?.data?.message || 'Failed to create campaign');
      }
    } finally {
      setLoading(false);
    }
  };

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
            <Campaign sx={{ fontSize: 40, color: 'primary.main' }} />
            <Typography variant="h4" sx={{ fontWeight: 600 }}>
              Create Campaign
            </Typography>
          </Box>
          <Typography variant="body1" color="text.secondary">
            Launch a new fundraising campaign to support your organization's goals.
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success" sx={{ mb: 3 }}>
            Campaign created successfully! Redirecting to dashboard...
          </Alert>
        )}

        <Card>
          <CardContent sx={{ p: 4 }}>
            <form onSubmit={handleSubmit}>
              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    required
                    label="Campaign Title"
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    placeholder="e.g., Build a School in Rural Area"
                    disabled={loading || success}
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    required
                    multiline
                    rows={4}
                    label="Description"
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    placeholder="Describe your campaign goals and impact..."
                    disabled={loading || success}
                    helperText={`${formData.description.length}/10 characters (minimum 10 required)`}
                    error={formData.description.length > 0 && formData.description.length < 10}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    required
                    type="number"
                    label="Target Amount"
                    name="targetAmount"
                    value={formData.targetAmount}
                    onChange={handleChange}
                    InputProps={{
                      startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                    }}
                    disabled={loading || success}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    required
                    select
                    label="Category"
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    disabled={loading || success}
                  >
                    {categories.map((cat) => (
                      <MenuItem key={cat} value={cat}>
                        {cat}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    required
                    type="date"
                    label="End Date"
                    name="endDate"
                    value={formData.endDate}
                    onChange={handleChange}
                    InputLabelProps={{
                      shrink: true,
                    }}
                    inputProps={{
                      min: new Date().toISOString().split('T')[0],
                    }}
                    disabled={loading || success}
                  />
                </Grid>

                <Grid item xs={12}>
                  <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                    <Button
                      variant="outlined"
                      onClick={() => navigate('/ngo/dashboard')}
                      disabled={loading || success}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      variant="contained"
                      disabled={loading || success}
                      startIcon={loading ? <CircularProgress size={20} /> : <Campaign />}
                    >
                      {loading ? 'Creating...' : 'Create Campaign'}
                    </Button>
                  </Box>
                </Grid>
              </Grid>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </Container>
  );
};

export default CreateCampaign;
