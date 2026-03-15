import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Grid,
  Chip,
  Button,
  Tabs,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Avatar,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
} from '@mui/material';
import {
  AttachMoney,
  CardGiftcard,
  Autorenew,
  Visibility,
  Cancel,
  Close,
  CheckCircle,
  Pending,
  LocalShipping,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import api from '../../services/api';
import VerificationBadge from '../../components/common/VerificationBadge';

const MyDonations = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [donations, setDonations] = useState([]);
  const [recurringDonations, setRecurringDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedDonation, setSelectedDonation] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [donationToCancel, setDonationToCancel] = useState(null);

  useEffect(() => {
    fetchDonations();
    if (activeTab === 2) {
      fetchRecurringDonations();
    }
  }, [activeTab]);

  const fetchDonations = async () => {
    try {
      setLoading(true);
      const type = activeTab === 0 ? 'all' : activeTab === 1 ? 'money' : 'material';
      
      const response = await api.get(`/donations?type=${type}`);

      setDonations(response.data.donations);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch donations');
    } finally {
      setLoading(false);
    }
  };

  const fetchRecurringDonations = async () => {
    try {
      setLoading(true);
      
      const response = await api.get('/donations/recurring');

      setRecurringDonations(response.data.donations);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch recurring donations');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelRecurring = async () => {
    if (!donationToCancel) return;

    try {
      await api.post(`/donations/recurring/${donationToCancel}/cancel`);

      setCancelDialogOpen(false);
      setDonationToCancel(null);
      fetchRecurringDonations();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel recurring donation');
    }
  };

  const handleViewDetails = (donation) => {
    setSelectedDonation(donation);
    setDetailsOpen(true);
  };

  const getStatusColor = (status) => {
    const colors = {
      completed: 'success',
      pending: 'warning',
      processing: 'info',
      failed: 'error',
      cancelled: 'default',
      confirmed: 'success',
      scheduled: 'info',
      'in-transit': 'primary',
      delivered: 'success',
    };
    return colors[status] || 'default';
  };

  const getStatusIcon = (status) => {
    const icons = {
      completed: <CheckCircle />,
      pending: <Pending />,
      delivered: <LocalShipping />,
    };
    return icons[status] || null;
  };

  const renderMoneyDonations = () => (
    <TableContainer component={Paper}>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Date</TableCell>
            <TableCell>NGO</TableCell>
            <TableCell>Amount</TableCell>
            <TableCell>Type</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {donations.filter(d => d.category === 'money').map((donation) => (
            <TableRow key={donation._id} hover>
              <TableCell>
                {new Date(donation.createdAt).toLocaleDateString()}
              </TableCell>
              <TableCell>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <Avatar sx={{ width: 32, height: 32, mr: 1 }}>
                    {donation.ngo?.organizationName?.[0] || 'N'}
                  </Avatar>
                  {donation.ngo?.organizationName || 'Unknown'}
                </Box>
              </TableCell>
              <TableCell>
                <Typography variant="body2" sx={{ fontWeight: 600, color: 'primary.main' }}>
                  ₹{donation.amount?.toFixed(2) || '0.00'}
                </Typography>
              </TableCell>
              <TableCell>
                <Chip
                  label={donation.type}
                  size="small"
                  icon={donation.type === 'recurring' ? <Autorenew /> : <AttachMoney />}
                  color={donation.type === 'recurring' ? 'secondary' : 'primary'}
                />
              </TableCell>
              <TableCell>
                <Chip
                  label={donation.status}
                  size="small"
                  color={getStatusColor(donation.status)}
                  icon={getStatusIcon(donation.status)}
                />
              </TableCell>
              <TableCell>
                <Button
                  size="small"
                  startIcon={<Visibility />}
                  onClick={() => handleViewDetails(donation)}
                >
                  View
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );

  const renderMaterialDonations = () => (
    <TableContainer component={Paper}>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Date</TableCell>
            <TableCell>NGO</TableCell>
            <TableCell>Type</TableCell>
            <TableCell>Items</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {donations.filter(d => d.category === 'material').map((donation) => (
            <TableRow key={donation._id} hover>
              <TableCell>
                {new Date(donation.createdAt).toLocaleDateString()}
              </TableCell>
              <TableCell>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Avatar sx={{ width: 32, height: 32, mr: 1 }}>
                    {donation.ngo?.organizationName?.[0] || 'N'}
                  </Avatar>
                  <Box>
                    <Typography variant="body2">
                      {donation.ngo?.organizationName || 'Unknown'}
                    </Typography>
                    {donation.ngo?.verification?.status && (
                      <VerificationBadge 
                        status={donation.ngo.verification.status}
                        size="small"
                        showLabel={false}
                      />
                    )}
                  </Box>
                </Box>
              </TableCell>
              <TableCell>
                <Chip
                  label={donation.donationType}
                  size="small"
                  icon={<CardGiftcard />}
                />
              </TableCell>
              <TableCell>
                {donation.items?.length || 0} item(s)
              </TableCell>
              <TableCell>
                <Chip
                  label={donation.status}
                  size="small"
                  color={getStatusColor(donation.status)}
                />
              </TableCell>
              <TableCell>
                <Button
                  size="small"
                  startIcon={<Visibility />}
                  onClick={() => handleViewDetails(donation)}
                >
                  View
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );

  const renderRecurringDonations = () => (
    <TableContainer component={Paper}>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>NGO</TableCell>
            <TableCell>Amount</TableCell>
            <TableCell>Frequency</TableCell>
            <TableCell>Next Payment</TableCell>
            <TableCell>Total Paid</TableCell>
            <TableCell>Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {recurringDonations.map((donation) => (
            <TableRow key={donation._id} hover>
              <TableCell>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Avatar sx={{ width: 32, height: 32, mr: 1 }}>
                    {donation.ngo?.organizationName?.[0] || 'N'}
                  </Avatar>
                  <Box>
                    <Typography variant="body2">
                      {donation.ngo?.organizationName || 'Unknown'}
                    </Typography>
                    {donation.ngo?.verification?.status && (
                      <VerificationBadge 
                        status={donation.ngo.verification.status}
                        size="small"
                        showLabel={false}
                      />
                    )}
                  </Box>
                </Box>
              </TableCell>
              <TableCell>
                <Typography variant="body2" sx={{ fontWeight: 600, color: 'primary.main' }}>
                  ₹{donation.amount?.toFixed(2) || '0.00'}
                </Typography>
              </TableCell>
              <TableCell>
                <Chip
                  label={donation.recurringSchedule?.frequency}
                  size="small"
                  color="secondary"
                />
              </TableCell>
              <TableCell>
                {donation.recurringSchedule?.nextDonation 
                  ? new Date(donation.recurringSchedule.nextDonation).toLocaleDateString()
                  : 'N/A'}
              </TableCell>
              <TableCell>
                ₹{(donation.amount * (donation.recurringSchedule?.completedInstallments || 0)).toFixed(2)}
              </TableCell>
              <TableCell>
                <Button
                  size="small"
                  color="error"
                  startIcon={<Cancel />}
                  onClick={() => {
                    setDonationToCancel(donation._id);
                    setCancelDialogOpen(true);
                  }}
                >
                  Cancel
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );

  const renderDonationDetails = () => {
    if (!selectedDonation) return null;

    const isMoney = selectedDonation.category === 'money';

    return (
      <Box>
        <Grid container spacing={2}>
          <Grid item xs={12}>
            <Typography variant="h6" gutterBottom>
              Donation Details
            </Typography>
          </Grid>
          
          {isMoney ? (
            <>
              <Grid item xs={6}>
                <Typography variant="body2" color="text.secondary">Amount</Typography>
                <Typography variant="h5" color="primary">
                  ₹{selectedDonation.amount?.toFixed(2)}
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="body2" color="text.secondary">Type</Typography>
                <Chip
                  label={selectedDonation.type}
                  color={selectedDonation.type === 'recurring' ? 'secondary' : 'primary'}
                />
              </Grid>
              <Grid item xs={6}>
                <Typography variant="body2" color="text.secondary">Payment Method</Typography>
                <Typography>{selectedDonation.payment?.method || 'N/A'}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="body2" color="text.secondary">Transaction ID</Typography>
                <Typography variant="caption">{selectedDonation.payment?.transactionId || 'N/A'}</Typography>
              </Grid>
              {selectedDonation.type === 'recurring' && (
                <>
                  <Grid item xs={6}>
                    <Typography variant="body2" color="text.secondary">Frequency</Typography>
                    <Typography>{selectedDonation.recurringSchedule?.frequency}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="body2" color="text.secondary">Next Payment</Typography>
                    <Typography>
                      {selectedDonation.recurringSchedule?.nextDonation 
                        ? new Date(selectedDonation.recurringSchedule.nextDonation).toLocaleDateString()
                        : 'N/A'}
                    </Typography>
                  </Grid>
                </>
              )}
            </>
          ) : (
            <>
              <Grid item xs={6}>
                <Typography variant="body2" color="text.secondary">Donation Type</Typography>
                <Typography>{selectedDonation.donationType}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="body2" color="text.secondary">Delivery Method</Typography>
                <Typography>{selectedDonation.logistics?.method}</Typography>
              </Grid>
              <Grid item xs={12}>
                <Typography variant="body2" color="text.secondary" gutterBottom>Items</Typography>
                {selectedDonation.items?.map((item, index) => (
                  <Paper key={index} sx={{ p: 1, mb: 1 }}>
                    <Typography variant="body2">
                      <strong>{item.name}</strong> - {item.quantity} {item.unit} ({item.condition})
                    </Typography>
                  </Paper>
                ))}
              </Grid>
            </>
          )}

          <Grid item xs={12}>
            <Typography variant="body2" color="text.secondary">Status</Typography>
            <Chip
              label={selectedDonation.status}
              color={getStatusColor(selectedDonation.status)}
              sx={{ mt: 1 }}
            />
          </Grid>

          <Grid item xs={12}>
            <Typography variant="body2" color="text.secondary">Date</Typography>
            <Typography>
              {new Date(selectedDonation.createdAt).toLocaleString()}
            </Typography>
          </Grid>
        </Grid>
      </Box>
    );
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Box sx={{ mb: 4 }}>
          <Typography variant="h4" sx={{ fontWeight: 600, mb: 1 }}>
            My Donations 💝
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Track and manage all your donations
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        <Card>
          <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
            <Tabs value={activeTab} onChange={(e, val) => setActiveTab(val)}>
              <Tab label="All Donations" />
              <Tab label="Money" icon={<AttachMoney />} iconPosition="start" />
              <Tab label="Materials" icon={<CardGiftcard />} iconPosition="start" />
              <Tab label="Recurring" icon={<Autorenew />} iconPosition="start" />
            </Tabs>
          </Box>

          <CardContent>
            {loading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                <CircularProgress />
              </Box>
            ) : donations.length === 0 && recurringDonations.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Typography variant="h6" color="text.secondary">
                  No donations found
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  Start making a difference today!
                </Typography>
              </Box>
            ) : (
              <>
                {activeTab === 0 && (
                  <Box>
                    {renderMoneyDonations()}
                    <Box sx={{ mt: 3 }}>
                      {renderMaterialDonations()}
                    </Box>
                  </Box>
                )}
                {activeTab === 1 && renderMoneyDonations()}
                {activeTab === 2 && renderMaterialDonations()}
                {activeTab === 3 && renderRecurringDonations()}
              </>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Details Dialog */}
      <Dialog open={detailsOpen} onClose={() => setDetailsOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6">Donation Details</Typography>
            <IconButton onClick={() => setDetailsOpen(false)}>
              <Close />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent>
          {renderDonationDetails()}
        </DialogContent>
      </Dialog>

      {/* Cancel Confirmation Dialog */}
      <Dialog open={cancelDialogOpen} onClose={() => setCancelDialogOpen(false)}>
        <DialogTitle>Cancel Recurring Donation</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to cancel this recurring donation? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCancelDialogOpen(false)}>No, Keep It</Button>
          <Button onClick={handleCancelRecurring} color="error" variant="contained">
            Yes, Cancel
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default MyDonations;
