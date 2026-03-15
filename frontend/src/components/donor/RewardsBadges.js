import React from 'react';
import {
    Box,
    Card,
    CardContent,
    Typography,
    Grid,
    Avatar,
    LinearProgress,
    Tooltip,
    Chip
} from '@mui/material';
import {
    EmojiEvents,
    Star,
    Verified,
    WorkspacePremium,
    Download
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import api from '../../services/api';

const RewardsBadges = ({ donorData }) => {
    const { engagement = {}, donationHistory = {} } = donorData;
    const { badges = [], points = 0, level = 1 } = engagement;
    const { totalDonations = 0 } = donationHistory;

    const handleDownload = async (milestone) => {
        try {
            const response = await api.get(`/donor/certificates/${milestone}`, {
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `Certificate_${milestone.replace(/\s+/g, '_')}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (error) {
            console.error('Download failed:', error);
            alert('Failed to download certificate. Please try again later.');
        }
    };

    // Milestone logic for UI
    const nextMilestone = totalDonations < 3 ? 3 : (totalDonations < 10 ? 10 : 25);
    const progressToNext = (totalDonations / nextMilestone) * 100;

    return (
        <Card sx={{
            borderRadius: '20px',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            boxShadow: '0 10px 30px rgba(118, 75, 162, 0.3)',
            mb: 4,
            overflow: 'hidden'
        }}>
            <CardContent sx={{ p: 4 }}>
                <Grid container spacing={4} alignItems="center">
                    {/* Left: Level and Points */}
                    <Grid item xs={12} md={4}>
                        <Box sx={{ textAlign: 'center' }}>
                            <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                            >
                                <Avatar
                                    sx={{
                                        width: 100,
                                        height: 100,
                                        margin: '0 auto',
                                        bgcolor: 'rgba(255,255,255,0.2)',
                                        border: '4px solid white',
                                        fontSize: '2rem',
                                        fontWeight: 800
                                    }}
                                >
                                    Lvl {level}
                                </Avatar>
                            </motion.div>
                            <Typography variant="h5" sx={{ mt: 2, fontWeight: 700 }}>
                                {points} Points
                            </Typography>
                            <Typography variant="body2" sx={{ opacity: 0.8 }}>
                                Philanthropist Rank
                            </Typography>
                        </Box>
                    </Grid>

                    {/* Middle: Progress to next milestone */}
                    <Grid item xs={12} md={4}>
                        <Box>
                            <Box display="flex" justifyContent="space-between" mb={1} alignItems="flex-end">
                                <Typography variant="h6" fontWeight={600}>Next Milestone</Typography>
                                <Typography variant="body2">{totalDonations}/{nextMilestone} Donations</Typography>
                            </Box>
                            <LinearProgress
                                variant="determinate"
                                value={Math.min(progressToNext, 100)}
                                sx={{
                                    height: 12,
                                    borderRadius: 6,
                                    bgcolor: 'rgba(255,255,255,0.2)',
                                    '& .MuiLinearProgress-bar': {
                                        background: 'linear-gradient(90deg, #ffd700, #ff8c00)'
                                    }
                                }}
                            />
                            <Typography variant="caption" sx={{ mt: 1, display: 'block', opacity: 0.9 }}>
                                {totalDonations < 3
                                    ? `Donate ${3 - totalDonations} more times to unlock your "Rising Philanthropist" Certificate!`
                                    : "Keep giving to reach the legendary tier!"
                                }
                            </Typography>
                        </Box>
                    </Grid>

                    {/* Right: Badges Earned */}
                    <Grid item xs={12} md={4}>
                        <Typography variant="h6" fontWeight={600} mb={2}>Badges Earned</Typography>
                        <Box display="flex" gap={1} flexWrap="wrap">
                            {badges.length > 0 ? (
                                badges.map((badge, idx) => (
                                    <Tooltip key={idx} title={`${badge.name}: ${badge.description}`}>
                                        <Box
                                            component={motion.div}
                                            whileHover={{ scale: 1.1, cursor: 'pointer' }}
                                            onClick={() => handleDownload(badge.name)}
                                            sx={{
                                                bgcolor: 'rgba(255,255,255,0.2)',
                                                p: 1.5,
                                                borderRadius: '12px',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                alignItems: 'center',
                                                minWidth: '80px',
                                                backdropFilter: 'blur(5px)',
                                                border: '1px solid rgba(255,255,255,0.3)',
                                                position: 'relative'
                                            }}
                                        >
                                            <Typography variant="h4" sx={{ mb: 0.5 }}>{badge.icon}</Typography>
                                            <Typography variant="caption" sx={{ fontWeight: 600, fontSize: '0.65rem', textAlign: 'center' }}>
                                                {badge.name}
                                            </Typography>
                                            <Download sx={{
                                                fontSize: '0.8rem',
                                                position: 'absolute',
                                                top: 5,
                                                right: 5,
                                                opacity: 0.7
                                            }} />
                                        </Box>
                                    </Tooltip>
                                ))
                            ) : (
                                <Box sx={{ opacity: 0.6, fontStyle: 'italic' }}>
                                    <Typography variant="body2">Complete 3 donations to earn your first certificate & badge.</Typography>
                                </Box>
                            )}
                        </Box>
                    </Grid>
                </Grid>
            </CardContent>

            {/* Subtle background decoration */}
            <Box sx={{
                position: 'absolute',
                bottom: -20,
                right: -20,
                opacity: 0.1,
                transform: 'rotate(-15deg)'
            }}>
                <WorkspacePremium sx={{ fontSize: '15rem' }} />
            </Box>
        </Card>
    );
};

export default RewardsBadges;
