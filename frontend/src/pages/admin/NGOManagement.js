import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  Button,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Avatar,
  Tooltip,
  Alert,
  CircularProgress,
  Tabs,
  Tab,
  Badge,
  Menu,
  MenuItem as MenuItemComponent,
  Grid,
  Divider
} from '@mui/material';
import {
  Business,
  Verified,
  Edit,
  Delete,
  Block,
  CheckCircle,
  MoreVert,
  Visibility,
  Email,
  Phone,
  LocationOn,
  ArrowBack,
  Refresh,
  Search,
  Warning,
  AttachMoney,
  People,
  Campaign,
  Description,
  CloudDownload
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

const NGOManagement = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [ngos, setNgos] = useState([]);
  const [filteredNgos, setFilteredNgos] = useState([]);
  const [selectedTab, setSelectedTab] = useState(0);
  const [selectedNgo, setSelectedNgo] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [verificationOpen, setVerificationOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [actionMenuAnchor, setActionMenuAnchor] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [verificationAction, setVerificationAction] = useState('');
  const [verificationNote, setVerificationNote] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [ngoDetails, setNgoDetails] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const ngoTabs = [
    { label: 'All NGOs', value: 'all', count: 0 },
    { label: 'Verified', value: 'verified', count: 0 },
    { label: 'Pending', value: 'pending', count: 0 },
    { label: 'Rejected', value: 'rejected', count: 0 },
    { label: 'Blocked', value: 'blocked', count: 0 }
  ];

  const statusColors = {
    verified: 'success',
    pending: 'warning',
    rejected: 'error',
    blocked: 'error',
    active: 'success'
  };

  useEffect(() => {
    fetchNgos();
  }, []);

  useEffect(() => {
    filterNgos();
  }, [ngos, selectedTab, searchTerm]);

  const fetchNgos = async () => {
    try {
      setLoading(true);
      const response = await api.get('/admin/ngos');
      setNgos(response.data.ngos || []);
      setError(null);
    } catch (err) {
      console.error('Error fetching NGOs:', err);
      setError('Failed to load NGOs');
    } finally {
      setLoading(false);
    }
  };

  const filterNgos = () => {
    let filtered = ngos;
    
    // Filter by verification status
    const tabValue = ngoTabs[selectedTab].value;
    if (tabValue !== 'all') {
      if (tabValue === 'blocked') {
        filtered = filtered.filter(ngo => ngo.user?.isBlocked);
      } else {
        filtered = filtered.filter(ngo => ngo.verification?.status === tabValue);
      }
    }
    
    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(ngo => 
        ngo.organizationName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ngo.user?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ngo.description?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    setFilteredNgos(filtered);
    
    // Update counts
    ngoTabs.forEach(tab => {
      if (tab.value === 'all') {
        tab.count = ngos.length;
      } else if (tab.value === 'blocked') {
        tab.count = ngos.filter(ngo => ngo.user?.isBlocked).length;
      } else {
        tab.count = ngos.filter(ngo => ngo.verification?.status === tab.value).length;
      }
    });
  };

  const handleNgoAction = async (action, ngoId, data = {}) => {
    try {
      let response;
      switch (action) {
        case 'verify':
          response = await api.put(`/admin/ngos/${ngoId}/verify`, data);
          break;
        case 'reject':
          response = await api.put(`/admin/ngos/${ngoId}/reject`, data);
          break;
        case 'block':
          response = await api.put(`/admin/ngos/${ngoId}/block`);
          break;
        case 'unblock':
          response = await api.put(`/admin/ngos/${ngoId}/unblock`);
          break;
        case 'delete':
          response = await api.delete(`/admin/ngos/${ngoId}`);
          break;
        default:
          return;
      }
      
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
      await fetchNgos();
      
      // Close dialogs
      setVerificationOpen(false);
      setDeleteOpen(false);
      setActionMenuAnchor(null);
      
    } catch (err) {
      console.error(`Error ${action} NGO:`, err);
      setError(`Failed to ${action} NGO`);
    }
  };

  const fetchNgoDetails = async (ngoId) => {
    try {
      setLoadingDetails(true);
      const response = await api.get(`/admin/ngos/${ngoId}`);
      setNgoDetails(response.data.ngo);
    } catch (err) {
      console.error('Error fetching NGO details:', err);
      setError('Failed to load NGO details');
    } finally {
      setLoadingDetails(false);
    }
  };

  const openActionMenu = (event, ngo) => {
    setSelectedNgo(ngo);
    setActionMenuAnchor(event.currentTarget);
  };

  const closeActionMenu = () => {
    setActionMenuAnchor(null);
    setSelectedNgo(null);
  };

  const openVerificationDialog = (action) => {
    setVerificationAction(action);
    setVerificationOpen(true);
    setActionMenuAnchor(null); // Close menu but keep selectedNgo
  };

  const handleVerificationSubmit = () => {
    if (!selectedNgo) {
      console.error('No NGO selected');
      return;
    }
    handleNgoAction(verificationAction, selectedNgo._id, {
      note: verificationNote
    });
    setVerificationNote('');
    setSelectedNgo(null); // Clear after submission
  };

  const getVerificationStatus = (ngo) => {
    if (ngo.user?.isBlocked) return 'blocked';
    return ngo.verification?.status || 'pending';
  };

  if (loading) {
    return (
      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Header */}
        <Box sx={{ mb: 4 }}>
          <Button
            startIcon={<ArrowBack />}
            onClick={() => navigate('/admin/dashboard')}
            sx={{ mb: 2 }}
          >
            Back to Dashboard
          </Button>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 600, mb: 1 }}>
                NGO Management
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Manage NGO registrations, verifications, and status
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField
                size="small"
                placeholder="Search NGOs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} />
                }}
              />
              <Button
                variant="outlined"
                startIcon={<Refresh />}
                onClick={fetchNgos}
              >
                Refresh
              </Button>
            </Box>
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
            NGO action completed successfully!
          </Alert>
        )}

        {/* NGO Status Tabs */}
        <Card sx={{ mb: 3 }}>
          <Tabs
            value={selectedTab}
            onChange={(e, newValue) => setSelectedTab(newValue)}
            variant="scrollable"
            scrollButtons="auto"
          >
            {ngoTabs.map((tab, index) => (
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

        {/* NGOs Table */}
        <Card>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Organization</TableCell>
                  <TableCell>Contact</TableCell>
                  <TableCell>Verification</TableCell>
                  <TableCell>Registered</TableCell>
                  <TableCell>Stats</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredNgos.map((ngo) => (
                  <TableRow key={ngo._id} hover>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Avatar sx={{ width: 40, height: 40 }}>
                          <Business />
                        </Avatar>
                        <Box>
                          <Typography variant="body2" fontWeight="medium">
                            {ngo.organizationName || 'Unnamed Organization'}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {ngo.categories?.slice(0, 2).join(', ')}
                            {ngo.categories?.length > 2 && '...'}
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Box>
                        <Typography variant="body2">
                          {ngo.user?.email}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {ngo.contact?.phone || 'No phone'}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip 
                        label={getVerificationStatus(ngo)} 
                        size="small"
                        color={statusColors[getVerificationStatus(ngo)]}
                        icon={getVerificationStatus(ngo) === 'verified' ? <Verified /> : 
                              getVerificationStatus(ngo) === 'pending' ? <Warning /> : undefined}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {new Date(ngo.createdAt).toLocaleDateString()}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <Tooltip title="Total Donations">
                          <Chip 
                            icon={<AttachMoney />} 
                            label={`₹${ngo.analytics?.totalDonations?.toLocaleString() || 0}`}
                            size="small"
                            variant="outlined"
                          />
                        </Tooltip>
                        <Tooltip title="Donors">
                          <Chip 
                            icon={<People />} 
                            label={ngo.analytics?.totalDonors || 0}
                            size="small"
                            variant="outlined"
                          />
                        </Tooltip>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <IconButton
                        size="small"
                        onClick={(e) => openActionMenu(e, ngo)}
                      >
                        <MoreVert />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>

        {/* Action Menu */}
        <Menu
          anchorEl={actionMenuAnchor}
          open={Boolean(actionMenuAnchor)}
          onClose={closeActionMenu}
        >
          <MenuItemComponent onClick={() => {
            if (selectedNgo) {
              fetchNgoDetails(selectedNgo._id);
              setDetailsOpen(true);
            }
            closeActionMenu();
          }}>
            <Visibility sx={{ mr: 1 }} /> View Details
          </MenuItemComponent>
          
          {selectedNgo && selectedNgo.verification?.status === 'pending' && (
            <>
              <MenuItemComponent onClick={() => openVerificationDialog('verify')}>
                <CheckCircle sx={{ mr: 1 }} /> Verify NGO
              </MenuItemComponent>
              <MenuItemComponent onClick={() => openVerificationDialog('reject')}>
                <Block sx={{ mr: 1 }} /> Reject NGO
              </MenuItemComponent>
            </>
          )}
          
          {selectedNgo && !selectedNgo.user?.isBlocked ? (
            <MenuItemComponent onClick={() => handleNgoAction('block', selectedNgo._id)}>
              <Block sx={{ mr: 1 }} /> Block NGO
            </MenuItemComponent>
          ) : (
            <MenuItemComponent onClick={() => handleNgoAction('unblock', selectedNgo._id)}>
              <CheckCircle sx={{ mr: 1 }} /> Unblock NGO
            </MenuItemComponent>
          )}
          
          <MenuItemComponent 
            onClick={() => {
              setDeleteOpen(true);
              setActionMenuAnchor(null); // Close menu but keep selectedNgo
            }}
            sx={{ color: 'error.main' }}
          >
            <Delete sx={{ mr: 1 }} /> Delete NGO
          </MenuItemComponent>
        </Menu>

        {/* NGO Details Dialog */}
        <Dialog open={detailsOpen} onClose={() => {
          setDetailsOpen(false);
          setNgoDetails(null);
        }} maxWidth="lg" fullWidth>
          <DialogTitle>NGO Details</DialogTitle>
          <DialogContent>
            {loadingDetails ? (
              <Box display="flex" justifyContent="center" p={4}>
                <CircularProgress />
              </Box>
            ) : ngoDetails && (
              <Grid container spacing={3} sx={{ pt: 2 }}>
                <Grid item xs={12} md={6}>
                  <Typography variant="h6" gutterBottom>Organization Information</Typography>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">Name</Typography>
                    <Typography variant="body1">{ngoDetails.organizationName}</Typography>
                  </Box>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">Description</Typography>
                    <Typography variant="body1">{ngoDetails.description || 'Not provided'}</Typography>
                  </Box>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">Mission</Typography>
                    <Typography variant="body1">{ngoDetails.mission || 'Not provided'}</Typography>
                  </Box>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">Categories</Typography>
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1 }}>
                      {ngoDetails.categories?.map((category, index) => (
                        <Chip key={index} label={category} size="small" />
                      ))}
                    </Box>
                  </Box>
                </Grid>
                
                <Grid item xs={12} md={6}>
                  <Typography variant="h6" gutterBottom>Contact & Location</Typography>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">Email</Typography>
                    <Typography variant="body1">{ngoDetails.user?.email}</Typography>
                  </Box>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">Phone</Typography>
                    <Typography variant="body1">{ngoDetails.contact?.phone || 'Not provided'}</Typography>
                  </Box>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">Website</Typography>
                    <Typography variant="body1">{ngoDetails.contact?.website || 'Not provided'}</Typography>
                  </Box>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">Address</Typography>
                    <Typography variant="body1">
                      {ngoDetails.location ? 
                        `${ngoDetails.location.address || ''}, ${ngoDetails.location.city || ''}, ${ngoDetails.location.state || ''}, ${ngoDetails.location.country || ''}`.replace(/^,\s*|,\s*$/g, '') || 'Not provided'
                        : 'Not provided'
                      }
                    </Typography>
                  </Box>
                </Grid>

                <Grid item xs={12}>
                  <Divider sx={{ my: 2 }} />
                  <Typography variant="h6" gutterBottom>Verification Status</Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                    <Chip 
                      label={ngoDetails.verification?.status || 'pending'} 
                      color={statusColors[ngoDetails.verification?.status || 'pending']}
                    />
                    <Typography variant="body2" color="text.secondary">
                      {ngoDetails.verification?.verifiedAt ? 
                        `Verified on ${new Date(ngoDetails.verification.verifiedAt).toLocaleDateString()}` :
                        'Not verified'
                      }
                    </Typography>
                  </Box>
                  {ngoDetails.verification?.note && (
                    <Box sx={{ mb: 2 }}>
                      <Typography variant="body2" color="text.secondary">Verification Note</Typography>
                      <Typography variant="body1">{ngoDetails.verification.note}</Typography>
                    </Box>
                  )}
                </Grid>

                {/* Verification Documents Section */}
                <Grid item xs={12}>
                  <Divider sx={{ my: 2 }} />
                  <Typography variant="h6" gutterBottom>Verification Documents</Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={12} md={6}>
                      <Card variant="outlined" sx={{ p: 2 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                          <Description color="primary" />
                          <Typography variant="subtitle1" fontWeight="medium">NGO License/Registration</Typography>
                        </Box>
                        {ngoDetails.verification?.ngoLicense ? (
                          <Box>
                            <Typography variant="body2" color="text.secondary" gutterBottom>
                              Filename: {ngoDetails.verification.ngoLicense.filename}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" gutterBottom>
                              Uploaded: {new Date(ngoDetails.verification.ngoLicense.uploadedAt).toLocaleDateString()}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" gutterBottom>
                              Size: {(ngoDetails.verification.ngoLicense.size / 1024 / 1024).toFixed(2)} MB
                            </Typography>
                            <Button
                              variant="contained"
                              size="small"
                              startIcon={<CloudDownload />}
                              href={`http://localhost:5000${ngoDetails.verification.ngoLicense.filepath}`}
                              target="_blank"
                              sx={{ mt: 1 }}
                            >
                              View/Download Document
                            </Button>
                          </Box>
                        ) : (
                          <Alert severity="warning">No license document uploaded</Alert>
                        )}
                      </Card>
                    </Grid>
                    
                    <Grid item xs={12} md={6}>
                      <Card variant="outlined" sx={{ p: 2 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                          <Description color="primary" />
                          <Typography variant="subtitle1" fontWeight="medium">Representative's Aadhaar Card</Typography>
                        </Box>
                        {ngoDetails.verification?.aadhaarCard ? (
                          <Box>
                            <Typography variant="body2" color="text.secondary" gutterBottom>
                              Filename: {ngoDetails.verification.aadhaarCard.filename}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" gutterBottom>
                              Uploaded: {new Date(ngoDetails.verification.aadhaarCard.uploadedAt).toLocaleDateString()}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" gutterBottom>
                              Size: {(ngoDetails.verification.aadhaarCard.size / 1024 / 1024).toFixed(2)} MB
                            </Typography>
                            <Button
                              variant="contained"
                              size="small"
                              startIcon={<CloudDownload />}
                              href={`http://localhost:5000${ngoDetails.verification.aadhaarCard.filepath}`}
                              target="_blank"
                              sx={{ mt: 1 }}
                            >
                              View/Download Document
                            </Button>
                          </Box>
                        ) : (
                          <Alert severity="warning">No Aadhaar document uploaded</Alert>
                        )}
                      </Card>
                    </Grid>
                  </Grid>
                </Grid>

                <Grid item xs={12}>
                  <Divider sx={{ my: 2 }} />
                  <Typography variant="h6" gutterBottom>Analytics</Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={6} md={3}>
                      <Box sx={{ textAlign: 'center' }}>
                        <Typography variant="h4" color="primary">
                          ₹{ngoDetails.analytics?.totalDonations?.toLocaleString() || 0}
                        </Typography>
                        <Typography variant="caption">Total Donations</Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6} md={3}>
                      <Box sx={{ textAlign: 'center' }}>
                        <Typography variant="h4" color="success.main">
                          {ngoDetails.analytics?.totalDonors || 0}
                        </Typography>
                        <Typography variant="caption">Total Donors</Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6} md={3}>
                      <Box sx={{ textAlign: 'center' }}>
                        <Typography variant="h4" color="info.main">
                          {ngoDetails.analytics?.activeCampaigns || 0}
                        </Typography>
                        <Typography variant="caption">Active Campaigns</Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6} md={3}>
                      <Box sx={{ textAlign: 'center' }}>
                        <Typography variant="h4" color="warning.main">
                          {ngoDetails.rating?.overall || 0}/5
                        </Typography>
                        <Typography variant="caption">Rating</Typography>
                      </Box>
                    </Grid>
                  </Grid>
                </Grid>
              </Grid>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDetailsOpen(false)}>Close</Button>
          </DialogActions>
        </Dialog>

        {/* Verification Dialog */}
        <Dialog open={verificationOpen} onClose={() => setVerificationOpen(false)}>
          <DialogTitle>
            {verificationAction === 'verify' ? 'Verify NGO' : 'Reject NGO'}
          </DialogTitle>
          <DialogContent>
            <TextField
              fullWidth
              multiline
              rows={4}
              label="Note (Optional)"
              value={verificationNote}
              onChange={(e) => setVerificationNote(e.target.value)}
              placeholder={`Add a note about this ${verificationAction} action...`}
              sx={{ mt: 2 }}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setVerificationOpen(false)}>Cancel</Button>
            <Button 
              onClick={handleVerificationSubmit}
              color={verificationAction === 'verify' ? 'success' : 'error'}
              variant="contained"
            >
              {verificationAction === 'verify' ? 'Verify' : 'Reject'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteOpen} onClose={() => {
          setDeleteOpen(false);
          setSelectedNgo(null);
        }}>
          <DialogTitle>Delete NGO</DialogTitle>
          <DialogContent>
            <Typography>
              Are you sure you want to delete this NGO? This action cannot be undone and will remove all associated data.
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button 
              onClick={() => handleNgoAction('delete', selectedNgo?._id)}
              color="error"
              variant="contained"
            >
              Delete
            </Button>
          </DialogActions>
        </Dialog>
      </motion.div>
    </Container>
  );
};

export default NGOManagement;
