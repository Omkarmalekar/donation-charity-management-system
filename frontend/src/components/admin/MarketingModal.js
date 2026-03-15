import React, { useState } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    TextField,
    FormControlLabel,
    Switch,
    Box,
    Typography,
    Alert,
    CircularProgress
} from '@mui/material';
import { Send } from '@mui/icons-material';
import api from '../../services/api';

const MarketingModal = ({ open, onClose }) => {
    const [formData, setFormData] = useState({
        subject: '',
        title: '',
        content: '',
        callToAction: false,
        ctaText: 'Visit Platform',
        ctaLink: '/'
    });
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState(null);

    const handleChange = (e) => {
        const { name, value, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: name === 'callToAction' ? checked : value
        }));
    };

    const handleSubmit = async () => {
        try {
            setLoading(true);
            setStatus(null);
            const response = await api.post('/admin/marketing/send', formData);
            setStatus({
                type: 'success',
                message: `Campaign complete! Sent to ${response.data.stats.success} donors.`
            });
            // Optionally reset form
            // setFormData({ ... });
        } catch (err) {
            console.error('Marketing campaign error:', err);
            setStatus({
                type: 'error',
                message: err.response?.data?.message || 'Failed to send marketing campaign.'
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onClose={loading ? null : onClose} maxWidth="sm" fullWidth>
            <DialogTitle sx={{
                background: 'linear-gradient(45deg, #1a237e, #4a148c)',
                color: 'white',
                fontWeight: 600
            }}>
                🚀 Create Marketing Campaign
            </DialogTitle>
            <DialogContent sx={{ mt: 2 }}>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                    This will send a mass email to all active donors on the platform. Use it for major updates or donation drives.
                </Typography>

                {status && (
                    <Alert severity={status.type} sx={{ mb: 3 }}>
                        {status.message}
                    </Alert>
                )}

                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <TextField
                        fullWidth
                        label="Email Subject Line"
                        name="subject"
                        value={formData.subject}
                        onChange={handleChange}
                        placeholder="e.g. 🌟 Urgent: Help us reach our goal!"
                        disabled={loading}
                    />
                    <TextField
                        fullWidth
                        label="Header Title"
                        name="title"
                        value={formData.title}
                        onChange={handleChange}
                        placeholder="e.g. Special Update for our Community"
                        disabled={loading}
                    />
                    <TextField
                        fullWidth
                        multiline
                        rows={6}
                        label="Message Content"
                        name="content"
                        value={formData.content}
                        onChange={handleChange}
                        placeholder="Write your marketing message here..."
                        disabled={loading}
                    />

                    <Box sx={{ p: 2, bgcolor: '#f5f5f5', borderRadius: 2 }}>
                        <FormControlLabel
                            control={
                                <Switch
                                    checked={formData.callToAction}
                                    onChange={handleChange}
                                    name="callToAction"
                                    color="secondary"
                                />
                            }
                            label="Include Call to Action Button"
                            disabled={loading}
                        />

                        {formData.callToAction && (
                            <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
                                <TextField
                                    fullWidth
                                    label="Button Text"
                                    name="ctaText"
                                    value={formData.ctaText}
                                    onChange={handleChange}
                                    size="small"
                                    disabled={loading}
                                />
                                <TextField
                                    fullWidth
                                    label="Target Link (Path)"
                                    name="ctaLink"
                                    value={formData.ctaLink}
                                    onChange={handleChange}
                                    size="small"
                                    disabled={loading}
                                />
                            </Box>
                        )}
                    </Box>
                </Box>
            </DialogContent>
            <DialogActions sx={{ p: 3, borderTop: '1px solid #eee' }}>
                <Button onClick={onClose} disabled={loading}>Cancel</Button>
                <Button
                    variant="contained"
                    startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <Send />}
                    onClick={handleSubmit}
                    disabled={loading || !formData.title || !formData.content}
                    sx={{
                        borderRadius: '10px',
                        background: 'linear-gradient(45deg, #4a148c, #7b1fa2)',
                        minWidth: '120px'
                    }}
                >
                    {loading ? 'Sending...' : 'Send Campaign'}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default MarketingModal;
