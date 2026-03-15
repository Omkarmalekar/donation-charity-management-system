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
    LinearProgress,
} from '@mui/material';
import {
    Search,
    Campaign as CampaignIcon,
    Favorite,
    Info,
    TrendingUp,
    Schedule,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

const BrowseCampaigns = () => {
    const navigate = useNavigate();
    const [campaigns, setCampaigns] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All');

    const categories = [
        'All', 'Education', 'Healthcare', 'Environment', 'Poverty Alleviation',
        'Human Rights', 'Animal Welfare', 'Disaster Relief', 'Arts & Culture',
        'Technology', 'Sports', 'Women Empowerment', 'Child Welfare',
        'Elderly Care', 'Mental Health', 'Food Security', 'Clean Water'
    ];

    const fetchCampaigns = useCallback(async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams({
                page: page.toString(),
                limit: '9',
                status: 'active'
            });

            if (selectedCategory !== 'All') {
                params.append('category', selectedCategory);
            }

            if (searchTerm) {
                params.append('search', searchTerm);
            }

            const response = await api.get(`/donor/campaigns?${params.toString()}`);
            setCampaigns(response.data.campaigns);
            setTotalPages(response.data.pagination.pages);
            setError(null);
        } catch (err) {
            console.error('Error fetching campaigns:', err);
            setError('Failed to load campaigns');
        } finally {
            setLoading(false);
        }
    }, [page, selectedCategory, searchTerm]);

    useEffect(() => {
        fetchCampaigns();
    }, [fetchCampaigns]);

    const calculateProgress = (raised, target) => {
        return Math.min(Math.round((raised / target) * 100), 100);
    };

    return (
        <Container maxWidth="xl" sx={{ py: 4 }}>
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
            >
                <Box sx={{ mb: 4 }}>
                    <Typography variant="h4" sx={{ fontWeight: 800, mb: 1, background: 'linear-gradient(45deg, #1976d2, #64b5f6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                        Active Campaigns 📣
                    </Typography>
                    <Typography variant="body1" color="text.secondary">
                        Support targeted initiatives and help NGOs reach their specific goals
                    </Typography>
                </Box>

                <Card sx={{ mb: 4, borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
                    <CardContent>
                        <Grid container spacing={2}>
                            <Grid item xs={12} md={6}>
                                <TextField
                                    fullWidth
                                    placeholder="Search campaigns by title or description..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    onKeyPress={(e) => e.key === 'Enter' && setPage(1)}
                                    InputProps={{
                                        startAdornment: <InputAdornment position="start"><Search /></InputAdornment>,
                                    }}
                                />
                            </Grid>
                            <Grid item xs={12} md={4}>
                                <FormControl fullWidth>
                                    <InputLabel>Category</InputLabel>
                                    <Select
                                        value={selectedCategory}
                                        label="Category"
                                        onChange={(e) => { setSelectedCategory(e.target.value); setPage(1); }}
                                    >
                                        {categories.map((cat) => <MenuItem key={cat} value={cat}>{cat}</MenuItem>)}
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item xs={12} md={2}>
                                <Button fullWidth variant="contained" onClick={() => setPage(1)} sx={{ height: '56px', borderRadius: '12px' }}>
                                    Filter
                                </Button>
                            </Grid>
                        </Grid>
                    </CardContent>
                </Card>

                {loading ? (
                    <Box display="flex" justifyContent="center" py={10}><CircularProgress /></Box>
                ) : error ? (
                    <Alert severity="error">{error}</Alert>
                ) : campaigns.length === 0 ? (
                    <Box textAlign="center" py={10}>
                        <Typography variant="h6" color="text.secondary">No active campaigns found matching your criteria.</Typography>
                    </Box>
                ) : (
                    <>
                        <Grid container spacing={3}>
                            {campaigns.map((campaign, idx) => (
                                <Grid item xs={12} sm={6} md={4} key={campaign._id}>
                                    <Card
                                        component={motion.div}
                                        whileHover={{ y: -5 }}
                                        sx={{ height: '100%', borderRadius: '20px', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,0.08)' }}
                                    >
                                        <Box sx={{ position: 'relative', height: '200px', bgcolor: 'grey.100' }}>
                                            <Box
                                                component="img"
                                                src={campaign.images?.[0]?.url || 'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&q=80&w=800'}
                                                sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                            />
                                            <Chip
                                                label={campaign.category}
                                                size="small"
                                                sx={{ position: 'absolute', top: 16, right: 16, bgcolor: 'rgba(255,255,255,0.9)', fontWeight: 700 }}
                                            />
                                        </Box>
                                        <CardContent sx={{ flexGrow: 1, p: 3 }}>
                                            <Typography variant="h6" sx={{ fontWeight: 700, mb: 1, minHeight: '60px', color: 'text.primary' }}>
                                                {campaign.title}
                                            </Typography>
                                            <Box display="flex" alignItems="center" gap={1} mb={2}>
                                                <Avatar sx={{ width: 24, height: 24, fontSize: '0.75rem' }}>{campaign.ngo?.organizationName?.[0]}</Avatar>
                                                <Typography variant="body2" color="text.secondary" fontWeight={500}>
                                                    {campaign.ngo?.organizationName}
                                                </Typography>
                                            </Box>

                                            <Box mb={2}>
                                                <Box display="flex" justifyContent="space-between" mb={1}>
                                                    <Typography variant="body2" color="text.secondary">Progress</Typography>
                                                    <Typography variant="body2" fontWeight={700}>
                                                        {calculateProgress(campaign.raisedAmount, campaign.targetAmount)}%
                                                    </Typography>
                                                </Box>
                                                <LinearProgress
                                                    variant="determinate"
                                                    value={calculateProgress(campaign.raisedAmount, campaign.targetAmount)}
                                                    sx={{ height: 8, borderRadius: 4, bgcolor: 'grey.200' }}
                                                />
                                            </Box>

                                            <Grid container spacing={1} sx={{ mb: 3 }}>
                                                <Grid item xs={6}>
                                                    <Typography variant="caption" color="text.secondary">Raised</Typography>
                                                    <Typography variant="body1" fontWeight={700}>₹{campaign.raisedAmount.toLocaleString()}</Typography>
                                                </Grid>
                                                <Grid item xs={6} textAlign="right">
                                                    <Typography variant="caption" color="text.secondary">Goal</Typography>
                                                    <Typography variant="body1" fontWeight={700}>₹{campaign.targetAmount.toLocaleString()}</Typography>
                                                </Grid>
                                            </Grid>

                                            <Box display="flex" gap={1}>
                                                <Button
                                                    fullWidth
                                                    variant="outlined"
                                                    sx={{ borderRadius: '10px' }}
                                                    onClick={() => navigate(`/donor/ngos/${campaign.ngo?._id}`)}
                                                >
                                                    View NGO
                                                </Button>
                                                <Button
                                                    fullWidth
                                                    variant="contained"
                                                    startIcon={<Favorite />}
                                                    sx={{ borderRadius: '10px' }}
                                                    onClick={() => navigate(`/donor/donate/${campaign.ngo?._id}?campaign=${campaign._id}`)}
                                                >
                                                    Donate
                                                </Button>
                                            </Box>
                                        </CardContent>
                                    </Card>
                                </Grid>
                            ))}
                        </Grid>
                        <Box display="flex" justifyContent="center" mt={6}>
                            <Pagination count={totalPages} page={page} onChange={(e, v) => setPage(v)} color="primary" size="large" />
                        </Box>
                    </>
                )}
            </motion.div>
        </Container>
    );
};

export default BrowseCampaigns;
