import React, { useState, useEffect } from 'react';
import {
    Box,
    Typography,
    Chip,
    Avatar,
    Card,
    CardContent,
    useTheme,
    IconButton,
    Grid,
    Button
} from '@mui/material';
import {
    Campaign,
    NewReleases,
    ChevronLeft,
    ChevronRight,
    TrendingUp,
    Schedule
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import { useNavigate } from 'react-router-dom';

const CampaignNewsTicker = () => {
    const navigate = useNavigate();
    const [items, setItems] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [loading, setLoading] = useState(true);
    const theme = useTheme();

    useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await api.get('/donor/news-feed');
                const { campaigns, updates } = response.data;

                const combined = [
                    ...campaigns.map(c => ({
                        id: c._id,
                        type: 'campaign',
                        title: c.title,
                        subtitle: c.ngo?.organizationName,
                        category: c.category,
                        image: c.images?.[0]?.url,
                        ngoId: c.ngo?._id,
                        campaignId: c._id,
                        time: new Date(c.createdAt).toLocaleDateString()
                    })),
                    ...updates.map(u => ({
                        id: u._id,
                        type: 'news',
                        title: u.title,
                        subtitle: u.ngoName,
                        content: u.content,
                        image: u.image,
                        ngoId: u.ngoId,
                        campaignId: u.campaignId,
                        time: new Date(u.postedAt).toLocaleDateString()
                    }))
                ];

                // Seed with dummy data if database is empty
                if (combined.length === 0) {
                    setItems([
                        { id: 1, type: 'campaign', title: 'Winter Blanket Drive 2026', subtitle: 'Helping Hands NGO', category: 'General', time: 'Today' },
                        { id: 2, type: 'news', title: 'New School Supplies Reached Village X', subtitle: 'Education First', time: 'Yesterday' },
                        { id: 3, type: 'campaign', title: 'Clean Water Project: Phase 2', subtitle: 'Global Watch', category: 'Clean Water', time: '2 days ago' },
                        { id: 4, type: 'news', title: '1,000 Trees Planted in Amazon Region', subtitle: 'Green Earth', time: '3 days ago' }
                    ]);
                } else {
                    setItems(combined);
                }
            } catch (error) {
                console.error('Error fetching news feed:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    useEffect(() => {
        if (items.length > 0) {
            const timer = setInterval(() => {
                nextItem();
            }, 5000);
            return () => clearInterval(timer);
        }
    }, [items.length, currentIndex]);

    const nextItem = () => {
        setCurrentIndex((prev) => (prev + 1) % items.length);
    };

    const prevItem = () => {
        setCurrentIndex((prev) => (prev - 1 + items.length) % items.length);
    };

    if (loading || items.length === 0) return null;

    const currentItem = items[currentIndex];

    return (
        <Box sx={{ position: 'relative', mb: 4, mt: 2 }}>
            <AnimatePresence mode="wait">
                <motion.div
                    key={currentIndex}
                    initial={{ opacity: 0, x: 50, scale: 0.98 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: -50, scale: 0.98 }}
                    transition={{ duration: 0.6, ease: "anticipate" }}
                >
                    <Card
                        sx={{
                            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.05))',
                            backdropFilter: 'blur(10px)',
                            border: '1px solid rgba(255, 255, 255, 0.2)',
                            borderRadius: '24px',
                            position: 'relative',
                            overflow: 'hidden',
                            boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.15)',
                            minHeight: '120px'
                        }}
                    >
                        {/* Animated Background Pulse */}
                        <Box
                            component={motion.div}
                            animate={{
                                scale: [1, 1.1, 1],
                                opacity: [0.1, 0.2, 0.1]
                            }}
                            transition={{ duration: 4, repeat: Infinity }}
                            sx={{
                                position: 'absolute',
                                top: -20,
                                right: -20,
                                width: '150px',
                                height: '150px',
                                borderRadius: '50%',
                                bgcolor: currentItem.type === 'campaign' ? 'primary.main' : 'secondary.main',
                                filter: 'blur(40px)',
                                zIndex: 0
                            }}
                        />

                        <CardContent sx={{ position: 'relative', zIndex: 1, py: 2, px: 3, '&:last-child': { pb: 2 } }}>
                            <Grid container alignItems="center" spacing={2}>
                                <Grid item>
                                    <Avatar
                                        sx={{
                                            width: 56,
                                            height: 56,
                                            background: currentItem.type === 'campaign'
                                                ? 'linear-gradient(45deg, #2196F3, #21CBF3)'
                                                : 'linear-gradient(45deg, #FF9800, #F44336)',
                                            boxShadow: '0 4px 15px rgba(0,0,0,0.1)'
                                        }}
                                    >
                                        {currentItem.type === 'campaign' ? <Campaign /> : <NewReleases />}
                                    </Avatar>
                                </Grid>

                                <Grid item xs>
                                    <Box display="flex" alignItems="center" gap={1} mb={0.5}>
                                        <Chip
                                            size="small"
                                            label={currentItem.type.toUpperCase()}
                                            color={currentItem.type === 'campaign' ? "primary" : "secondary"}
                                            sx={{
                                                fontWeight: 700,
                                                fontSize: '0.65rem',
                                                height: '20px',
                                                background: currentItem.type === 'campaign'
                                                    ? 'rgba(33, 150, 243, 0.1)'
                                                    : 'rgba(255, 152, 0, 0.1)',
                                                color: currentItem.type === 'campaign' ? '#2196F3' : '#FF9800',
                                                border: 'none'
                                            }}
                                        />
                                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                            <Schedule sx={{ fontSize: 14 }} /> {currentItem.time}
                                        </Typography>
                                        {currentItem.category && (
                                            <Chip
                                                size="small"
                                                label={currentItem.category}
                                                variant="outlined"
                                                sx={{ height: '20px', fontSize: '0.65rem', borderColor: 'rgba(0,0,0,0.1)' }}
                                            />
                                        )}
                                    </Box>
                                    <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.2, color: 'text.primary' }}>
                                        {currentItem.title}
                                    </Typography>
                                    <Typography variant="body2" sx={{ fontWeight: 500, color: 'text.secondary' }}>
                                        By {currentItem.subtitle}
                                    </Typography>
                                </Grid>

                                <Grid item sx={{ display: { xs: 'none', sm: 'block' } }}>
                                    <Box sx={{ textAlign: 'right' }}>
                                        <Button
                                            variant="contained"
                                            size="small"
                                            onClick={() => {
                                                if (currentItem.ngoId) {
                                                    const path = currentItem.type === 'campaign'
                                                        ? `/donor/donate/${currentItem.ngoId}?campaign=${currentItem.campaignId}`
                                                        : `/donor/ngos/${currentItem.ngoId}`;
                                                    navigate(path);
                                                }
                                            }}
                                            sx={{
                                                borderRadius: '12px',
                                                textTransform: 'none',
                                                background: currentItem.type === 'campaign'
                                                    ? 'linear-gradient(45deg, #2196F3, #21CBF3)'
                                                    : 'linear-gradient(45deg, #444, #222)',
                                                boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                                                '&:hover': {
                                                    transform: 'translateY(-2px)',
                                                    boxShadow: '0 6px 20px rgba(0,0,0,0.2)'
                                                }
                                            }}
                                        >
                                            {currentItem.type === 'campaign' ? 'Donate Now' : 'Read More'}
                                        </Button>
                                    </Box>
                                </Grid>

                                <Grid item>
                                    <Box display="flex" flexDirection="column">
                                        <IconButton size="small" onClick={prevItem} sx={{ mb: 0.5, color: 'rgba(0,0,0,0.3)' }}>
                                            <ChevronLeft />
                                        </IconButton>
                                        <IconButton size="small" onClick={nextItem} sx={{ color: 'rgba(0,0,0,0.3)' }}>
                                            <ChevronRight />
                                        </IconButton>
                                    </Box>
                                </Grid>
                            </Grid>
                        </CardContent>

                        {/* Progress indicator */}
                        <Box
                            sx={{
                                position: 'absolute',
                                bottom: 0,
                                left: 0,
                                width: '100%',
                                height: '4px',
                                bgcolor: 'rgba(0,0,0,0.05)'
                            }}
                        >
                            <motion.div
                                key={`progress-${currentIndex}`}
                                initial={{ width: 0 }}
                                animate={{ width: '100%' }}
                                transition={{ duration: 5, ease: "linear" }}
                                style={{
                                    height: '100%',
                                    background: currentItem.type === 'campaign' ? '#2196F3' : '#FF9800'
                                }}
                            />
                        </Box>
                    </Card>
                </motion.div>
            </AnimatePresence>
        </Box>
    );
};

export default CampaignNewsTicker;
