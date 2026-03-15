import React, { useState, useEffect } from 'react';
import {
  Container,
  Card,
  CardContent,
  Typography,
  Box,
  Button,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Switch,
  FormControlLabel,
  Alert,
  CircularProgress,
  Grid,
  Paper,
  Divider,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';
import {
  QrCode,
  Upload,
  Delete,
  Visibility,
  Edit,
  Save,
  Cancel,
  PhotoCamera,
  ArrowBack
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

const QRCodeManager = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  
  // QR Code data
  const [qrData, setQrData] = useState({
    enabled: false,
    qrCodeImage: '',
    paymentMethod: 'upi',
    paymentDetails: {
      upiId: '',
      bankAccount: {
        accountNumber: '',
        ifscCode: '',
        accountName: '',
        bankName: ''
      },
      walletId: '',
      otherDetails: ''
    },
    instructions: '',
    isActive: false
  });

  const [editMode, setEditMode] = useState(false);
  const [previewDialog, setPreviewDialog] = useState(false);

  useEffect(() => {
    fetchQRData();
  }, []);

  const fetchQRData = async () => {
    try {
      setLoading(true);
      const response = await api.get('/ngo/qr-code');
      
      // Ensure all fields have default values to prevent uncontrolled input warnings
      const data = response.data;
      setQrData({
        enabled: data.enabled || false,
        qrCodeImage: data.qrCodeImage || '',
        paymentMethod: data.paymentMethod || 'upi',
        paymentDetails: {
          upiId: data.paymentDetails?.upiId || '',
          bankAccount: {
            accountNumber: data.paymentDetails?.bankAccount?.accountNumber || '',
            ifscCode: data.paymentDetails?.bankAccount?.ifscCode || '',
            accountName: data.paymentDetails?.bankAccount?.accountName || '',
            bankName: data.paymentDetails?.bankAccount?.bankName || ''
          },
          walletId: data.paymentDetails?.walletId || '',
          otherDetails: data.paymentDetails?.otherDetails || ''
        },
        instructions: data.instructions || '',
        isActive: data.isActive || false
      });
      
      setError(null);
    } catch (err) {
      console.error('Error fetching QR data:', err);
      if (err.response?.status !== 404) {
        setError('Failed to load QR code data');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        setError('Image size should be less than 5MB');
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        setQrData(prev => ({
          ...prev,
          qrCodeImage: e.target.result
        }));
        setEditMode(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePaymentDetailsChange = (field, value) => {
    setQrData(prev => ({
      ...prev,
      paymentDetails: {
        ...prev.paymentDetails,
        [field]: value
      }
    }));
  };

  const handleBankDetailsChange = (field, value) => {
    setQrData(prev => ({
      ...prev,
      paymentDetails: {
        ...prev.paymentDetails,
        bankAccount: {
          ...prev.paymentDetails.bankAccount,
          [field]: value
        }
      }
    }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);

      if (!qrData.qrCodeImage) {
        setError('Please upload a QR code image');
        return;
      }

      await api.post('/ngo/qr-code', {
        qrCodeImage: qrData.qrCodeImage,
        paymentMethod: qrData.paymentMethod,
        paymentDetails: qrData.paymentDetails,
        instructions: qrData.instructions
      });

      setSuccess(true);
      setEditMode(false);
      setTimeout(() => setSuccess(false), 3000);
      await fetchQRData(); // Refresh data
    } catch (err) {
      console.error('Error saving QR code:', err);
      setError(err.response?.data?.message || 'Failed to save QR code');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleEnabled = async (enabled) => {
    try {
      await api.put('/ngo/qr-code/toggle', { enabled });
      setQrData(prev => ({ ...prev, enabled, isActive: enabled }));
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error('Error toggling QR code:', err);
      setError(err.response?.data?.message || 'Failed to update QR code status');
    }
  };

  const handleDeleteQR = () => {
    setQrData(prev => ({
      ...prev,
      qrCodeImage: null,
      enabled: false,
      isActive: false
    }));
    setEditMode(true);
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
        {/* Header */}
        <Box sx={{ mb: 4 }}>
          <Button
            startIcon={<ArrowBack />}
            onClick={() => navigate('/ngo/dashboard')}
            sx={{ mb: 2 }}
          >
            Back to Dashboard
          </Button>
          <Typography variant="h4" sx={{ fontWeight: 600, mb: 1 }}>
            QR Code Payment Setup
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Upload your payment QR code to allow donors to make direct payments
          </Typography>
        </Box>

        {/* Error/Success Messages */}
        {error && (
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}
        {success && (
          <Alert severity="success" sx={{ mb: 3 }}>
            QR code updated successfully!
          </Alert>
        )}

        {/* QR Code Status */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <QrCode color="primary" />
                <Box>
                  <Typography variant="h6">
                    QR Code Payments
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {qrData.qrCodeImage ? 'QR code uploaded' : 'No QR code uploaded'}
                  </Typography>
                </Box>
              </Box>
              <FormControlLabel
                control={
                  <Switch
                    checked={qrData.enabled}
                    onChange={(e) => handleToggleEnabled(e.target.checked)}
                    disabled={!qrData.qrCodeImage}
                  />
                }
                label={qrData.enabled ? 'Enabled' : 'Disabled'}
              />
            </Box>
          </CardContent>
        </Card>

        {/* QR Code Upload/Display */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              QR Code Image
            </Typography>
            
            {qrData.qrCodeImage ? (
              <Box sx={{ textAlign: 'center', mb: 3 }}>
                <Paper 
                  elevation={3} 
                  sx={{ 
                    display: 'inline-block', 
                    p: 2, 
                    maxWidth: 300,
                    position: 'relative'
                  }}
                >
                  <img
                    src={qrData.qrCodeImage}
                    alt="Payment QR Code"
                    style={{ 
                      width: '100%', 
                      height: 'auto',
                      maxWidth: 250,
                      display: 'block'
                    }}
                  />
                  <Box sx={{ mt: 2, display: 'flex', gap: 1, justifyContent: 'center' }}>
                    <IconButton 
                      color="primary" 
                      onClick={() => setPreviewDialog(true)}
                      size="small"
                    >
                      <Visibility />
                    </IconButton>
                    <IconButton 
                      color="error" 
                      onClick={handleDeleteQR}
                      size="small"
                    >
                      <Delete />
                    </IconButton>
                  </Box>
                </Paper>
              </Box>
            ) : (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <QrCode sx={{ fontSize: 60, color: 'text.disabled', mb: 2 }} />
                <Typography variant="body1" color="text.secondary" gutterBottom>
                  No QR code uploaded yet
                </Typography>
              </Box>
            )}

            <Box sx={{ textAlign: 'center' }}>
              <input
                accept="image/*"
                style={{ display: 'none' }}
                id="qr-upload"
                type="file"
                onChange={handleImageUpload}
              />
              <label htmlFor="qr-upload">
                <Button
                  variant="outlined"
                  component="span"
                  startIcon={<PhotoCamera />}
                  sx={{ mr: 2 }}
                >
                  {qrData.qrCodeImage ? 'Change QR Code' : 'Upload QR Code'}
                </Button>
              </label>
            </Box>
          </CardContent>
        </Card>

        {/* Payment Details */}
        {(qrData.qrCodeImage || editMode) && (
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Typography variant="h6">
                  Payment Details
                </Typography>
                {!editMode && (
                  <Button
                    startIcon={<Edit />}
                    onClick={() => setEditMode(true)}
                    variant="outlined"
                    size="small"
                  >
                    Edit
                  </Button>
                )}
              </Box>

              <Grid container spacing={3}>
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth disabled={!editMode}>
                    <InputLabel>Payment Method</InputLabel>
                    <Select
                      value={qrData.paymentMethod}
                      onChange={(e) => setQrData(prev => ({ ...prev, paymentMethod: e.target.value }))}
                      label="Payment Method"
                    >
                      <MenuItem value="upi">UPI</MenuItem>
                      <MenuItem value="bank">Bank Transfer</MenuItem>
                      <MenuItem value="wallet">Digital Wallet</MenuItem>
                      <MenuItem value="other">Other</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                {qrData.paymentMethod === 'upi' && (
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="UPI ID"
                      value={qrData.paymentDetails.upiId}
                      onChange={(e) => handlePaymentDetailsChange('upiId', e.target.value)}
                      disabled={!editMode}
                      placeholder="example@upi"
                    />
                  </Grid>
                )}

                {qrData.paymentMethod === 'bank' && (
                  <>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Account Number"
                        value={qrData.paymentDetails.bankAccount.accountNumber}
                        onChange={(e) => handleBankDetailsChange('accountNumber', e.target.value)}
                        disabled={!editMode}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="IFSC Code"
                        value={qrData.paymentDetails.bankAccount.ifscCode}
                        onChange={(e) => handleBankDetailsChange('ifscCode', e.target.value)}
                        disabled={!editMode}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Account Name"
                        value={qrData.paymentDetails.bankAccount.accountName}
                        onChange={(e) => handleBankDetailsChange('accountName', e.target.value)}
                        disabled={!editMode}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Bank Name"
                        value={qrData.paymentDetails.bankAccount.bankName}
                        onChange={(e) => handleBankDetailsChange('bankName', e.target.value)}
                        disabled={!editMode}
                      />
                    </Grid>
                  </>
                )}

                {qrData.paymentMethod === 'wallet' && (
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Wallet ID"
                      value={qrData.paymentDetails.walletId}
                      onChange={(e) => handlePaymentDetailsChange('walletId', e.target.value)}
                      disabled={!editMode}
                      placeholder="Wallet ID or Phone Number"
                    />
                  </Grid>
                )}

                {qrData.paymentMethod === 'other' && (
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Payment Details"
                      value={qrData.paymentDetails.otherDetails}
                      onChange={(e) => handlePaymentDetailsChange('otherDetails', e.target.value)}
                      disabled={!editMode}
                      multiline
                      rows={3}
                      placeholder="Enter payment details..."
                    />
                  </Grid>
                )}

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Instructions for Donors"
                    value={qrData.instructions}
                    onChange={(e) => setQrData(prev => ({ ...prev, instructions: e.target.value }))}
                    disabled={!editMode}
                    multiline
                    rows={3}
                    placeholder="Add any special instructions for donors..."
                  />
                </Grid>
              </Grid>

              {editMode && (
                <Box sx={{ mt: 3, display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                  <Button
                    variant="outlined"
                    startIcon={<Cancel />}
                    onClick={() => {
                      setEditMode(false);
                      fetchQRData(); // Reset to original data
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="contained"
                    startIcon={saving ? <CircularProgress size={20} /> : <Save />}
                    onClick={handleSave}
                    disabled={saving}
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </Button>
                </Box>
              )}
            </CardContent>
          </Card>
        )}

        {/* Preview Dialog */}
        <Dialog 
          open={previewDialog} 
          onClose={() => setPreviewDialog(false)}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>QR Code Preview</DialogTitle>
          <DialogContent>
            <Box sx={{ textAlign: 'center', py: 2 }}>
              {qrData.qrCodeImage && (
                <img
                  src={qrData.qrCodeImage}
                  alt="Payment QR Code"
                  style={{ 
                    width: '100%', 
                    height: 'auto',
                    maxWidth: 400
                  }}
                />
              )}
              <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                This is how donors will see your QR code
              </Typography>
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setPreviewDialog(false)}>Close</Button>
          </DialogActions>
        </Dialog>
      </motion.div>
    </Container>
  );
};

export default QRCodeManager;
