import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Card,
  CardContent,
  Grid,
  Chip,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Tooltip,
  Alert,
  CircularProgress,
  Tabs,
  Tab,
  Badge,
  Avatar,
  Divider
} from '@mui/material';
import {
  Inventory,
  LocalShipping,
  Schedule,
  CheckCircle,
  Cancel,
  Visibility,
  Edit,
  Phone,
  LocationOn,
  CalendarToday,
  Person,
  ArrowBack,
  Refresh
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

const MaterialDonations = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [donations, setDonations] = useState([]);
  const [filteredDonations, setFilteredDonations] = useState([]);
  const [selectedTab, setSelectedTab] = useState(0);
  const [selectedDonation, setSelectedDonation] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [statusUpdateOpen, setStatusUpdateOpen] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const statusTabs = [
    { label: 'All', value: 'all', count: 0 },
    { label: 'Pending', value: 'pending', count: 0 },
    { label: 'Confirmed', value: 'confirmed', count: 0 },
    { label: 'Scheduled', value: 'scheduled', count: 0 },
    { label: 'In Transit', value: 'in-transit', count: 0 },
    { label: 'Delivered', value: 'delivered', count: 0 }
  ];

  const statusColors = {
    pending: 'warning',
    confirmed: 'info',
    scheduled: 'primary',
    'in-transit': 'secondary',
    delivered: 'success',
    cancelled: 'error',
    rejected: 'error'
  };

  useEffect(() => {
    fetchMaterialDonations();
  }, []);

  useEffect(() => {
    filterDonations();
  }, [donations, selectedTab]);

  const fetchMaterialDonations = async () => {
    try {
      setLoading(true);
      // We need to create this endpoint
      const response = await api.get('/ngo/material-donations');
      setDonations(response.data.donations || []);
      setError(null);
    } catch (err) {
      console.error('Error fetching material donations:', err);
      setError('Failed to load material donations');
    } finally {
      setLoading(false);
    }
  };

  const filterDonations = () => {
    const tabValue = statusTabs[selectedTab].value;
    if (tabValue === 'all') {
      setFilteredDonations(donations);
    } else {
      setFilteredDonations(donations.filter(d => d.status === tabValue));
    }

    // Update counts
    statusTabs.forEach(tab => {
      if (tab.value === 'all') {
        tab.count = donations.length;
      } else {
        tab.count = donations.filter(d => d.status === tab.value).length;
      }
    });
  };

  const handleStatusUpdate = async () => {
    try {
      await api.put(`/donations/material/${selectedDonation._id}/status`, {
        status: newStatus,
        note: statusNote
      });

      setSuccess(true);
      setStatusUpdateOpen(false);
      setNewStatus('');
      setStatusNote('');
      await fetchMaterialDonations();
      
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error('Error updating status:', err);
      setError('Failed to update donation status');
    }
  };

  const openStatusUpdate = (donation) => {
    setSelectedDonation(donation);
    setNewStatus(donation.status);
    setStatusUpdateOpen(true);
  };

  const openDetails = (donation) => {
    setSelectedDonation(donation);
    setDetailsOpen(true);
  };

  const getDonorName = (donation) => {
    if (donation.anonymous) return 'Anonymous Donor';
    
    const user = donation.donor?.user;
    if (!user) return 'Unknown';
    
    const firstName = user.profile?.firstName || '';
    const lastName = user.profile?.lastName || '';
    const fullName = `${firstName} ${lastName}`.trim();
    
    return fullName || user.email?.split('@')[0] || 'Unknown';
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending': return <Schedule />;
      case 'confirmed': return <CheckCircle />;
      case 'scheduled': return <CalendarToday />;
      case 'in-transit': return <LocalShipping />;
      case 'delivered': return <CheckCircle />;
      case 'cancelled': return <Cancel />;
      case 'rejected': return <Cancel />;
      default: return <Inventory />;
    }
  };

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
          <CircularProgress />
        </Box>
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
        {/* Header */}
        <Box sx={{ mb: 4 }}>
          <Button
            startIcon={<ArrowBack />}
            onClick={() => navigate('/ngo/dashboard')}
            sx={{ mb: 2 }}
          >
            Back to Dashboard
          </Button>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 600, mb: 1 }}>
                Material Donations
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Manage incoming material donations from donors
              </Typography>
            </Box>
            <Button
              variant="outlined"
              startIcon={<Refresh />}
              onClick={fetchMaterialDonations}
            >
              Refresh
            </Button>
          </Box>
        </Box>

        {/* Error/Success Messages */}
        {error && (
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}
        {success && (
          <Alert severity="success" sx={{ mb: 3 }}>
            Donation status updated successfully!
          </Alert>
        )}

        {/* Status Tabs */}
        <Card sx={{ mb: 3 }}>
          <Tabs
            value={selectedTab}
            onChange={(e, newValue) => setSelectedTab(newValue)}
            variant="scrollable"
            scrollButtons="auto"
          >
            {statusTabs.map((tab, index) => (
              <Tab
                key={tab.value}
                label={
                  <Badge badgeContent={tab.count} color="primary">
                    {tab.label}
                  </Badge>
                }
              />
            ))}
          </Tabs>
        </Card>

        {/* Donations List */}
        {filteredDonations.length === 0 ? (
          <Card>
            <CardContent sx={{ textAlign: 'center', py: 6 }}>
              <Inventory sx={{ fontSize: 60, color: 'text.disabled', mb: 2 }} />
              <Typography variant="h6" color="text.secondary">
                No material donations found
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Material donations will appear here when donors submit them
              </Typography>
            </CardContent>
          </Card>
        ) : (
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Donor</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Items</TableCell>
                  <TableCell>Value</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredDonations.map((donation) => (
                  <TableRow key={donation._id} hover>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Avatar sx={{ width: 32, height: 32 }}>
                          <Person />
                        </Avatar>
                        <Box>
                          <Typography variant="body2" fontWeight="medium">
                            {getDonorName(donation)}
                          </Typography>
                          {!donation.anonymous && donation.donor?.user?.email && (
                            <Typography variant="caption" color="text.secondary">
                              {donation.donor.user.email}
                            </Typography>
                          )}
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip 
                        label={donation.donationType} 
                        size="small" 
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {donation.items?.length || 0} items
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {donation.items?.slice(0, 2).map(item => item.name).join(', ')}
                        {donation.items?.length > 2 && '...'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        ₹{donation.totalEstimatedValue?.toLocaleString() || 0}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        icon={getStatusIcon(donation.status)}
                        label={donation.status}
                        color={statusColors[donation.status] || 'default'}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {new Date(donation.createdAt).toLocaleDateString()}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <Tooltip title="View Details">
                          <IconButton 
                            size="small" 
                            onClick={() => openDetails(donation)}
                          >
                            <Visibility />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Update Status">
                          <IconButton 
                            size="small" 
                            onClick={() => openStatusUpdate(donation)}
                          >
                            <Edit />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {/* Details Dialog */}
        <Dialog open={detailsOpen} onClose={() => setDetailsOpen(false)} maxWidth="md" fullWidth>
          <DialogTitle>
            Material Donation Details
          </DialogTitle>
          <DialogContent>
            {selectedDonation && (
              <Grid container spacing={3}>
                {/* Donor Info */}
                <Grid item xs={12} md={6}>
                  <Typography variant="h6" gutterBottom>Donor Information</Typography>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">Name</Typography>
                    <Typography variant="body1">
                      {getDonorName(selectedDonation)}
                    </Typography>
                  </Box>
                  {!selectedDonation.anonymous && (
                    <Box sx={{ mb: 2 }}>
                      <Typography variant="body2" color="text.secondary">Email</Typography>
                      <Typography variant="body1">
                        {selectedDonation.donor?.user?.email || 'Not provided'}
                      </Typography>
                    </Box>
                  )}
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">Message</Typography>
                    <Typography variant="body1">
                      {selectedDonation.message || 'No message provided'}
                    </Typography>
                  </Box>
                </Grid>

                {/* Logistics Info */}
                <Grid item xs={12} md={6}>
                  <Typography variant="h6" gutterBottom>Logistics</Typography>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">Method</Typography>
                    <Typography variant="body1">{selectedDonation.logistics?.method}</Typography>
                  </Box>
                  {selectedDonation.logistics?.pickupAddress && (
                    <Box sx={{ mb: 2 }}>
                      <Typography variant="body2" color="text.secondary">Pickup Address</Typography>
                      <Typography variant="body1">
                        {[
                          selectedDonation.logistics.pickupAddress.street,
                          selectedDonation.logistics.pickupAddress.city,
                          selectedDonation.logistics.pickupAddress.state,
                          selectedDonation.logistics.pickupAddress.zipCode
                        ].filter(Boolean).join(', ')}
                      </Typography>
                    </Box>
                  )}
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">Preferred Date</Typography>
                    <Typography variant="body1">
                      {selectedDonation.logistics?.preferredDate 
                        ? new Date(selectedDonation.logistics.preferredDate).toLocaleDateString()
                        : 'Flexible'
                      }
                    </Typography>
                  </Box>
                </Grid>

                {/* Items */}
                <Grid item xs={12}>
                  <Typography variant="h6" gutterBottom>Items</Typography>
                  <TableContainer component={Paper} variant="outlined">
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Item</TableCell>
                          <TableCell>Quantity</TableCell>
                          <TableCell>Condition</TableCell>
                          <TableCell>Value</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {selectedDonation.items?.map((item, index) => (
                          <TableRow key={index}>
                            <TableCell>{item.name}</TableCell>
                            <TableCell>{item.quantity} {item.unit}</TableCell>
                            <TableCell>
                              <Chip label={item.condition} size="small" variant="outlined" />
                            </TableCell>
                            <TableCell>₹{item.estimatedValue?.toLocaleString() || 0}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Grid>
              </Grid>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDetailsOpen(false)}>Close</Button>
          </DialogActions>
        </Dialog>

        {/* Status Update Dialog */}
        <Dialog open={statusUpdateOpen} onClose={() => setStatusUpdateOpen(false)}>
          <DialogTitle>Update Donation Status</DialogTitle>
          <DialogContent>
            <Box sx={{ mt: 2 }}>
              <FormControl fullWidth sx={{ mb: 3 }}>
                <InputLabel>Status</InputLabel>
                <Select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  label="Status"
                >
                  <MenuItem value="pending">Pending</MenuItem>
                  <MenuItem value="confirmed">Confirmed</MenuItem>
                  <MenuItem value="scheduled">Scheduled</MenuItem>
                  <MenuItem value="in-transit">In Transit</MenuItem>
                  <MenuItem value="delivered">Delivered</MenuItem>
                  <MenuItem value="cancelled">Cancelled</MenuItem>
                  <MenuItem value="rejected">Rejected</MenuItem>
                </Select>
              </FormControl>
              <TextField
                fullWidth
                label="Note (Optional)"
                multiline
                rows={3}
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder="Add a note about this status change..."
              />
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setStatusUpdateOpen(false)}>Cancel</Button>
            <Button onClick={handleStatusUpdate} variant="contained">
              Update Status
            </Button>
          </DialogActions>
        </Dialog>
      </motion.div>
    </Container>
  );
};

export default MaterialDonations;
