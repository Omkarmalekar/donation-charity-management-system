import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Rating,
  Avatar,
  Chip,
  Button,
  Grid,
  Divider,
  LinearProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Pagination,
  Alert,
  IconButton,
  Collapse
} from '@mui/material';
import {
  ThumbUp,
  ThumbDown,
  Verified,
  ExpandMore,
  ExpandLess,
  Sort,
  FilterList,
  Recommend,
  RecommendOutlined
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import api from '../../services/api';

const ReviewsList = ({ ngoId, onWriteReview }) => {
  const [reviews, setReviews] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [sortBy, setSortBy] = useState('createdAt');
  const [order, setOrder] = useState('desc');
  const [expandedReviews, setExpandedReviews] = useState(new Set());

  useEffect(() => {
    if (ngoId) {
      fetchReviews();
    }
  }, [ngoId, page, sortBy, order]);

  const fetchReviews = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/reviews/ngo/${ngoId}`, {
        params: { page, sortBy, order, limit: 5 }
      });
      
      setReviews(response.data.reviews);
      setStatistics(response.data.statistics);
      setTotalPages(response.data.pagination.pages);
      setError('');
    } catch (error) {
      console.error('Fetch reviews error:', error);
      setError('Failed to load reviews');
    } finally {
      setLoading(false);
    }
  };

  const handleHelpful = async (reviewId) => {
    try {
      await api.post(`/reviews/${reviewId}/helpful`);
      // Update the review in the list
      setReviews(prev => prev.map(review => 
        review._id === reviewId 
          ? { ...review, metadata: { ...review.metadata, helpfulVotes: review.metadata.helpfulVotes + 1 }}
          : review
      ));
    } catch (error) {
      console.error('Mark helpful error:', error);
    }
  };

  const toggleExpanded = (reviewId) => {
    setExpandedReviews(prev => {
      const newSet = new Set(prev);
      if (newSet.has(reviewId)) {
        newSet.delete(reviewId);
      } else {
        newSet.add(reviewId);
      }
      return newSet;
    });
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getDonorName = (review) => {
    if (review.metadata.isAnonymous) {
      return 'Anonymous Donor';
    }
    return review.donor?.profile?.firstName 
      ? `${review.donor.profile.firstName} ${review.donor.profile.lastName || ''}`.trim()
      : review.donor?.name || 'Unknown Donor';
  };

  const RatingDistribution = () => {
    if (!statistics?.ratingDistribution) return null;

    const distribution = Array.from({ length: 5 }, (_, i) => {
      const rating = 5 - i;
      const data = statistics.ratingDistribution.find(d => d._id === rating);
      return {
        rating,
        count: data?.count || 0,
        percentage: statistics.totalReviews > 0 ? ((data?.count || 0) / statistics.totalReviews * 100) : 0
      };
    });

    return (
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
            Rating Overview
          </Typography>
          
          <Grid container spacing={3}>
            <Grid item xs={12} md={4}>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h2" sx={{ fontWeight: 700, color: 'primary.main' }}>
                  {statistics.averageRatings.overall.toFixed(1)}
                </Typography>
                <Rating value={statistics.averageRatings.overall} readOnly size="large" />
                <Typography variant="body2" color="text.secondary">
                  Based on {statistics.totalReviews} review{statistics.totalReviews !== 1 ? 's' : ''}
                </Typography>
              </Box>
            </Grid>
            
            <Grid item xs={12} md={8}>
              {distribution.map(({ rating, count, percentage }) => (
                <Box key={rating} sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                  <Typography variant="body2" sx={{ minWidth: 60 }}>
                    {rating} stars
                  </Typography>
                  <LinearProgress
                    variant="determinate"
                    value={percentage}
                    sx={{ flexGrow: 1, mx: 2, height: 8, borderRadius: 4 }}
                  />
                  <Typography variant="body2" sx={{ minWidth: 40 }}>
                    {count}
                  </Typography>
                </Box>
              ))}
            </Grid>
          </Grid>

          {/* Detailed Ratings */}
          <Divider sx={{ my: 3 }} />
          <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600 }}>
            Detailed Ratings
          </Typography>
          
          <Grid container spacing={2}>
            {[
              { key: 'transparency', label: 'Transparency', icon: '👁️' },
              { key: 'impact', label: 'Impact', icon: '🎯' },
              { key: 'efficiency', label: 'Efficiency', icon: '⚡' },
              { key: 'communication', label: 'Communication', icon: '💬' }
            ].map(({ key, label, icon }) => (
              <Grid item xs={6} md={3} key={key}>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="body2" sx={{ mb: 1 }}>
                    {icon} {label}
                  </Typography>
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    {statistics.averageRatings[key].toFixed(1)}
                  </Typography>
                  <Rating value={statistics.averageRatings[key]} readOnly size="small" />
                </Box>
              </Grid>
            ))}
          </Grid>
        </CardContent>
      </Card>
    );
  };

  if (loading && reviews.length === 0) {
    return (
      <Box sx={{ p: 3 }}>
        <LinearProgress />
        <Typography variant="body2" sx={{ mt: 2, textAlign: 'center' }}>
          Loading reviews...
        </Typography>
      </Box>
    );
  }

  return (
    <Box>
      {statistics && <RatingDistribution />}

      {/* Controls */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 600 }}>
          Reviews ({statistics?.totalReviews || 0})
        </Typography>
        
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel>Sort by</InputLabel>
            <Select
              value={sortBy}
              label="Sort by"
              onChange={(e) => setSortBy(e.target.value)}
            >
              <MenuItem value="createdAt">Newest</MenuItem>
              <MenuItem value="rating">Highest Rated</MenuItem>
              <MenuItem value="helpful">Most Helpful</MenuItem>
            </Select>
          </FormControl>
          
          {onWriteReview && (
            <Button variant="contained" onClick={onWriteReview}>
              Write Review
            </Button>
          )}
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Reviews List */}
      {reviews.length === 0 ? (
        <Card>
          <CardContent sx={{ textAlign: 'center', py: 6 }}>
            <Typography variant="h6" color="text.secondary" sx={{ mb: 2 }}>
              No reviews yet
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Be the first to share your experience with this NGO
            </Typography>
            {onWriteReview && (
              <Button variant="contained" onClick={onWriteReview}>
                Write First Review
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {reviews.map((review, index) => (
            <motion.div
              key={review._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.1 }}
            >
              <Card>
                <CardContent>
                  {/* Review Header */}
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', mb: 2 }}>
                    <Avatar sx={{ mr: 2 }}>
                      {getDonorName(review).charAt(0)}
                    </Avatar>
                    
                    <Box sx={{ flexGrow: 1 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                          {getDonorName(review)}
                        </Typography>
                        {review.metadata.isVerifiedDonor && (
                          <Chip
                            icon={<Verified />}
                            label="Verified Donor"
                            size="small"
                            color="primary"
                            variant="outlined"
                          />
                        )}
                      </Box>
                      
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                        <Rating value={review.ratings.overall} readOnly size="small" />
                        <Typography variant="body2" color="text.secondary">
                          {formatDate(review.createdAt)}
                        </Typography>
                      </Box>
                    </Box>

                    {review.review.wouldRecommend ? (
                      <Chip
                        icon={<Recommend />}
                        label="Recommends"
                        size="small"
                        color="success"
                        variant="outlined"
                      />
                    ) : (
                      <Chip
                        icon={<RecommendOutlined />}
                        label="Doesn't Recommend"
                        size="small"
                        color="error"
                        variant="outlined"
                      />
                    )}
                  </Box>

                  {/* Review Content */}
                  <Typography variant="h6" sx={{ mb: 1, fontWeight: 600 }}>
                    {review.review.title}
                  </Typography>
                  
                  <Typography variant="body1" sx={{ mb: 2, lineHeight: 1.6 }}>
                    {review.review.content}
                  </Typography>

                  {/* Pros and Cons */}
                  {(review.review.pros.length > 0 || review.review.cons.length > 0) && (
                    <Collapse in={expandedReviews.has(review._id)} timeout="auto">
                      <Grid container spacing={2} sx={{ mb: 2 }}>
                        {review.review.pros.length > 0 && (
                          <Grid item xs={12} md={6}>
                            <Typography variant="subtitle2" sx={{ mb: 1, color: 'success.main', fontWeight: 600 }}>
                              <ThumbUp sx={{ mr: 1, fontSize: 'small' }} />
                              Pros
                            </Typography>
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                              {review.review.pros.map((pro, index) => (
                                <Chip
                                  key={index}
                                  label={pro}
                                  size="small"
                                  color="success"
                                  variant="outlined"
                                />
                              ))}
                            </Box>
                          </Grid>
                        )}
                        
                        {review.review.cons.length > 0 && (
                          <Grid item xs={12} md={6}>
                            <Typography variant="subtitle2" sx={{ mb: 1, color: 'warning.main', fontWeight: 600 }}>
                              <ThumbDown sx={{ mr: 1, fontSize: 'small' }} />
                              Areas for Improvement
                            </Typography>
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                              {review.review.cons.map((con, index) => (
                                <Chip
                                  key={index}
                                  label={con}
                                  size="small"
                                  color="warning"
                                  variant="outlined"
                                />
                              ))}
                            </Box>
                          </Grid>
                        )}
                      </Grid>
                    </Collapse>
                  )}

                  {/* Review Actions */}
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Button
                        size="small"
                        startIcon={<ThumbUp />}
                        onClick={() => handleHelpful(review._id)}
                      >
                        Helpful ({review.metadata.helpfulVotes})
                      </Button>
                      
                      {(review.review.pros.length > 0 || review.review.cons.length > 0) && (
                        <IconButton
                          size="small"
                          onClick={() => toggleExpanded(review._id)}
                        >
                          {expandedReviews.has(review._id) ? <ExpandLess /> : <ExpandMore />}
                        </IconButton>
                      )}
                    </Box>

                    {review.metadata.isVerifiedDonor && (
                      <Typography variant="caption" color="text.secondary">
                        Donated ₹{review.metadata.donationAmount?.toLocaleString()} • {review.metadata.donationCount} donation{review.metadata.donationCount !== 1 ? 's' : ''}
                      </Typography>
                    )}
                  </Box>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </Box>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <Pagination
            count={totalPages}
            page={page}
            onChange={(_, newPage) => setPage(newPage)}
            color="primary"
          />
        </Box>
      )}
    </Box>
  );
};

export default ReviewsList;
