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
  Radio,
  RadioGroup,
  FormControlLabel,
  FormControl,
  FormLabel,
  InputAdornment,
  Chip,
  LinearProgress,
  Avatar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  Favorite,
  ArrowBack,
  CheckCircle,
  Campaign as CampaignIcon,
  TrendingUp,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../../services/api';

const DonateToCampaign = () => {
  const { ngoId } = useParams();
  const [searchParams] = useSearchParams();
  const campaignId = searchParams.get('campaign');
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [ngoData, setNgoData] = useState(null);
  const [campaign, setCampaign] = useState(null);
  const [error, setError] = useState(null);
  const [successDialogOpen, setSuccessDialogOpen] = useState(false);
  const [successDonationAmount, setSuccessDonationAmount] = useState(0);

  // Donation form state
  const [amount, setAmount] = useState('');
  const [customAmount, setCustomAmount] = useState('');
  const [donationType, setDonationType] = useState('one-time');
  const [message, setMessage] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('credit_card');

  const predefinedAmounts = [500, 1000, 2500, 5000, 10000];

  useEffect(() => {
    fetchData();
  }, [ngoId, campaignId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/donor/ngos/${ngoId}`);
      setNgoData(response.data);

      if (campaignId) {
        const campaignData = response.data.campaigns.find(c => c._id === campaignId);
        if (campaignData) {
          setCampaign(campaignData);
        }
      }
    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Failed to load donation information');
    } finally {
      setLoading(false);
    }
  };

  const handleAmountSelect = (selectedAmount) => {
    setAmount(selectedAmount.toString());
    setCustomAmount('');
  };

  const handleCustomAmountChange = (e) => {
    const value = e.target.value;
    setCustomAmount(value);
    setAmount(value);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const donationAmount = parseFloat(amount || customAmount);
    
    if (!donationAmount || donationAmount < 1) {
      setError('Please enter a valid donation amount (minimum ₹1)');
      return;
    }

    if (!ngoId || ngoId.length !== 24) {
      setError('Invalid NGO ID. Please try again.');
      return;
    }

    try {
      setProcessing(true);
      setError(null);

      // Create donation
      const donationData = {
        ngo: ngoId,
        amount: donationAmount,
        currency: 'INR',
        type: donationType,
        message: message,
        anonymous: false, // Always show donor name to NGO
        paymentMethod: paymentMethod,
      };

      // Only add campaign if it exists
      if (campaignId) {
        donationData.campaign = campaignId;
      }

      console.log('NGO ID from params:', ngoId);
      console.log('Campaign ID from params:', campaignId);
      console.log('Creating donation:', donationData);
      const createResponse = await api.post('/donation/create', donationData);
      const donationId = createResponse.data._id;

      // Simulate payment processing
      const paymentData = {
        paymentMethod: paymentMethod,
        paymentToken: `token_${Date.now()}`, // In real app, this comes from Stripe/PayPal
      };

      console.log('Processing payment with data:', paymentData);
      const processResponse = await api.post(`/donation/${donationId}/process`, paymentData);
      console.log('Payment processed successfully:', processResponse.data);

      // Success!
      setSuccessDonationAmount(donationAmount);
      setSuccessDialogOpen(true);
      
      // Reset form
      setAmount('');
      setCustomAmount('');
      setMessage('');
      
    } catch (err) {
      console.error('Donation error:', err);
      console.error('Error response:', err.response?.data);
      console.error('Validation errors:', err.response?.data?.errors);
      
      // Extract detailed error message
      let errorMessage = 'Failed to process donation. Please try again.';
      if (err.response?.data?.message) {
        errorMessage = err.response.data.message;
      }
      if (err.response?.data?.errors && err.response.data.errors.length > 0) {
        errorMessage += ': ' + err.response.data.errors.map(e => e.msg).join(', ');
      }
      
      setError(errorMessage);
    } finally {
      setProcessing(false);
    }
  };

  const handleSuccessClose = () => {
    setSuccessDialogOpen(false);
    navigate('/donor/donations');
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error && !ngoData) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Alert severity="error">{error}</Alert>
        <Button startIcon={<ArrowBack />} onClick={() => navigate(-1)} sx={{ mt: 2 }}>
          Go Back
        </Button>
      </Container>
    );
  }

  const { ngo } = ngoData;

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Button
          startIcon={<ArrowBack />}
          onClick={() => navigate(-1)}
          sx={{ mb: 3 }}
        >
          Back
        </Button>

        {/* NGO Header */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
              <Avatar
                src={ngo.images?.logo?.url ? `http://localhost:5000${ngo.images.logo.url}` : undefined}
                sx={{ width: 60, height: 60, bgcolor: 'primary.main' }}
              >
                {!ngo.images?.logo?.url && ngo.organizationName?.charAt(0)}
              </Avatar>
              <Box>
                <Typography variant="h5" sx={{ fontWeight: 600 }}>
                  Donate to {ngo.organizationName}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {ngo.mission}
                </Typography>
              </Box>
            </Box>

            {campaign && (
              <>
                <Divider sx={{ my: 2 }} />
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                  <CampaignIcon color="primary" />
                  <Typography variant="h6">{campaign.title}</Typography>
                </Box>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  {campaign.description}
                </Typography>
                <Box sx={{ mb: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                    <Typography variant="body2">
                      ₹{campaign.raisedAmount?.toLocaleString() || 0} raised
                    </Typography>
                    <Typography variant="body2">
                      Goal: ₹{campaign.targetAmount?.toLocaleString()}
                    </Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={Math.min((campaign.raisedAmount / campaign.targetAmount) * 100, 100)}
                    sx={{ height: 8, borderRadius: 4 }}
                  />
                </Box>
              </>
            )}
          </CardContent>
        </Card>

        {/* Donation Form */}
        <Card>
          <CardContent>
            <form onSubmit={handleSubmit}>
              <Typography variant="h6" sx={{ mb: 3, fontWeight: 600 }}>
                💝 Make Your Donation
              </Typography>

              {error && (
                <Alert severity="error" sx={{ mb: 3 }}>
                  {error}
                </Alert>
              )}

              {/* Donation Amount */}
              <Box sx={{ mb: 3 }}>
                <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600 }}>
                  Choose Donation Amount
                </Typography>
                <Grid container spacing={2} sx={{ mb: 2 }}>
                  {predefinedAmounts.map((amt) => (
                    <Grid item xs={6} sm={4} key={amt}>
                      <Button
                        fullWidth
                        variant={amount === amt.toString() ? 'contained' : 'outlined'}
                        onClick={() => handleAmountSelect(amt)}
                        sx={{ py: 1.5 }}
                      >
                        ₹{amt.toLocaleString()}
                      </Button>
                    </Grid>
                  ))}
                </Grid>
                <TextField
                  fullWidth
                  label="Custom Amount"
                  type="number"
                  value={customAmount}
                  onChange={handleCustomAmountChange}
                  InputProps={{
                    startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                  }}
                  placeholder="Enter custom amount"
                />
              </Box>

              <Divider sx={{ my: 3 }} />

              {/* Donation Type */}
              <Box sx={{ mb: 3 }}>
                <FormControl component="fieldset">
                  <FormLabel component="legend">Donation Type</FormLabel>
                  <RadioGroup
                    value={donationType}
                    onChange={(e) => setDonationType(e.target.value)}
                  >
                    <FormControlLabel value="one-time" control={<Radio />} label="One-time Donation" />
                    <FormControlLabel 
                      value="recurring" 
                      control={<Radio />} 
                      label="Monthly Recurring" 
                      disabled
                    />
                  </RadioGroup>
                </FormControl>
              </Box>

              {/* Payment Method */}
              <Box sx={{ mb: 3 }}>
                <FormControl component="fieldset">
                  <FormLabel component="legend">Payment Method</FormLabel>
                  <RadioGroup
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  >
                    <FormControlLabel value="credit_card" control={<Radio />} label="Credit/Debit Card" />
                    <FormControlLabel value="bank_transfer" control={<Radio />} label="UPI/Net Banking" />
                    <FormControlLabel value="paypal" control={<Radio />} label="PayPal" />
                  </RadioGroup>
                </FormControl>
              </Box>

              {/* Message */}
              <TextField
                fullWidth
                multiline
                rows={3}
                label="Message to NGO (Optional)"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Leave a message of support..."
                sx={{ mb: 3 }}
              />


              {/* Summary */}
              {(amount || customAmount) && (
                <Card variant="outlined" sx={{ mb: 3, bgcolor: 'primary.50' }}>
                  <CardContent>
                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                      Donation Summary
                    </Typography>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography variant="body1">Amount:</Typography>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        ₹{parseFloat(amount || customAmount || 0).toLocaleString()}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">Type:</Typography>
                      <Typography variant="body2">{donationType === 'one-time' ? 'One-time' : 'Monthly'}</Typography>
                    </Box>
                  </CardContent>
                </Card>
              )}

              {/* Submit Button */}
              <Button
                type="submit"
                variant="contained"
                fullWidth
                size="large"
                disabled={processing || !amount && !customAmount}
                startIcon={processing ? <CircularProgress size={20} /> : <Favorite />}
                sx={{ py: 1.5 }}
              >
                {processing ? 'Processing...' : `Donate ₹${parseFloat(amount || customAmount || 0).toLocaleString()}`}
              </Button>

              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2, textAlign: 'center' }}>
                Your donation is secure and will go directly to {ngo.organizationName}
              </Typography>
            </form>
          </CardContent>
        </Card>
      </motion.div>

      {/* Success Dialog */}
      <Dialog open={successDialogOpen} onClose={handleSuccessClose} maxWidth="sm" fullWidth>
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <CheckCircle color="success" sx={{ fontSize: 40 }} />
            <Typography variant="h5">Donation Successful!</Typography>
          </Box>
        </DialogTitle>
        <DialogContent>
          <Typography variant="body1" gutterBottom>
            Thank you for your generous donation of <strong>₹{successDonationAmount.toLocaleString()}</strong> to {ngo.organizationName}!
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            You will receive a confirmation email shortly with your donation receipt.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => {
            setSuccessDialogOpen(false);
            navigate(`/donor/ngos/${ngoId}`);
          }}>
            View NGO Profile
          </Button>
          <Button variant="contained" onClick={handleSuccessClose}>
            View My Donations
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default DonateToCampaign;
