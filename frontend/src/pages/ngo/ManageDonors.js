import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Button,
  CircularProgress,
  Alert,
  Chip,
  Avatar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  Divider,
  IconButton,
} from '@mui/material';
import { People, ArrowBack, Close, Email, Phone, Work, Business, TrendingUp, Person } from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

const ManageDonors = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [donors, setDonors] = useState([]);
  const [selectedDonor, setSelectedDonor] = useState(null);
  const [donorProfile, setDonorProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    fetchDonors();
  }, []);

  const fetchDonors = async () => {
    try {
      setLoading(true);
      console.log('👥 Fetching donors...');
      
      const response = await api.get('/ngo/donors');
      console.log('✅ Donors data:', response.data);
      
      // Log detailed donor information for debugging
      response.data.forEach((donor, index) => {
        console.log(`🔍 Donor ${index + 1}:`, {
          name: `${donor.donor?.profile?.firstName} ${donor.donor?.profile?.lastName}`,
          phone: donor.donor?.profile?.phone,
          email: donor.donor?.email,
          donorModelData: donor.donorModelData,
          totalDonated: donor.totalDonated
        });
      });
      
      // Filter out any donors where donor object or _id is null/undefined
      const validDonors = response.data.filter(d => d.donor && d.donor._id);
      console.log(`📊 Valid donors: ${validDonors.length} out of ${response.data.length}`);
      
      setDonors(validDonors);
      setError(null);
    } catch (err) {
      console.error('❌ Donors fetch error:', err);
      setError('Failed to load donors data');
    } finally {
      setLoading(false);
    }
  };


  const handleViewDonor = (donor) => {
    console.log('👁️ Viewing donor:', donor);
    
    setSelectedDonor(donor);
    setModalOpen(true);
    // No need to fetch profile since we already have the user data
    setDonorProfile(donor); // Use the existing donor data
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setSelectedDonor(null);
    setDonorProfile(null);
    setProfileError(null);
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

  if (error) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
        <Button variant="contained" onClick={fetchDonors}>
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

        <Box sx={{ mb: 4 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <People sx={{ fontSize: 40, color: 'primary.main' }} />
            <Typography variant="h4" sx={{ fontWeight: 600 }}>
              Manage Donors
            </Typography>
          </Box>
          <Typography variant="body1" color="text.secondary">
            View and manage your donor relationships.
          </Typography>
        </Box>

        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
              <Typography variant="h6">
                Total Donors: {donors.length}
              </Typography>
              <Button
                variant="outlined"
                onClick={fetchDonors}
                disabled={loading}
                sx={{ minWidth: 120 }}
              >
                {loading ? 'Refreshing...' : 'Refresh'}
              </Button>
            </Box>

            {donors.length === 0 ? (
              <Box textAlign="center" py={6}>
                <People sx={{ fontSize: 60, color: 'text.disabled', mb: 2 }} />
                <Typography variant="h6" color="text.secondary">
                  No donors yet
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Donors will appear here once they make their first donation
                </Typography>
              </Box>
            ) : (
              <TableContainer component={Paper} variant="outlined">
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Donor</TableCell>
                      <TableCell>Total Donated</TableCell>
                      <TableCell>First Donation</TableCell>
                      <TableCell>Last Donation</TableCell>
                      <TableCell>Relationship</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {donors.map((donor) => (
                      <TableRow 
                        key={donor._id}
                        onClick={() => handleViewDonor(donor)}
                        sx={{
                          cursor: 'pointer',
                          '&:hover': {
                            backgroundColor: 'action.hover',
                          },
                        }}
                      >
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                            <Avatar sx={{ bgcolor: 'primary.main' }}>
                              {donor.donor?.profile?.firstName?.charAt(0) || 'D'}
                            </Avatar>
                            <Box>
                              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                {`${donor.donor?.profile?.firstName || ''} ${donor.donor?.profile?.lastName || ''}`.trim() || 'Unknown Donor'}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                ID: {donor.donor?._id?.substring(0, 8)}
                              </Typography>
                            </Box>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: 600, color: 'success.main' }}>
                            ₹{donor.totalDonated?.toLocaleString() || 0}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">
                            {donor.firstDonation ? new Date(donor.firstDonation).toLocaleDateString() : '-'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">
                            {donor.lastDonation ? new Date(donor.lastDonation).toLocaleDateString() : '-'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={donor.relationship || 'one-time'}
                            size="small"
                            color={donor.relationship === 'recurring' ? 'primary' : 'default'}
                            variant="outlined"
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </CardContent>
        </Card>

        {/* Donor Profile Modal */}
        <Dialog 
          open={modalOpen} 
          onClose={handleCloseModal}
          maxWidth="md"
          fullWidth
        >
          <DialogTitle>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Avatar sx={{ bgcolor: 'primary.main', width: 48, height: 48 }}>
                  {selectedDonor?.donor?.profile?.firstName?.charAt(0) || 'D'}
                </Avatar>
                <Box>
                  <Typography variant="h6">
                    {`${selectedDonor?.donor?.profile?.firstName || ''} ${selectedDonor?.donor?.profile?.lastName || ''}`.trim() || 'Donor Profile'}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Donor since {selectedDonor?.firstDonation ? new Date(selectedDonor.firstDonation).toLocaleDateString() : '-'}
                  </Typography>
                </Box>
              </Box>
              <IconButton onClick={handleCloseModal}>
                <Close />
              </IconButton>
            </Box>
          </DialogTitle>
          
          <DialogContent dividers>
            {profileLoading ? (
              <Box display="flex" justifyContent="center" alignItems="center" py={4}>
                <CircularProgress />
              </Box>
            ) : profileError ? (
              <Alert severity="error">{profileError}</Alert>
            ) : donorProfile ? (
              <Box>
                {/* Relationship Summary */}
                <Box sx={{ mb: 3 }}>
                  <Typography variant="h6" gutterBottom>
                    Donation Summary
                  </Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={4}>
                      <Paper sx={{ p: 2, textAlign: 'center', bgcolor: 'success.light' }}>
                        <Typography variant="h5" sx={{ fontWeight: 600, color: 'success.dark' }}>
                          ₹{selectedDonor?.totalDonated?.toLocaleString() || 0}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Total Donated
                        </Typography>
                      </Paper>
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <Paper sx={{ p: 2, textAlign: 'center' }}>
                        <Typography variant="h5" sx={{ fontWeight: 600 }}>
                          -
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Total Donations
                        </Typography>
                      </Paper>
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <Paper sx={{ p: 2, textAlign: 'center' }}>
                        <Chip
                          label={selectedDonor?.relationship || 'one-time'}
                          color={selectedDonor?.relationship === 'recurring' ? 'primary' : 'default'}
                          sx={{ fontWeight: 600 }}
                        />
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                          Relationship
                        </Typography>
                      </Paper>
                    </Grid>
                  </Grid>
                </Box>

                <Divider sx={{ my: 3 }} />

                {/* Contact Information */}
                <Box sx={{ mb: 3 }}>
                  <Typography variant="h6" gutterBottom>
                    Contact Information
                  </Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                        <Email color="primary" fontSize="small" />
                        <Typography variant="body2" color="text.secondary">
                          Email
                        </Typography>
                      </Box>
                      <Typography variant="body1">
                        {donorProfile.donor?.email || 'Not provided'}
                      </Typography>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                        <Phone color="primary" fontSize="small" />
                        <Typography variant="body2" color="text.secondary">
                          Phone
                        </Typography>
                      </Box>
                      <Typography variant="body1">
                        {donorProfile.donor?.profile?.phone || 'Not provided'}
                      </Typography>
                    </Grid>
                  </Grid>
                </Box>

                <Divider sx={{ my: 3 }} />

                {/* Location Information */}
                {(donorProfile.donor?.profile?.location?.city || donorProfile.donor?.profile?.location?.state || donorProfile.donor?.profile?.location?.country) && (
                  <>
                    <Box sx={{ mb: 3 }}>
                      <Typography variant="h6" gutterBottom>
                        Location
                      </Typography>
                      <Grid container spacing={2}>
                        <Grid item xs={12}>
                          <Typography variant="body1">
                            {[
                              donorProfile.donor?.profile?.location?.city,
                              donorProfile.donor?.profile?.location?.state,
                              donorProfile.donor?.profile?.location?.country
                            ].filter(Boolean).join(', ') || 'Not provided'}
                          </Typography>
                        </Grid>
                      </Grid>
                    </Box>
                    <Divider sx={{ my: 3 }} />
                  </>
                )}

                {/* Professional Information */}
                {(donorProfile.donorModelData?.occupation || donorProfile.donorModelData?.employer || donorProfile.donorModelData?.donorType) && (
                  <>
                    <Box sx={{ mb: 3 }}>
                      <Typography variant="h6" gutterBottom>
                        Professional Information
                      </Typography>
                      <Grid container spacing={2}>
                        {donorProfile.donorModelData?.donorType && (
                          <Grid item xs={12} sm={6}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                              <Person color="primary" fontSize="small" />
                              <Typography variant="body2" color="text.secondary">
                                Donor Type
                              </Typography>
                            </Box>
                            <Typography variant="body1" sx={{ textTransform: 'capitalize' }}>
                              {donorProfile.donorModelData.donorType}
                            </Typography>
                          </Grid>
                        )}
                        {donorProfile.donorModelData?.occupation && (
                          <Grid item xs={12} sm={6}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                              <Work color="primary" fontSize="small" />
                              <Typography variant="body2" color="text.secondary">
                                Occupation
                              </Typography>
                            </Box>
                            <Typography variant="body1">
                              {donorProfile.donorModelData.occupation}
                            </Typography>
                          </Grid>
                        )}
                        {donorProfile.donorModelData?.employer && (
                          <Grid item xs={12} sm={6}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                              <Business color="primary" fontSize="small" />
                              <Typography variant="body2" color="text.secondary">
                                Employer
                              </Typography>
                            </Box>
                            <Typography variant="body1">
                              {donorProfile.donorModelData.employer}
                            </Typography>
                          </Grid>
                        )}
                        {donorProfile.donorModelData?.incomeRange && (
                          <Grid item xs={12} sm={6}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                              <TrendingUp color="primary" fontSize="small" />
                              <Typography variant="body2" color="text.secondary">
                                Income Range
                              </Typography>
                            </Box>
                            <Typography variant="body1">
                              {donorProfile.donorModelData.incomeRange}
                            </Typography>
                          </Grid>
                        )}
                        {donorProfile.donorModelData?.organizationName && (
                          <Grid item xs={12} sm={6}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                              <Business color="primary" fontSize="small" />
                              <Typography variant="body2" color="text.secondary">
                                Organization
                              </Typography>
                            </Box>
                            <Typography variant="body1">
                              {donorProfile.donorModelData.organizationName}
                            </Typography>
                          </Grid>
                        )}
                      </Grid>
                    </Box>
                    <Divider sx={{ my: 3 }} />
                  </>
                )}

                {/* Communication Preferences */}
                {donorProfile.donorModelData?.preferences && (
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="h6" gutterBottom>
                      Communication Preferences
                    </Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                      {donorProfile.donorModelData.preferences.newsletter !== false && (
                        <Chip label="Newsletter" size="small" color="primary" variant="outlined" />
                      )}
                      {donorProfile.donorModelData.preferences.updates && (
                        <Chip label="Updates" size="small" color="primary" variant="outlined" />
                      )}
                      {donorProfile.donorModelData.preferences.events && (
                        <Chip label="Events" size="small" color="primary" variant="outlined" />
                      )}
                      {(!donorProfile.donorModelData.preferences.newsletter && !donorProfile.donorModelData.preferences.updates && !donorProfile.donorModelData.preferences.events) && (
                        <Typography variant="body2" color="text.secondary">
                          No communication preferences set
                        </Typography>
                      )}
                    </Box>
                  </Box>
                )}
              </Box>
            ) : null}
          </DialogContent>
          
          <DialogActions>
            <Button onClick={handleCloseModal}>Close</Button>
          </DialogActions>
        </Dialog>
      </motion.div>
    </Container>
  );
};

export default ManageDonors;
