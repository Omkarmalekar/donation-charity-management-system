import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Grid,
  Card,
  CardContent,
  CardMedia,
  Typography,
  Button,
  TextField,
  InputAdornment,
  Chip,
  Avatar,
  Rating,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Pagination,
} from '@mui/material';
import {
  Search,
  LocationOn,
  Verified,
  TrendingUp,
  Favorite,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import VerificationBadge from '../components/common/VerificationBadge';

// Mock NGO data as fallback (moved outside component to prevent re-creation)
const mockNGOData = [
    {
      id: 1,
      name: 'Education for All Foundation',
      description: 'Providing quality education to underprivileged children worldwide.',
      categories: ['Education', 'Child Welfare'],
      location: 'New York, USA',
      rating: 4.8,
      totalDonations: 125000,
      beneficiaries: 2500,
      verified: true,
      image: '/images/ngo-education.jpg',
      impactScore: 95,
    },
    {
      id: 2,
      name: 'Clean Water Initiative',
      description: 'Bringing clean and safe drinking water to rural communities.',
      categories: ['Environment', 'Health'],
      location: 'California, USA',
      rating: 4.7,
      totalDonations: 98000,
      beneficiaries: 1800,
      verified: true,
      image: '/images/ngo-water.jpg',
      impactScore: 92,
    },
    {
      id: 3,
      name: 'Healthcare Heroes',
      description: 'Providing medical care and supplies to underserved communities.',
      categories: ['Healthcare', 'Emergency Relief'],
      location: 'Texas, USA',
      rating: 4.9,
      totalDonations: 156000,
      beneficiaries: 3200,
      verified: true,
      image: '/images/ngo-health.jpg',
      impactScore: 97,
    },
    {
      id: 4,
      name: 'Green Earth Project',
      description: 'Fighting climate change through reforestation and conservation.',
      categories: ['Environment', 'Climate'],
      location: 'Oregon, USA',
      rating: 4.6,
      totalDonations: 87000,
      beneficiaries: 1500,
      verified: true,
      image: '/images/ngo-environment.jpg',
      impactScore: 89,
    },
  ];

const NGODirectory = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [category, setCategory] = useState('');
  const [location, setLocation] = useState('');
  const [page, setPage] = useState(1);

  const [ngos, setNgos] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch real NGO data
  useEffect(() => {
    const fetchNGOs = async () => {
      try {
        setLoading(true);
        const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
        const response = await fetch(`${apiUrl}/public/ngos?search=${searchTerm}&category=${category}&location=${location}&page=${page}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        if (response.ok) {
          const data = await response.json();
          setNgos(data.ngos || []);
        } else {
          // Fallback to mock data if API fails
          setNgos(mockNGOData);
        }
      } catch (error) {
        console.error('🚨 Error fetching NGOs:', error);
        // Fallback to mock data
        setNgos(mockNGOData);
      } finally {
        setLoading(false);
      }
    };

    fetchNGOs();
  }, [searchTerm, category, location, page]);

  const categories = [
    'Education',
    'Healthcare',
    'Environment',
    'Poverty Alleviation',
    'Human Rights',
    'Animal Welfare',
    'Disaster Relief',
    'Child Welfare',
  ];

  const handlePageChange = (event, value) => {
    setPage(value);
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Box sx={{ mb: 4, textAlign: 'center' }}>
          <Typography
            variant="h3"
            sx={{
              fontFamily: 'Poppins',
              fontWeight: 700,
              mb: 2,
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Discover NGOs
          </Typography>
          <Typography variant="h6" color="text.secondary" sx={{ mb: 4 }}>
            Find verified organizations making a real difference in the world
          </Typography>
        </Box>
      </motion.div>

      {/* Search and Filters */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
      >
        <Card sx={{ mb: 4 }}>
          <CardContent>
            <Grid container spacing={3} alignItems="center">
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  placeholder="Search NGOs..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search />
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>
              
              <Grid item xs={12} md={3}>
                <FormControl fullWidth>
                  <InputLabel>Category</InputLabel>
                  <Select
                    value={category}
                    label="Category"
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    <MenuItem value="">All Categories</MenuItem>
                    {categories.map((cat) => (
                      <MenuItem key={cat} value={cat}>
                        {cat}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth
                  placeholder="Location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <LocationOn />
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>
              
              <Grid item xs={12} md={2}>
                <Button
                  fullWidth
                  variant="contained"
                  sx={{
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    '&:hover': {
                      background: 'linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%)',
                    },
                  }}
                >
                  Search
                </Button>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      </motion.div>

      {/* Loading State */}
      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
          <Typography variant="h6">Loading NGOs...</Typography>
        </Box>
      )}

      {/* NGO Grid */}
      <Grid container spacing={3}>
        {!loading && ngos.length === 0 && (
          <Grid item xs={12}>
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Typography variant="h6" color="text.secondary">
                No NGOs found. Check the browser console for debugging information.
              </Typography>
            </Box>
          </Grid>
        )}
        
        {ngos.map((ngo, index) => (
          <Grid item xs={12} md={6} lg={4} key={ngo.id}>
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
            >
              <Card
                sx={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    transform: 'translateY(-8px)',
                    boxShadow: '0 12px 24px rgba(0,0,0,0.15)',
                  },
                }}
              >
                <CardMedia
                  component="div"
                  sx={{
                    height: 200,
                    background: `linear-gradient(135deg, ${
                      index % 2 === 0 ? '#667eea' : '#764ba2'
                    } 0%, ${index % 2 === 0 ? '#764ba2' : '#667eea'} 100%)`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    position: 'relative',
                  }}
                >
                  <Avatar
                    sx={{
                      width: 80,
                      height: 80,
                      fontSize: '2rem',
                      fontWeight: 700,
                    }}
                  >
                    {ngo.name.split(' ').map(word => word[0]).join('').slice(0, 2)}
                  </Avatar>
                  
                  <Box sx={{ position: 'absolute', top: 16, right: 16 }}>
                    <VerificationBadge 
                      status={ngo.verificationStatus || (ngo.verified ? 'verified' : 'pending')}
                      size="small"
                      sx={{
                        backgroundColor: 'rgba(255, 255, 255, 0.95)',
                        backdropFilter: 'blur(4px)',
                      }}
                    />
                  </Box>
                </CardMedia>

                <CardContent sx={{ flexGrow: 1, p: 3 }}>
                  <Typography
                    variant="h6"
                    sx={{ fontWeight: 600, mb: 1, lineHeight: 1.3 }}
                  >
                    {ngo.name}
                  </Typography>

                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mb: 2, lineHeight: 1.5 }}
                  >
                    {ngo.description}
                  </Typography>

                  <Box sx={{ mb: 2 }}>
                    {ngo.categories.map((cat) => (
                      <Chip
                        key={cat}
                        label={cat}
                        size="small"
                        variant="outlined"
                        sx={{ mr: 0.5, mb: 0.5 }}
                      />
                    ))}
                  </Box>

                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <LocationOn sx={{ fontSize: 16, mr: 0.5, color: 'text.secondary' }} />
                    <Typography variant="body2" color="text.secondary">
                      {ngo.location}
                    </Typography>
                  </Box>

                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <Rating value={ngo.rating} readOnly size="small" precision={0.1} />
                    <Typography variant="body2" sx={{ ml: 1 }}>
                      {ngo.rating} ({Math.floor(Math.random() * 100) + 50} reviews)
                    </Typography>
                  </Box>

                  <Grid container spacing={2} sx={{ mb: 2 }}>
                    <Grid item xs={6}>
                      <Box textAlign="center">
                        <Typography variant="h6" color="primary" sx={{ fontWeight: 700 }}>
                          ₹{(ngo.totalDonations / 1000).toFixed(0)}K
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Total Raised
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box textAlign="center">
                        <Typography variant="h6" color="success.main" sx={{ fontWeight: 700 }}>
                          {ngo.beneficiaries.toLocaleString()}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Lives Impacted
                        </Typography>
                      </Box>
                    </Grid>
                  </Grid>

                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                    <TrendingUp sx={{ fontSize: 16, mr: 0.5, color: 'success.main' }} />
                    <Typography variant="body2" color="success.main" sx={{ fontWeight: 600 }}>
                      Impact Score: {ngo.impactScore}%
                    </Typography>
                  </Box>
                </CardContent>

                <Box sx={{ p: 2, pt: 0 }}>
                  <Grid container spacing={1}>
                    <Grid item xs={6}>
                      <Button
                        fullWidth
                        variant="outlined"
                        size="small"
                      >
                        Learn More
                      </Button>
                    </Grid>
                    <Grid item xs={6}>
                      <Button
                        fullWidth
                        variant="contained"
                        size="small"
                        startIcon={<Favorite />}
                        sx={{
                          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                          '&:hover': {
                            background: 'linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%)',
                          },
                        }}
                      >
                        Donate
                      </Button>
                    </Grid>
                  </Grid>
                </Box>
              </Card>
            </motion.div>
          </Grid>
        ))}
      </Grid>

      {/* Pagination */}
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
        <Pagination
          count={10}
          page={page}
          onChange={handlePageChange}
          color="primary"
          size="large"
        />
      </Box>
    </Container>
  );
};

export default NGODirectory;
