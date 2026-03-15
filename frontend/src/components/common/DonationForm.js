import React, { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormControlLabel,
  Radio,
  Chip,
  Alert,
  CircularProgress,
  Card,
  CardContent,
  IconButton,
  Stepper,
  Step,
  StepLabel
} from '@mui/material';
import {
  AttachMoney,
  Favorite,
  Add,
  Delete,
  QrCode,
  Close
} from '@mui/icons-material';
import api from '../../services/api';

const DonationForm = ({ ngo, onSuccess }) => {
  const [activeStep, setActiveStep] = useState(0);
  const [donationCategory, setDonationCategory] = useState('money'); // money, material
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Debug log to check NGO data
  React.useEffect(() => {
    console.log('🏢 DonationForm received NGO data:', ngo);
    console.log('🆔 NGO _id:', ngo?._id);
    console.log('🆔 NGO id:', ngo?.id);
    console.log('🔍 NGO keys:', ngo ? Object.keys(ngo) : 'NGO is null/undefined');
    const ngoId = ngo?._id || ngo?.id;
    console.log('🎯 Final NGO ID to use:', ngoId);
    if (ngo && !ngoId) {
      console.warn('⚠️ NGO object exists but missing both _id and id fields!');
    }
  }, [ngo]);
  
  // QR Code states
  const [showQRCode, setShowQRCode] = useState(false);
  const [qrCodeData, setQrCodeData] = useState(null);
  const [loadingQR, setLoadingQR] = useState(false);

  // Money donation state
  const [moneyForm, setMoneyForm] = useState({
    amount: '',
    donationType: 'one-time',
    paymentMethod: 'credit_card',
    cardNumber: '',
    cardHolder: '',
    expiryMonth: '',
    expiryYear: '',
    cvv: '',
    message: '',
    // Recurring fields
    frequency: 'monthly',
    endDate: '',
    scheduledTime: '',
    totalInstallments: ''
  });

  // Material donation state
  const [materialForm, setMaterialForm] = useState({
    donationType: 'clothes',
    items: [{ name: '', quantity: 1, unit: 'pieces', condition: 'good', estimatedValue: '' }],
    logisticsMethod: 'pickup',
    pickupAddress: {
      street: '',
      city: '',
      state: '',
      zipCode: '',
      country: 'USA'
    },
    preferredDate: '',
    preferredTimeSlot: 'flexible',
    specialInstructions: '',
    message: '',
    urgent: false
  });

  const steps = ['Choose Type', 'Details', 'Payment/Logistics', 'Confirm'];

  const handleMoneyChange = (field, value) => {
    setMoneyForm(prev => ({ ...prev, [field]: value }));
  };

  const handleMaterialChange = (field, value) => {
    setMaterialForm(prev => ({ ...prev, [field]: value }));
  };

  const handleAddressChange = (field, value) => {
    setMaterialForm(prev => ({
      ...prev,
      pickupAddress: { ...prev.pickupAddress, [field]: value }
    }));
  };

  const addItem = () => {
    setMaterialForm(prev => ({
      ...prev,
      items: [...prev.items, { name: '', quantity: 1, unit: 'pieces', condition: 'good', estimatedValue: '' }]
    }));
  };

  const removeItem = (index) => {
    setMaterialForm(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }));
  };

  const updateItem = (index, field, value) => {
    setMaterialForm(prev => ({
      ...prev,
      items: prev.items.map((item, i) => 
        i === index ? { ...item, [field]: value } : item
      )
    }));
  };

  // Fetch QR Code data
  const fetchQRCode = async () => {
    try {
      setLoadingQR(true);
      setError('');
      
      // Handle both _id and id fields (MongoDB sometimes returns id instead of _id)
      const ngoId = ngo._id || ngo.id;
      
      if (!ngo || !ngoId) {
        setError('NGO information not available');
        console.error('❌ NGO data missing or invalid:', { ngo, ngoId });
        return;
      }
      
      console.log('🔍 Fetching QR code for NGO:', ngoId);
      const response = await api.get(`/ngo/${ngoId}/qr-code`);
      setQrCodeData(response.data);
      setShowQRCode(true);
    } catch (err) {
      console.error('Error fetching QR code:', err);
      if (err.response?.status === 404) {
        setError('QR code payment is not available for this NGO');
      } else {
        setError('Failed to load QR code');
      }
    } finally {
      setLoadingQR(false);
    }
  };

  const handleNext = () => {
    setActiveStep(prev => prev + 1);
  };

  const handleBack = () => {
    setActiveStep(prev => prev - 1);
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      // Validate we have NGO info
      if (!ngo || (!ngo._id && !ngo.id)) {
        setError('NGO information is missing. Please try again.');
        setLoading(false);
        return;
      }

      // Validate money donation fields
      if (donationCategory === 'money') {
        if (!moneyForm.amount || parseFloat(moneyForm.amount) < 1) {
          setError('Please enter an amount of at least ₹1');
          setLoading(false);
          return;
        }
        if ((moneyForm.paymentMethod === 'credit_card' || moneyForm.paymentMethod === 'debit_card')) {
          if (!moneyForm.cardNumber || moneyForm.cardNumber.length < 13) {
            setError('Please enter a valid card number');
            setLoading(false);
            return;
          }
          if (!moneyForm.cardHolder) {
            setError('Please enter cardholder name');
            setLoading(false);
            return;
          }
          if (!moneyForm.expiryMonth || !moneyForm.expiryYear) {
            setError('Please enter card expiry date');
            setLoading(false);
            return;
          }
          if (!moneyForm.cvv || moneyForm.cvv.length < 3) {
            setError('Please enter a valid CVV');
            setLoading(false);
            return;
          }
        }
      }

      // Validate material donation fields
      if (donationCategory === 'material') {
        if (!materialForm.items || materialForm.items.length === 0) {
          setError('Please add at least one item');
          setLoading(false);
          return;
        }
        const hasEmptyItem = materialForm.items.some(item => !item.name || !item.quantity);
        if (hasEmptyItem) {
          setError('Please fill in all item details');
          setLoading(false);
          return;
        }
      }

      const ngoId = ngo._id || ngo.id;
      const endpoint = donationCategory === 'money' ? '/donations/money' : '/donations/material';
      
      const payload = donationCategory === 'money' 
        ? {
            ngoId: ngoId,
            amount: parseFloat(moneyForm.amount),
            donationType: moneyForm.donationType,
            paymentMethod: moneyForm.paymentMethod,
            cardNumber: moneyForm.cardNumber,
            cardHolder: moneyForm.cardHolder,
            expiryMonth: moneyForm.expiryMonth,
            expiryYear: moneyForm.expiryYear,
            cvv: moneyForm.cvv,
            message: moneyForm.message,
            anonymous: false, // Always show donor name to NGO
            currency: 'INR',
            ...(moneyForm.donationType === 'recurring' && {
              frequency: moneyForm.frequency,
              endDate: moneyForm.endDate || undefined,
              scheduledTime: moneyForm.scheduledTime || undefined,
              totalInstallments: moneyForm.totalInstallments ? parseInt(moneyForm.totalInstallments) : undefined
            })
          }
        : {
            ngoId: ngoId,
            donationType: materialForm.donationType,
            items: materialForm.items,
            logisticsMethod: materialForm.logisticsMethod,
            pickupAddress: materialForm.pickupAddress,
            preferredDate: materialForm.preferredDate,
            preferredTimeSlot: materialForm.preferredTimeSlot,
            specialInstructions: materialForm.specialInstructions,
            message: materialForm.message,
            anonymous: false, // Always show donor name to NGO
            urgent: materialForm.urgent
          };

      console.log('Submitting donation:', payload); // Debug log

      const response = await api.post(endpoint, payload);

      setSuccess(
        donationCategory === 'money'
          ? `Donation of ₹${moneyForm.amount} processed successfully!${
              moneyForm.donationType === 'recurring' 
                ? ` Next donation scheduled for ${new Date(response.data.recurringDetails?.nextDonation).toLocaleDateString()}`
                : ''
            }`
          : 'Material donation submitted successfully! The NGO will contact you soon.'
      );

      if (onSuccess) onSuccess(response.data);

      // Reset form
      setTimeout(() => {
        setActiveStep(0);
        setDonationCategory('money');
        setMoneyForm({
          amount: '',
          donationType: 'one-time',
          paymentMethod: 'credit_card',
          cardNumber: '',
          cardHolder: '',
          expiryMonth: '',
          expiryYear: '',
          cvv: '',
          message: '',
          frequency: 'monthly',
          endDate: '',
          scheduledTime: '',
          totalInstallments: ''
        });
      }, 3000);

    } catch (err) {
      console.error('Full error object:', err); // Debug log
      console.error('Response data:', JSON.stringify(err.response?.data, null, 2)); // Debug log
      console.error('Status:', err.response?.status); // Debug log
      console.error('Status text:', err.response?.statusText); // Debug log
      console.error('Request URL:', err.config?.url); // Debug log
      console.error('Request data:', JSON.stringify(err.config?.data, null, 2)); // Debug log
      
      // Handle validation errors
      if (err.response?.data?.errors) {
        const errorMessages = err.response.data.errors.map(e => e.msg).join(', ');
        setError(errorMessages);
      } else {
        const errorMessage = err.response?.data?.message || err.response?.data?.error || err.message || 'Failed to process donation';
        setError(`Server error: ${errorMessage}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const renderStepContent = (step) => {
    switch (step) {
      case 0:
        return (
          <Box>
            <Typography variant="h6" gutterBottom>
              What would you like to donate?
            </Typography>
            <Grid container spacing={2} sx={{ mt: 2 }}>
              <Grid item xs={12} md={6}>
                <Card 
                  sx={{ 
                    cursor: 'pointer',
                    border: donationCategory === 'money' ? '2px solid #1976d2' : '1px solid #ddd',
                    '&:hover': { boxShadow: 3 }
                  }}
                  onClick={() => setDonationCategory('money')}
                >
                  <CardContent sx={{ textAlign: 'center', py: 4 }}>
                    <AttachMoney sx={{ fontSize: 60, color: '#1976d2' }} />
                    <Typography variant="h5" sx={{ mt: 2 }}>Money</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                      One-time or recurring donations
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} md={6}>
                <Card 
                  sx={{ 
                    cursor: 'pointer',
                    border: donationCategory === 'material' ? '2px solid #1976d2' : '1px solid #ddd',
                    '&:hover': { boxShadow: 3 }
                  }}
                  onClick={() => setDonationCategory('material')}
                >
                  <CardContent sx={{ textAlign: 'center', py: 4 }}>
                    <Favorite sx={{ fontSize: 60, color: '#e91e63' }} />
                    <Typography variant="h5" sx={{ mt: 2 }}>Materials</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                      Food, clothes, books, and more
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </Box>
        );

      case 1:
        return donationCategory === 'money' ? (
          <Box>
            <Typography variant="h6" gutterBottom>
              Donation Details
            </Typography>
            <Grid container spacing={3} sx={{ mt: 1 }}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Amount"
                  type="number"
                  value={moneyForm.amount}
                  onChange={(e) => handleMoneyChange('amount', e.target.value)}
                  InputProps={{ startAdornment: '₹' }}
                  required
                />
              </Grid>
              <Grid item xs={12}>
                <FormControl fullWidth>
                  <InputLabel>Donation Type</InputLabel>
                  <Select
                    value={moneyForm.donationType}
                    onChange={(e) => handleMoneyChange('donationType', e.target.value)}
                    label="Donation Type"
                  >
                    <MenuItem value="one-time">One-Time</MenuItem>
                    <MenuItem value="recurring">Recurring (AutoPay)</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              
              {moneyForm.donationType === 'recurring' && (
                <>
                  <Grid item xs={12}>
                    <Alert severity="info">
                      <strong>AutoPay Enabled:</strong> Your card will be charged automatically based on your schedule
                    </Alert>
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <FormControl fullWidth>
                      <InputLabel>Frequency</InputLabel>
                      <Select
                        value={moneyForm.frequency}
                        onChange={(e) => handleMoneyChange('frequency', e.target.value)}
                        label="Frequency"
                      >
                        <MenuItem value="weekly">Weekly</MenuItem>
                        <MenuItem value="monthly">Monthly</MenuItem>
                        <MenuItem value="quarterly">Quarterly</MenuItem>
                        <MenuItem value="annually">Annually</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <TextField
                      fullWidth
                      label="End Date (Optional)"
                      type="date"
                      value={moneyForm.endDate}
                      onChange={(e) => handleMoneyChange('endDate', e.target.value)}
                      InputLabelProps={{ shrink: true }}
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <TextField
                      fullWidth
                      label="Scheduled Time (Optional)"
                      type="time"
                      value={moneyForm.scheduledTime}
                      onChange={(e) => handleMoneyChange('scheduledTime', e.target.value)}
                      InputLabelProps={{ shrink: true }}
                      helperText="Time when AutoPay will process"
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Total Installments (Optional)"
                      type="number"
                      value={moneyForm.totalInstallments}
                      onChange={(e) => handleMoneyChange('totalInstallments', e.target.value)}
                      helperText="Leave empty for unlimited recurring donations"
                    />
                  </Grid>
                </>
              )}

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Message (Optional)"
                  multiline
                  rows={3}
                  value={moneyForm.message}
                  onChange={(e) => handleMoneyChange('message', e.target.value)}
                />
              </Grid>
            </Grid>
          </Box>
        ) : (
          <Box>
            <Typography variant="h6" gutterBottom>
              Material Donation Details
            </Typography>
            <Grid container spacing={3} sx={{ mt: 1 }}>
              <Grid item xs={12}>
                <FormControl fullWidth>
                  <InputLabel>Donation Type</InputLabel>
                  <Select
                    value={materialForm.donationType}
                    onChange={(e) => handleMaterialChange('donationType', e.target.value)}
                    label="Donation Type"
                  >
                    <MenuItem value="food">Food</MenuItem>
                    <MenuItem value="clothes">Clothes</MenuItem>
                    <MenuItem value="books">Books</MenuItem>
                    <MenuItem value="medicine">Medicine</MenuItem>
                    <MenuItem value="furniture">Furniture</MenuItem>
                    <MenuItem value="electronics">Electronics</MenuItem>
                    <MenuItem value="toys">Toys</MenuItem>
                    <MenuItem value="other">Other</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12}>
                <Typography variant="subtitle1" gutterBottom>
                  Items
                </Typography>
                {materialForm.items.map((item, index) => (
                  <Paper key={index} sx={{ p: 2, mb: 2 }}>
                    <Grid container spacing={2}>
                      <Grid item xs={12} md={4}>
                        <TextField
                          fullWidth
                          label="Item Name"
                          value={item.name}
                          onChange={(e) => updateItem(index, 'name', e.target.value)}
                          required
                        />
                      </Grid>
                      <Grid item xs={6} md={2}>
                        <TextField
                          fullWidth
                          label="Quantity"
                          type="number"
                          value={item.quantity}
                          onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                        />
                      </Grid>
                      <Grid item xs={6} md={2}>
                        <FormControl fullWidth>
                          <InputLabel>Unit</InputLabel>
                          <Select
                            value={item.unit}
                            onChange={(e) => updateItem(index, 'unit', e.target.value)}
                            label="Unit"
                          >
                            <MenuItem value="pieces">Pieces</MenuItem>
                            <MenuItem value="kg">KG</MenuItem>
                            <MenuItem value="lbs">LBS</MenuItem>
                            <MenuItem value="boxes">Boxes</MenuItem>
                            <MenuItem value="bags">Bags</MenuItem>
                          </Select>
                        </FormControl>
                      </Grid>
                      <Grid item xs={10} md={3}>
                        <FormControl fullWidth>
                          <InputLabel>Condition</InputLabel>
                          <Select
                            value={item.condition}
                            onChange={(e) => updateItem(index, 'condition', e.target.value)}
                            label="Condition"
                          >
                            <MenuItem value="new">New</MenuItem>
                            <MenuItem value="like-new">Like New</MenuItem>
                            <MenuItem value="good">Good</MenuItem>
                            <MenuItem value="fair">Fair</MenuItem>
                            <MenuItem value="acceptable">Acceptable</MenuItem>
                          </Select>
                        </FormControl>
                      </Grid>
                      <Grid item xs={2} md={1}>
                        {materialForm.items.length > 1 && (
                          <IconButton onClick={() => removeItem(index)} color="error">
                            <Delete />
                          </IconButton>
                        )}
                      </Grid>
                    </Grid>
                  </Paper>
                ))}
                <Button startIcon={<Add />} onClick={addItem}>
                  Add Another Item
                </Button>
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Message (Optional)"
                  multiline
                  rows={2}
                  value={materialForm.message}
                  onChange={(e) => handleMaterialChange('message', e.target.value)}
                />
              </Grid>
            </Grid>
          </Box>
        );

      case 2:
        return donationCategory === 'money' ? (
          <Box>
            <Typography variant="h6" gutterBottom>
              Payment Information
            </Typography>
            <Grid container spacing={3} sx={{ mt: 1 }}>
              <Grid item xs={12}>
                <FormControl fullWidth>
                  <InputLabel>Payment Method</InputLabel>
                  <Select
                    value={moneyForm.paymentMethod}
                    onChange={(e) => handleMoneyChange('paymentMethod', e.target.value)}
                    label="Payment Method"
                  >
                    <MenuItem value="credit_card">Credit Card</MenuItem>
                    <MenuItem value="debit_card">Debit Card</MenuItem>
                    <MenuItem value="upi">UPI</MenuItem>
                    <MenuItem value="net_banking">Net Banking</MenuItem>
                    <MenuItem value="qr_code">QR Code Payment</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              {(moneyForm.paymentMethod === 'credit_card' || moneyForm.paymentMethod === 'debit_card') && (
                <>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Card Number"
                      value={moneyForm.cardNumber}
                      onChange={(e) => handleMoneyChange('cardNumber', e.target.value)}
                      placeholder="1234 5678 9012 3456"
                      required
                      helperText="Test: Use 4111111111111111 for success, ending in 8 for insufficient funds, 9 for declined"
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Cardholder Name"
                      value={moneyForm.cardHolder}
                      onChange={(e) => handleMoneyChange('cardHolder', e.target.value)}
                      required
                    />
                  </Grid>
                  <Grid item xs={4}>
                    <TextField
                      fullWidth
                      label="Month"
                      type="number"
                      value={moneyForm.expiryMonth}
                      onChange={(e) => handleMoneyChange('expiryMonth', e.target.value)}
                      placeholder="MM"
                      required
                    />
                  </Grid>
                  <Grid item xs={4}>
                    <TextField
                      fullWidth
                      label="Year"
                      type="number"
                      value={moneyForm.expiryYear}
                      onChange={(e) => handleMoneyChange('expiryYear', e.target.value)}
                      placeholder="YY"
                      required
                    />
                  </Grid>
                  <Grid item xs={4}>
                    <TextField
                      fullWidth
                      label="CVV"
                      type="number"
                      value={moneyForm.cvv}
                      onChange={(e) => handleMoneyChange('cvv', e.target.value)}
                      placeholder="123"
                      required
                    />
                  </Grid>
                </>
              )}

              {moneyForm.paymentMethod === 'qr_code' && (
                <Grid item xs={12}>
                  <Card sx={{ p: 2, textAlign: 'center' }}>
                    <Typography variant="h6" gutterBottom>
                      QR Code Payment
                    </Typography>
                    {!showQRCode ? (
                      <Box>
                        <Button
                          variant="contained"
                          startIcon={loadingQR ? <CircularProgress size={20} /> : <QrCode />}
                          onClick={fetchQRCode}
                          disabled={loadingQR || !(ngo?._id || ngo?.id)}
                          sx={{ mb: 2 }}
                        >
                          {loadingQR ? 'Loading...' : !(ngo?._id || ngo?.id) ? 'NGO Info Loading...' : 'Show QR Code'}
                        </Button>
                        {/* Debug info */}
                        {process.env.NODE_ENV === 'development' && (
                          <Typography variant="caption" display="block" sx={{ mt: 1, color: 'text.secondary' }}>
                            Debug: NGO={ngo ? 'exists' : 'null'}, _id={ngo?._id || 'missing'}, id={ngo?.id || 'missing'}
                          </Typography>
                        )}
                      </Box>
                    ) : (
                      <Box>
                        <Box sx={{ position: 'relative', display: 'inline-block' }}>
                          <img
                            src={qrCodeData?.qrCodeImage}
                            alt="Payment QR Code"
                            style={{ 
                              width: '100%', 
                              maxWidth: 250,
                              height: 'auto',
                              border: '2px solid #e0e0e0',
                              borderRadius: 8
                            }}
                          />
                          <IconButton
                            sx={{ position: 'absolute', top: -10, right: -10 }}
                            onClick={() => setShowQRCode(false)}
                            size="small"
                          >
                            <Close />
                          </IconButton>
                        </Box>
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                          Scan this QR code with your payment app
                        </Typography>
                        {qrCodeData?.paymentMethod && (
                          <Chip 
                            label={qrCodeData.paymentMethod.toUpperCase()} 
                            size="small" 
                            sx={{ mt: 1 }}
                          />
                        )}
                        {qrCodeData?.instructions && (
                          <Typography variant="body2" sx={{ mt: 2, fontStyle: 'italic' }}>
                            {qrCodeData.instructions}
                          </Typography>
                        )}
                        <Alert severity="info" sx={{ mt: 2 }}>
                          After making the payment, please continue to complete your donation record.
                        </Alert>
                      </Box>
                    )}
                  </Card>
                </Grid>
              )}

              <Grid item xs={12}>
                <Alert severity="info">
                  <strong>Dummy Payment Gateway:</strong> This is a test environment. No real charges will be made.
                </Alert>
              </Grid>
            </Grid>
          </Box>
        ) : (
          <Box>
            <Typography variant="h6" gutterBottom>
              Logistics Information
            </Typography>
            <Grid container spacing={3} sx={{ mt: 1 }}>
              <Grid item xs={12}>
                <FormControl fullWidth>
                  <InputLabel>Delivery Method</InputLabel>
                  <Select
                    value={materialForm.logisticsMethod}
                    onChange={(e) => handleMaterialChange('logisticsMethod', e.target.value)}
                    label="Delivery Method"
                  >
                    <MenuItem value="pickup">NGO Pickup</MenuItem>
                    <MenuItem value="drop-off">I'll Drop Off</MenuItem>
                    <MenuItem value="courier">Courier Service</MenuItem>
                    <MenuItem value="mail">Mail</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              {materialForm.logisticsMethod === 'pickup' && (
                <>
                  <Grid item xs={12}>
                    <Typography variant="subtitle2" gutterBottom>
                      Pickup Address
                    </Typography>
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Street Address"
                      value={materialForm.pickupAddress.street}
                      onChange={(e) => handleAddressChange('street', e.target.value)}
                      required
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <TextField
                      fullWidth
                      label="City"
                      value={materialForm.pickupAddress.city}
                      onChange={(e) => handleAddressChange('city', e.target.value)}
                      required
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <TextField
                      fullWidth
                      label="State"
                      value={materialForm.pickupAddress.state}
                      onChange={(e) => handleAddressChange('state', e.target.value)}
                      required
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <TextField
                      fullWidth
                      label="ZIP Code"
                      value={materialForm.pickupAddress.zipCode}
                      onChange={(e) => handleAddressChange('zipCode', e.target.value)}
                      required
                    />
                  </Grid>
                </>
              )}

              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Preferred Date"
                  type="date"
                  value={materialForm.preferredDate}
                  onChange={(e) => handleMaterialChange('preferredDate', e.target.value)}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <FormControl fullWidth>
                  <InputLabel>Time Slot</InputLabel>
                  <Select
                    value={materialForm.preferredTimeSlot}
                    onChange={(e) => handleMaterialChange('preferredTimeSlot', e.target.value)}
                    label="Time Slot"
                  >
                    <MenuItem value="morning">Morning (8AM-12PM)</MenuItem>
                    <MenuItem value="afternoon">Afternoon (12PM-5PM)</MenuItem>
                    <MenuItem value="evening">Evening (5PM-8PM)</MenuItem>
                    <MenuItem value="flexible">Flexible</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Special Instructions"
                  multiline
                  rows={2}
                  value={materialForm.specialInstructions}
                  onChange={(e) => handleMaterialChange('specialInstructions', e.target.value)}
                />
              </Grid>
            </Grid>
          </Box>
        );

      case 3:
        return (
          <Box>
            <Typography variant="h6" gutterBottom>
              Confirm Your Donation
            </Typography>
            <Paper sx={{ p: 3, mt: 2, bgcolor: '#f5f5f5' }}>
              {donationCategory === 'money' ? (
                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <Typography variant="h4" color="primary">
                      ₹{moneyForm.amount}
                    </Typography>
                    <Chip 
                      label={moneyForm.donationType === 'recurring' ? 'Recurring' : 'One-Time'} 
                      color={moneyForm.donationType === 'recurring' ? 'secondary' : 'primary'}
                      sx={{ mt: 1 }}
                    />
                  </Grid>
                  {moneyForm.donationType === 'recurring' && (
                    <Grid item xs={12}>
                      <Typography variant="body1">
                        <strong>Frequency:</strong> {moneyForm.frequency}
                      </Typography>
                      {moneyForm.scheduledTime && (
                        <Typography variant="body2" color="text.secondary">
                          Scheduled at: {moneyForm.scheduledTime}
                        </Typography>
                      )}
                      {moneyForm.endDate && (
                        <Typography variant="body2" color="text.secondary">
                          Until: {new Date(moneyForm.endDate).toLocaleDateString()}
                        </Typography>
                      )}
                    </Grid>
                  )}
                  <Grid item xs={12}>
                    <Typography variant="body1">
                      <strong>To:</strong> {ngo?.organizationName}
                    </Typography>
                  </Grid>
                  <Grid item xs={12}>
                    <Typography variant="body1">
                      <strong>Payment Method:</strong> {moneyForm.paymentMethod.replace('_', ' ').toUpperCase()}
                    </Typography>
                  </Grid>
                </Grid>
              ) : (
                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <Typography variant="h5" color="primary">
                      {materialForm.donationType.toUpperCase()} Donation
                    </Typography>
                  </Grid>
                  <Grid item xs={12}>
                    <Typography variant="body1">
                      <strong>Items:</strong> {materialForm.items.length} item(s)
                    </Typography>
                    {materialForm.items.map((item, i) => (
                      <Typography key={i} variant="body2" color="text.secondary">
                        • {item.name} - {item.quantity} {item.unit} ({item.condition})
                      </Typography>
                    ))}
                  </Grid>
                  <Grid item xs={12}>
                    <Typography variant="body1">
                      <strong>Delivery:</strong> {materialForm.logisticsMethod.replace('-', ' ').toUpperCase()}
                    </Typography>
                  </Grid>
                  <Grid item xs={12}>
                    <Typography variant="body1">
                      <strong>To:</strong> {ngo?.organizationName}
                    </Typography>
                  </Grid>
                </Grid>
              )}
            </Paper>
          </Box>
        );

      default:
        return null;
    }
  };

  return (
    <Paper elevation={3} sx={{ p: 4, maxWidth: 800, mx: 'auto', my: 4 }}>
      <Typography variant="h4" gutterBottom align="center">
        Make a Donation
      </Typography>
      
      <Stepper activeStep={activeStep} sx={{ my: 4 }}>
        {steps.map((label) => (
          <Step key={label}>
            <StepLabel>{label}</StepLabel>
          </Step>
        ))}
      </Stepper>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>
          {success}
        </Alert>
      )}

      <Box sx={{ minHeight: 400 }}>
        {renderStepContent(activeStep)}
      </Box>

      <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
        <Button
          disabled={activeStep === 0 || loading}
          onClick={handleBack}
        >
          Back
        </Button>
        <Button
          variant="contained"
          onClick={activeStep === steps.length - 1 ? handleSubmit : handleNext}
          disabled={loading}
          endIcon={loading && <CircularProgress size={20} />}
        >
          {activeStep === steps.length - 1 ? 'Submit Donation' : 'Next'}
        </Button>
      </Box>
    </Paper>
  );
};

export default DonationForm;
