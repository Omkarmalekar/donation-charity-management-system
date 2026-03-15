import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  TextField,
  Button,
  Rating,
  Chip,
  Grid,
  FormControlLabel,
  Checkbox,
  Alert,
  Divider,
  IconButton
} from '@mui/material';
import {
  Close,
  Star,
  ThumbUp,
  ThumbDown,
  Recommend
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import api from '../../services/api';

const ReviewForm = ({ ngoId, onSuccess, onCancel, open, onClose, ngo, onReviewSubmitted }) => {
  // Support both inline and dialog modes
  const isInlineMode = !open && onSuccess && onCancel;
  const ngoIdToUse = ngoId || ngo?._id;
  const [formData, setFormData] = useState({
    ratings: {
      overall: 5,
      transparency: 5,
      impact: 5,
      efficiency: 5,
      communication: 5
    },
    review: {
      title: '',
      content: '',
      pros: [],
      cons: [],
      wouldRecommend: true
    },
    metadata: {
      isAnonymous: false
    }
  });

  const [prosInput, setProsInput] = useState('');
  const [consInput, setConsInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRatingChange = (category, value) => {
    setFormData(prev => ({
      ...prev,
      ratings: {
        ...prev.ratings,
        [category]: value
      }
    }));
  };

  const handleReviewChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      review: {
        ...prev.review,
        [field]: value
      }
    }));
  };

  const addPro = () => {
    if (prosInput.trim()) {
      setFormData(prev => ({
        ...prev,
        review: {
          ...prev.review,
          pros: [...prev.review.pros, prosInput.trim()]
        }
      }));
      setProsInput('');
    }
  };

  const addCon = () => {
    if (consInput.trim()) {
      setFormData(prev => ({
        ...prev,
        review: {
          ...prev.review,
          cons: [...prev.review.cons, consInput.trim()]
        }
      }));
      setConsInput('');
    }
  };

  const removePro = (index) => {
    setFormData(prev => ({
      ...prev,
      review: {
        ...prev.review,
        pros: prev.review.pros.filter((_, i) => i !== index)
      }
    }));
  };

  const removeCon = (index) => {
    setFormData(prev => ({
      ...prev,
      review: {
        ...prev.review,
        cons: prev.review.cons.filter((_, i) => i !== index)
      }
    }));
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);
      setError('');

      if (!formData.review.title.trim() || !formData.review.content.trim()) {
        setError('Please fill in all required fields');
        return;
      }

      const reviewData = {
        ngoId: ngoIdToUse,
        ...formData
      };

      const response = await api.post('/reviews', reviewData);
      
      if (onReviewSubmitted) {
        onReviewSubmitted(response.data.review);
      }
      
      if (onSuccess) {
        onSuccess(response.data.review);
      }
      
      if (onClose) {
        onClose();
      }
      
      // Reset form
      setFormData({
        ratings: {
          overall: 5,
          transparency: 5,
          impact: 5,
          efficiency: 5,
          communication: 5
        },
        review: {
          title: '',
          content: '',
          pros: [],
          cons: [],
          wouldRecommend: true
        },
        metadata: {
          isAnonymous: false
        }
      });

    } catch (error) {
      console.error('Submit review error:', error);
      setError(error.response?.data?.message || 'Failed to submit review');
    } finally {
      setLoading(false);
    }
  };

  const ratingCategories = [
    { key: 'overall', label: 'Overall Experience', icon: '⭐' },
    { key: 'transparency', label: 'Transparency', icon: '👁️' },
    { key: 'impact', label: 'Impact', icon: '🎯' },
    { key: 'efficiency', label: 'Efficiency', icon: '⚡' },
    { key: 'communication', label: 'Communication', icon: '💬' }
  ];

  // Inline mode content
  const formContent = (
    <>
        <Box sx={{ py: 2 }}>
          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

          {/* Ratings Section */}
          <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
            Rate Your Experience
          </Typography>
          
          <Grid container spacing={3} sx={{ mb: 4 }}>
            {ratingCategories.map((category) => (
              <Grid item xs={12} sm={6} key={category.key}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Box sx={{ minWidth: 140 }}>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                      {category.icon} {category.label}
                    </Typography>
                  </Box>
                  <Rating
                    value={formData.ratings[category.key]}
                    onChange={(_, value) => handleRatingChange(category.key, value)}
                    size="large"
                  />
                  <Typography variant="body2" color="text.secondary">
                    {formData.ratings[category.key]}/5
                  </Typography>
                </Box>
              </Grid>
            ))}
          </Grid>

          <Divider sx={{ my: 3 }} />

          {/* Review Content */}
          <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
            Write Your Review
          </Typography>

          <TextField
            fullWidth
            label="Review Title *"
            placeholder="Summarize your experience in one line"
            value={formData.review.title}
            onChange={(e) => handleReviewChange('title', e.target.value)}
            sx={{ mb: 2 }}
            inputProps={{ maxLength: 100 }}
            helperText={`${formData.review.title.length}/100 characters`}
          />

          <TextField
            fullWidth
            multiline
            rows={4}
            label="Detailed Review *"
            placeholder="Share your detailed experience with this NGO..."
            value={formData.review.content}
            onChange={(e) => handleReviewChange('content', e.target.value)}
            sx={{ mb: 3 }}
            inputProps={{ maxLength: 1000 }}
            helperText={`${formData.review.content.length}/1000 characters`}
          />

          {/* Pros and Cons */}
          <Grid container spacing={3} sx={{ mb: 3 }}>
            <Grid item xs={12} md={6}>
              <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 600, color: 'success.main' }}>
                <ThumbUp sx={{ mr: 1, fontSize: 'small' }} />
                What did you like?
              </Typography>
              
              <Box sx={{ display: 'flex', gap: 1, mb: 1 }}>
                <TextField
                  size="small"
                  placeholder="Add a positive point"
                  value={prosInput}
                  onChange={(e) => setProsInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addPro()}
                  sx={{ flexGrow: 1 }}
                />
                <Button variant="outlined" onClick={addPro} size="small">
                  Add
                </Button>
              </Box>
              
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {formData.review.pros.map((pro, index) => (
                  <Chip
                    key={index}
                    label={pro}
                    color="success"
                    variant="outlined"
                    onDelete={() => removePro(index)}
                    size="small"
                  />
                ))}
              </Box>
            </Grid>

            <Grid item xs={12} md={6}>
              <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 600, color: 'warning.main' }}>
                <ThumbDown sx={{ mr: 1, fontSize: 'small' }} />
                Areas for improvement
              </Typography>
              
              <Box sx={{ display: 'flex', gap: 1, mb: 1 }}>
                <TextField
                  size="small"
                  placeholder="Add an improvement suggestion"
                  value={consInput}
                  onChange={(e) => setConsInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addCon()}
                  sx={{ flexGrow: 1 }}
                />
                <Button variant="outlined" onClick={addCon} size="small">
                  Add
                </Button>
              </Box>
              
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {formData.review.cons.map((con, index) => (
                  <Chip
                    key={index}
                    label={con}
                    color="warning"
                    variant="outlined"
                    onDelete={() => removeCon(index)}
                    size="small"
                  />
                ))}
              </Box>
            </Grid>
          </Grid>

          {/* Recommendation */}
          <Box sx={{ mb: 3 }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={formData.review.wouldRecommend}
                  onChange={(e) => handleReviewChange('wouldRecommend', e.target.checked)}
                  icon={<Recommend />}
                  checkedIcon={<Recommend color="primary" />}
                />
              }
              label={
                <Typography variant="body1" sx={{ fontWeight: 500 }}>
                  I would recommend this NGO to others
                </Typography>
              }
            />
          </Box>

          {/* Privacy Option */}
          <Box sx={{ mb: 2 }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={formData.metadata.isAnonymous}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    metadata: {
                      ...prev.metadata,
                      isAnonymous: e.target.checked
                    }
                  }))}
                />
              }
              label={
                <Typography variant="body2" color="text.secondary">
                  Post this review anonymously
                </Typography>
              }
            />
          </Box>
        </Box>
        
        <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end', mt: 3 }}>
          <Button onClick={onCancel || onClose} disabled={loading}>
            Cancel
          </Button>
          <Button 
            variant="contained" 
            onClick={handleSubmit}
            disabled={loading || !formData.review.title.trim() || !formData.review.content.trim()}
            sx={{ minWidth: 120 }}
          >
            {loading ? 'Submitting...' : 'Submit Review'}
          </Button>
        </Box>
    </>
  );

  // Return inline or dialog mode
  if (isInlineMode) {
    return (
      <Box sx={{ p: 3, bgcolor: 'background.paper', borderRadius: 2, border: 1, borderColor: 'divider' }}>
        {formContent}
      </Box>
    );
  }

  return (
    <Dialog 
      open={open} 
      onClose={onClose} 
      maxWidth="md" 
      fullWidth
      PaperProps={{
        sx: { borderRadius: 2 }
      }}
    >
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h5" sx={{ fontWeight: 600 }}>
            Write a Review
          </Typography>
          <IconButton onClick={onClose}>
            <Close />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent>
        {formContent}
      </DialogContent>
    </Dialog>
  );
};

export default ReviewForm;
