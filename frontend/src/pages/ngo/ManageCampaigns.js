import React, { useState, useEffect } from 'react';
import {
    Box,
    Container,
    Typography,
    Card,
    CardContent,
    Grid,
    Button,
    Chip,
    IconButton,
    CircularProgress,
    Tooltip,
    LinearProgress
} from '@mui/material';
import {
    Edit,
    Visibility,
    Add,
    Campaign as CampaignIcon,
    Update
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

const ManageCampaigns = () => {
    const navigate = useNavigate();
    const [campaigns, setCampaigns] = useState([]);
    const [loading, setLoading] = useState(true);
    // eslint-disable-next-line no-unused-vars
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchNGOData();
    }, []);

    const fetchNGOData = async () => {
        try {
            setLoading(true);
            // Use the dedicated NGO campaigns endpoint
            const response = await api.get('/ngo/campaigns');
            setCampaigns(response.data || []);
        } catch (err) {
            console.error('Error fetching campaigns:', err);
            setError('Failed to load your campaigns');
        } finally {
            setLoading(false);
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'active': return 'success';
            case 'completed': return 'info';
            case 'paused': return 'warning';
            case 'cancelled': return 'error';
            default: return 'default';
        }
    };

    if (loading) return <Box display="flex" justifyContent="center" py={10}><CircularProgress /></Box>;

    return (
        <Container maxWidth="lg" sx={{ py: 4 }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
                <Typography variant="h4" sx={{ fontWeight: 700 }}>My Campaigns 📣</Typography>
                <Button
                    variant="contained"
                    startIcon={<Add />}
                    onClick={() => navigate('/ngo/campaigns/create')}
                >
                    New Campaign
                </Button>
            </Box>

            {campaigns.length === 0 ? (
                <Card sx={{ p: 5, textAlign: 'center' }}>
                    <CampaignIcon sx={{ fontSize: 60, color: 'grey.300', mb: 2 }} />
                    <Typography variant="h6" color="text.secondary">No campaigns created yet.</Typography>
                    <Button sx={{ mt: 2 }} onClick={() => navigate('/ngo/campaigns/create')}>Start Your First Campaign</Button>
                </Card>
            ) : (
                <Grid container spacing={3}>
                    {campaigns.map((campaign) => (
                        <Grid item xs={12} key={campaign._id}>
                            <Card variant="outlined" sx={{ borderRadius: '16px' }}>
                                <CardContent>
                                    <Grid container spacing={2} alignItems="center">
                                        <Grid item xs={12} md={4}>
                                            <Typography variant="h6" fontWeight={700}>{campaign.title}</Typography>
                                            <Box display="flex" gap={1} mt={1}>
                                                <Chip label={campaign.status} size="small" color={getStatusColor(campaign.status)} />
                                                <Chip label={campaign.category} size="small" variant="outlined" />
                                            </Box>
                                        </Grid>
                                        <Grid item xs={12} md={4}>
                                            <Box mb={1}>
                                                <Typography variant="body2" color="text.secondary">Funding Progress</Typography>
                                                <LinearProgress
                                                    variant="determinate"
                                                    value={campaign.targetAmount > 0 ? Math.min((campaign.raisedAmount / campaign.targetAmount) * 100, 100) : 0}
                                                    sx={{ mt: 1, height: 8, borderRadius: 4 }}
                                                />
                                            </Box>
                                            <Typography variant="body2" fontWeight={600}>
                                                ₹{campaign.raisedAmount.toLocaleString()} / ₹{campaign.targetAmount.toLocaleString()}
                                            </Typography>
                                        </Grid>
                                        <Grid item xs={12} md={4}>
                                            <Box display="flex" justifyContent="flex-end" gap={1}>
                                                <Tooltip title="View publicly">
                                                    <IconButton color="primary"><Visibility /></IconButton>
                                                </Tooltip>
                                                <Tooltip title="Edit Campaign">
                                                    <IconButton color="info"><Edit /></IconButton>
                                                </Tooltip>
                                                <Tooltip title="Post Update">
                                                    <IconButton color="success"><Update /></IconButton>
                                                </Tooltip>
                                            </Box>
                                        </Grid>
                                    </Grid>
                                </CardContent>
                            </Card>
                        </Grid>
                    ))}
                </Grid>
            )}
        </Container>
    );
};

export default ManageCampaigns;
