import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Grid,
  TextField,
  Button,
  Chip,
  Avatar,
  InputAdornment,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Pagination,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
} from '@mui/material';
import {
  Search,
  Verified,
  Favorite,
  Info,
  Close,
  LocationOn,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import DonationForm from '../../components/common/DonationForm';
import VerificationBadge from '../../components/common/VerificationBadge';

const BrowseNGOs = () => {
  const navigate = useNavigate();
  const [ngos, setNgos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [locationFilter, setLocationFilter] = useState('');
  
  // Donation modal
  const [donationModalOpen, setDonationModalOpen] = useState(false);
  const [selectedNGO, setSelectedNGO] = useState(null);

  const categories = [
    'All',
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

  const fetchNGOs = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '12',
      });

      if (selectedCategory && selectedCategory !== 'All') {
        params.append('category', selectedCategory);
      }

      if (verifiedOnly) {
        params.append('verified', 'true');
      }

      if (searchTerm) {
        params.append('search', searchTerm);
      }

      if (locationFilter) {
        params.append('location', locationFilter);
      }

      const response = await api.get(`/donor/ngos?${params.toString()}`);
      setNgos(response.data.ngos);
      setTotalPages(response.data.pagination.pages);
      setError(null);
    } catch (err) {
      console.error('Error fetching NGOs:', err);
      setError('Failed to load NGOs');
    } finally {
      setLoading(false);
    }
  }, [page, selectedCategory, verifiedOnly, searchTerm, locationFilter]);

  useEffect(() => {
    fetchNGOs();
  }, [fetchNGOs]);

  const handleSearch = () => {
    setPage(1);
    fetchNGOs();
  };

  const handleCategoryChange = (category) => {
    setSelectedCategory(category);
    setPage(1);
  };

  const handlePageChange = (event, value) => {
    setPage(value);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDonateClick = (ngo) => {
    console.log('🎯 Donate button clicked for NGO:', ngo);
    console.log('🆔 NGO ID from click:', ngo?._id);
    console.log('🔍 NGO object keys:', ngo ? Object.keys(ngo) : 'NGO is null');
    setSelectedNGO(ngo);
    setDonationModalOpen(true);
  };

  const handleCloseDonationModal = () => {
    setDonationModalOpen(false);
    setSelectedNGO(null);
  };

  const handleDonationSuccess = () => {
    console.log('Donation successful!');
    setDonationModalOpen(false);
    setSelectedNGO(null);
  };

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Header */}
        <Box sx={{ mb: 4 }}>
          <Typography variant="h4" sx={{ fontWeight: 600, mb: 1 }}>
            Discover NGOs 🔍
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Browse and connect with verified NGOs making a difference
          </Typography>
        </Box>

        {/* Filters */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  placeholder="Search NGOs..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search />
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>
              <Grid item xs={12} md={2.5}>
                <FormControl fullWidth>
                  <InputLabel>Category</InputLabel>
                  <Select
                    value={selectedCategory}
                    label="Category"
                    onChange={(e) => handleCategoryChange(e.target.value)}
                  >
                    {categories.map((cat) => (
                      <MenuItem key={cat} value={cat}>
                        {cat}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={2.5}>
                <TextField
                  fullWidth
                  placeholder="Filter by location..."
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <LocationOn />
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>
              <Grid item xs={12} md={1.5}>
                <Button
                  fullWidth
                  variant={verifiedOnly ? 'contained' : 'outlined'}
                  startIcon={<Verified />}
                  onClick={() => setVerifiedOnly(!verifiedOnly)}
                >
                  Verified
                </Button>
              </Grid>
              <Grid item xs={12} md={1.5}>
                <Button
                  fullWidth
                  variant="contained"
                  onClick={handleSearch}
                >
                  Search
                </Button>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {/* NGOs Grid */}
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress />
          </Box>
        ) : ngos.length === 0 ? (
          <Card>
            <Box sx={{ p: 8, textAlign: 'center' }}>
              <Typography variant="h6" color="text.secondary" sx={{ mb: 2 }}>
                No NGOs found
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Try adjusting your search filters
              </Typography>
            </Box>
          </Card>
        ) : (
          <>
            <Grid container spacing={3}>
              {ngos.map((ngo, index) => (
                <Grid item xs={12} sm={6} md={4} key={ngo._id}>
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: index * 0.05 }}
                  >
                    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                      <CardContent sx={{ flexGrow: 1 }}>
                        {/* Header */}
                        <Box sx={{ display: 'flex', alignItems: 'flex-start', mb: 2 }}>
                          <Avatar
                            src={ngo.images?.logo?.url}
                            sx={{ width: 56, height: 56, mr: 2, bgcolor: 'primary.main' }}
                          >
                            {ngo.organizationName?.charAt(0)}
                          </Avatar>
                          <Box sx={{ flexGrow: 1 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                              <Typography variant="h6" sx={{ fontWeight: 600, fontSize: '1rem' }}>
                                {ngo.organizationName}
                              </Typography>
                              <VerificationBadge 
                                status={ngo.verification?.status || 'pending'}
                                size="small"
                                showLabel={false}
                              />
                            </Box>
                            <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                              {ngo.categories?.slice(0, 2).map((cat) => (
                                <Chip key={cat} label={cat} size="small" />
                              ))}
                            </Box>
                          </Box>
                        </Box>

                        {/* Description */}
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{
                            mb: 2,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            display: '-webkit-box',
                            WebkitLineClamp: 3,
                            WebkitBoxOrient: 'vertical',
                          }}
                        >
                          {ngo.description}
                        </Typography>

                        {/* Stats */}
                        <Box
                          sx={{
                            display: 'flex',
                            justifyContent: 'space-around',
                            mb: 2,
                            py: 2,
                            borderTop: 1,
                            borderBottom: 1,
                            borderColor: 'divider',
                          }}
                        >
                          <Box sx={{ textAlign: 'center' }}>
                            <Typography variant="h6" sx={{ fontWeight: 600, fontSize: '1rem' }}>
                              {ngo.rating?.overall?.toFixed(1) || '0.0'}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Rating
                            </Typography>
                          </Box>
                          <Box sx={{ textAlign: 'center' }}>
                            <Typography variant="h6" sx={{ fontWeight: 600, fontSize: '1rem' }}>
                              {ngo.analytics?.impactMetrics?.beneficiariesReached?.toLocaleString() || '0'}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Lives Impacted
                            </Typography>
                          </Box>
                        </Box>

                        {/* Actions */}
                        <Box sx={{ display: 'flex', gap: 1 }}>
                          <Button
                            fullWidth
                            variant="outlined"
                            size="small"
                            startIcon={<Info />}
                            onClick={() => navigate(`/donor/ngos/${ngo._id}`)}
                          >
                            View
                          </Button>
                          <Button
                            fullWidth
                            variant="contained"
                            size="small"
                            startIcon={<Favorite />}
                            onClick={() => handleDonateClick(ngo)}
                          >
                            Donate
                          </Button>
                        </Box>
                      </CardContent>
                    </Card>
                  </motion.div>
                </Grid>
              ))}
            </Grid>

            {/* Pagination */}
            {totalPages > 1 && (
              <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
                <Pagination
                  count={totalPages}
                  page={page}
                  onChange={handlePageChange}
                  color="primary"
                  size="large"
                />
              </Box>
            )}
          </>
        )}
      </motion.div>

      {/* Donation Modal */}
      <Dialog
        open={donationModalOpen}
        onClose={handleCloseDonationModal}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6">
              Make a Donation to {selectedNGO?.organizationName}
            </Typography>
            <IconButton onClick={handleCloseDonationModal}>
              <Close />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent>
          {selectedNGO && (
            <DonationForm
              ngo={selectedNGO}
              onSuccess={handleDonationSuccess}
            />
          )}
        </DialogContent>
      </Dialog>
    </Container>
  );
};

export default BrowseNGOs;
