import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Grid,
  Chip,
  Button,
  Avatar,
  Divider,
  LinearProgress,
  Tab,
  Tabs,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  CircularProgress,
} from '@mui/material';
import {
  Verified,
  LocationOn,
  Phone,
  Email,
  Language,
  Message as MessageIcon,
  Campaign as CampaignIcon,
  TrendingUp,
  People,
  Favorite,
  ArrowBack,
  Image as ImageIcon,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import VerificationBadge from '../../components/common/VerificationBadge';
import ReviewForm from '../../components/common/ReviewForm';
import ReviewsList from '../../components/common/ReviewsList';

const NGOProfile = () => {
  const { ngoId } = useParams();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [ngoData, setNgoData] = useState(null);
  const [activeTab, setActiveTab] = useState(0);
  const [messageDialogOpen, setMessageDialogOpen] = useState(false);
  const [messageContent, setMessageContent] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [messageSuccess, setMessageSuccess] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [hasReviewed, setHasReviewed] = useState(false);

  const fetchNGODetails = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get(`/donor/ngos/${ngoId}`);
      setNgoData(response.data);
    } catch (err) {
      console.error('Error fetching NGO details:', err);
      setError(err.response?.data?.message || 'Failed to load NGO information');
    } finally {
      setLoading(false);
    }
  }, [ngoId]);

  useEffect(() => {
    fetchNGODetails();
  }, [fetchNGODetails]);

  const handleSendMessage = async () => {
    if (!messageContent.trim()) return;

    try {
      setSendingMessage(true);
      await api.post('/messages/send', {
        recipientId: ngoId,
        recipientType: 'ngo',
        content: messageContent,
        category: 'general'
      });
      
      setMessageSuccess(true);
      setMessageContent('');
      
      setTimeout(() => {
        setMessageDialogOpen(false);
        setMessageSuccess(false);
      }, 2000);
    } catch (err) {
      console.error('Error sending message:', err);
      alert('Failed to send message. Please try again.');
    } finally {
      setSendingMessage(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !ngoData) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Alert severity="error">{error || 'NGO not found'}</Alert>
        <Button startIcon={<ArrowBack />} onClick={() => navigate(-1)} sx={{ mt: 2 }}>
          Go Back
        </Button>
      </Container>
    );
  }

  const { ngo, campaigns, stats } = ngoData;

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Button
          startIcon={<ArrowBack />}
          onClick={() => navigate(-1)}
          sx={{ mb: 3 }}
        >
          Back
        </Button>

        {/* Cover Image */}
        {ngo.images?.coverImage?.url && (
          <Card sx={{ mb: 3, overflow: 'hidden' }}>
            <Box
              component="img"
              src={ngo.images.coverImage.url}
              alt="Cover"
              sx={{
                width: '100%',
                height: 300,
                objectFit: 'cover',
              }}
            />
          </Card>
        )}

        {/* NGO Header */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Grid container spacing={3} alignItems="center">
              <Grid item xs={12} md={2}>
                <Avatar
                  src={ngo.images?.logo?.url}
                  sx={{ width: 100, height: 100, bgcolor: 'primary.main' }}
                >
                  {!ngo.images?.logo?.url && ngo.organizationName?.charAt(0)}
                </Avatar>
              </Grid>
              <Grid item xs={12} md={7}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  <Typography variant="h4" sx={{ fontWeight: 600 }}>
                    {ngo.organizationName}
                  </Typography>
                  <VerificationBadge 
                    status={ngo.verification?.status || 'pending'}
                    size="medium"
                  />
                </Box>
                <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
                  {ngo.mission}
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  {ngo.categories?.map((cat) => (
                    <Chip key={cat} label={cat} size="small" />
                  ))}
                </Box>
              </Grid>
              <Grid item xs={12} md={3}>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  <Button
                    variant="contained"
                    fullWidth
                    startIcon={<Favorite />}
                    onClick={() => navigate(`/donor/donate/${ngoId}`)}
                  >
                    Donate Now
                  </Button>
                  <Button
                    variant="outlined"
                    fullWidth
                    startIcon={<MessageIcon />}
                    onClick={() => setMessageDialogOpen(true)}
                  >
                    Send Message
                  </Button>
                </Box>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Stats Cards */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={4}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <TrendingUp sx={{ fontSize: 40, color: 'success.main' }} />
                  <Box>
                    <Typography variant="h5" sx={{ fontWeight: 600 }}>
                      ₹{stats.totalDonations?.toLocaleString() || 0}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Total Raised
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={4}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <People sx={{ fontSize: 40, color: 'primary.main' }} />
                  <Box>
                    <Typography variant="h5" sx={{ fontWeight: 600 }}>
                      {stats.donorCount || 0}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Donors
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={4}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <CampaignIcon sx={{ fontSize: 40, color: 'warning.main' }} />
                  <Box>
                    <Typography variant="h5" sx={{ fontWeight: 600 }}>
                      {campaigns?.length || 0}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Active Campaigns
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Tabs */}
        <Card>
          <Tabs value={activeTab} onChange={(e, v) => setActiveTab(v)} sx={{ borderBottom: 1, borderColor: 'divider' }}>
            <Tab label="About" />
            <Tab label="Campaigns" />
            <Tab label="Impact" />
            <Tab label="Reviews" />
            <Tab label="Contact" />
            {ngo.images?.gallery && ngo.images.gallery.length > 0 && (
              <Tab label="Photos" />
            )}
          </Tabs>

          <CardContent>
            {/* About Tab */}
            {activeTab === 0 && (
              <Box>
                <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                  About {ngo.organizationName}
                </Typography>
                <Typography variant="body1" sx={{ mb: 3 }}>
                  {ngo.description}
                </Typography>
                <Divider sx={{ my: 3 }} />
                <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                  Mission
                </Typography>
                <Typography variant="body1" sx={{ mb: 3 }}>
                  {ngo.mission}
                </Typography>
                {ngo.vision && (
                  <>
                    <Divider sx={{ my: 3 }} />
                    <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                      Vision
                    </Typography>
                    <Typography variant="body1">
                      {ngo.vision}
                    </Typography>
                  </>
                )}
              </Box>
            )}

            {/* Campaigns Tab */}
            {activeTab === 1 && (
              <Box>
                {campaigns && campaigns.length > 0 ? (
                  <Grid container spacing={3}>
                    {campaigns.map((campaign) => (
                      <Grid item xs={12} key={campaign._id}>
                        <Card variant="outlined">
                          <CardContent>
                            <Typography variant="h6" sx={{ mb: 1 }}>
                              {campaign.title}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                              {campaign.description}
                            </Typography>
                            <Box sx={{ mb: 1 }}>
                              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                                <Typography variant="body2">
                                  ₹{campaign.raisedAmount?.toLocaleString() || 0} raised
                                </Typography>
                                <Typography variant="body2">
                                  Goal: ₹{campaign.targetAmount?.toLocaleString()}
                                </Typography>
                              </Box>
                              <LinearProgress
                                variant="determinate"
                                value={Math.min((campaign.raisedAmount / campaign.targetAmount) * 100, 100)}
                                sx={{ height: 8, borderRadius: 4 }}
                              />
                            </Box>
                            <Button
                              size="small"
                              variant="contained"
                              onClick={() => navigate(`/donor/donate/${ngoId}?campaign=${campaign._id}`)}
                            >
                              Donate to Campaign
                            </Button>
                          </CardContent>
                        </Card>
                      </Grid>
                    ))}
                  </Grid>
                ) : (
                  <Alert severity="info">No active campaigns at the moment.</Alert>
                )}
              </Box>
            )}

            {/* Reviews Tab */}
            {activeTab === 3 && (
              <Box>
                <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    Donor Reviews
                  </Typography>
                  {!hasReviewed && (
                    <Button
                      variant="contained"
                      onClick={() => setShowReviewForm(true)}
                    >
                      Write a Review
                    </Button>
                  )}
                </Box>

                {showReviewForm && (
                  <Box sx={{ mb: 3 }}>
                    <ReviewForm
                      ngoId={ngoId}
                      onSuccess={() => {
                        setShowReviewForm(false);
                        setHasReviewed(true);
                      }}
                      onCancel={() => setShowReviewForm(false)}
                    />
                  </Box>
                )}

                <ReviewsList ngoId={ngoId} />
              </Box>
            )}

            {/* Impact Tab */}
            {activeTab === 2 && (
              <Box>
                <Grid container spacing={3}>
                  {ngo.analytics?.impactMetrics && (
                    <>
                      <Grid item xs={6} sm={3}>
                        <Card variant="outlined">
                          <CardContent sx={{ textAlign: 'center' }}>
                            <Typography variant="h4" color="primary" sx={{ fontWeight: 600 }}>
                              {ngo.analytics.impactMetrics.beneficiariesReached?.toLocaleString() || 0}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              Lives Impacted
                            </Typography>
                          </CardContent>
                        </Card>
                      </Grid>
                      <Grid item xs={6} sm={3}>
                        <Card variant="outlined">
                          <CardContent sx={{ textAlign: 'center' }}>
                            <Typography variant="h4" color="success.main" sx={{ fontWeight: 600 }}>
                              {ngo.analytics.impactMetrics.projectsCompleted || 0}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              Projects
                            </Typography>
                          </CardContent>
                        </Card>
                      </Grid>
                      <Grid item xs={6} sm={3}>
                        <Card variant="outlined">
                          <CardContent sx={{ textAlign: 'center' }}>
                            <Typography variant="h4" color="warning.main" sx={{ fontWeight: 600 }}>
                              {ngo.analytics.impactMetrics.communitiesServed || 0}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              Communities
                            </Typography>
                          </CardContent>
                        </Card>
                      </Grid>
                      <Grid item xs={6} sm={3}>
                        <Card variant="outlined">
                          <CardContent sx={{ textAlign: 'center' }}>
                            <Typography variant="h4" color="info.main" sx={{ fontWeight: 600 }}>
                              {ngo.analytics.impactMetrics.volunteersEngaged || 0}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              Volunteers
                            </Typography>
                          </CardContent>
                        </Card>
                      </Grid>
                    </>
                  )}
                </Grid>
              </Box>
            )}

            {/* Photos Tab */}
            {activeTab === 5 && ngo.images?.gallery && ngo.images.gallery.length > 0 && (
              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
                  <ImageIcon color="primary" />
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    Photo Gallery
                  </Typography>
                </Box>
                <Grid container spacing={2}>
                  {ngo.images.gallery.map((image, index) => (
                    <Grid item xs={12} sm={6} md={4} key={index}>
                      <Card variant="outlined">
                        <Box
                          component="img"
                          src={image.url}
                          alt={`Gallery ${index + 1}`}
                          sx={{
                            width: '100%',
                            height: 250,
                            objectFit: 'cover',
                            cursor: 'pointer',
                            transition: 'transform 0.2s',
                            '&:hover': {
                              transform: 'scale(1.05)',
                            },
                          }}
                          onClick={() => window.open(image.url, '_blank')}
                        />
                        {image.caption && (
                          <CardContent>
                            <Typography variant="body2" color="text.secondary">
                              {image.caption}
                            </Typography>
                          </CardContent>
                        )}
                      </Card>
                    </Grid>
                  ))}
                </Grid>
              </Box>
            )}

            {/* Contact Tab (adjusted index) */}
            {((activeTab === 4 && (!ngo.images?.gallery || ngo.images.gallery.length === 0)) ||
              (activeTab === 5 && ngo.images?.gallery && ngo.images.gallery.length > 0)) && (
              <Box>
                <Grid container spacing={3}>
                  {ngo.location && (
                    <Grid item xs={12}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <LocationOn color="action" />
                        <Box>
                          <Typography variant="body2" color="text.secondary">Address</Typography>
                          <Typography variant="body1">
                            {[ngo.location.address, ngo.location.city, ngo.location.state, ngo.location.country]
                              .filter(Boolean).join(', ')}
                          </Typography>
                        </Box>
                      </Box>
                    </Grid>
                  )}
                  {ngo.contact?.phone && (
                    <Grid item xs={12}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Phone color="action" />
                        <Box>
                          <Typography variant="body2" color="text.secondary">Phone</Typography>
                          <Typography variant="body1">{ngo.contact.phone}</Typography>
                        </Box>
                      </Box>
                    </Grid>
                  )}
                  {ngo.contact?.email && (
                    <Grid item xs={12}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Email color="action" />
                        <Box>
                          <Typography variant="body2" color="text.secondary">Email</Typography>
                          <Typography variant="body1">{ngo.contact.email}</Typography>
                        </Box>
                      </Box>
                    </Grid>
                  )}
                  {ngo.contact?.website && (
                    <Grid item xs={12}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Language color="action" />
                        <Box>
                          <Typography variant="body2" color="text.secondary">Website</Typography>
                          <Typography variant="body1">
                            <a href={ngo.contact.website} target="_blank" rel="noopener noreferrer">
                              {ngo.contact.website}
                            </a>
                          </Typography>
                        </Box>
                      </Box>
                    </Grid>
                  )}
                </Grid>
              </Box>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Message Dialog */}
      <Dialog open={messageDialogOpen} onClose={() => setMessageDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Send Message to {ngo.organizationName}</DialogTitle>
        <DialogContent>
          {messageSuccess ? (
            <Alert severity="success">Message sent successfully!</Alert>
          ) : (
            <TextField
              fullWidth
              multiline
              rows={6}
              placeholder="Type your message here..."
              value={messageContent}
              onChange={(e) => setMessageContent(e.target.value)}
              disabled={sendingMessage}
              sx={{ mt: 2 }}
            />
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setMessageDialogOpen(false)} disabled={sendingMessage}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleSendMessage}
            disabled={sendingMessage || !messageContent.trim() || messageSuccess}
          >
            {sendingMessage ? <CircularProgress size={24} /> : 'Send'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default NGOProfile;
