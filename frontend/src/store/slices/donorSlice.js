import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';
import toast from 'react-hot-toast';

// Async thunks for API calls
export const fetchDonorProfile = createAsyncThunk(
  'donor/fetchProfile',
  async (_, { rejectWithValue }) => {
    try {
      const response = await fetch('/api/donor/profile', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch profile');
      }

      const data = await response.json();
      return data;
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to fetch profile');
    }
  }
);

export const updateDonorProfile = createAsyncThunk(
  'donor/updateProfile',
  async (profileData, { rejectWithValue }) => {
    try {
      const response = await api.put('/donor/profile', profileData);
      toast.success('Profile updated successfully!');
      return response.data;
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to update profile';
      toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const fetchDonationHistory = createAsyncThunk(
  'donor/fetchDonationHistory',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await api.get('/donor/donations', { params });
      return response.data;
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to fetch donation history';
      return rejectWithValue(message);
    }
  }
);

export const updatePreferences = createAsyncThunk(
  'donor/updatePreferences',
  async (preferences, { rejectWithValue }) => {
    try {
      const response = await api.put('/donor/preferences', preferences);
      toast.success('Preferences updated successfully!');
      return response.data;
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to update preferences';
      toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const fetchRecommendedNGOs = createAsyncThunk(
  'donor/fetchRecommendations',
  async (_, { rejectWithValue }) => {
    try {
      const response = await fetch('/api/donor/recommendations', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch recommendations');
      }

      const data = await response.json();
      return data;
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to fetch recommendations');
    }
  }
);

export const fetchImpactMetrics = createAsyncThunk(
  'donor/fetchImpactMetrics',
  async (_, { rejectWithValue }) => {
    try {
      const response = await fetch('/api/donor/impact', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch impact metrics');
      }

      const data = await response.json();
      return data;
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to fetch impact metrics');
    }
  }
);

export const fetchEngagementData = createAsyncThunk(
  'donor/fetchEngagementData',
  async (_, { rejectWithValue }) => {
    try {
      const response = await fetch('/api/donor/engagement', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch engagement data');
      }

      const data = await response.json();
      return data;
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to fetch engagement data');
    }
  }
);

const initialState = {
  donations: [],
  donationStats: {
    total: 0,
    count: 0,
    average: 0,
    thisMonth: 0,
    thisYear: 0,
  },
  recommendedNGOs: [],
  impactMetrics: {
    totalBeneficiaries: 0,
    projectsSupported: 0,
    communitiesHelped: 0,
    environmentalImpact: {},
    socialImpact: {},
  },
  engagement: {
    level: 1,
    points: 0,
    badges: [],
    streaks: { current: 0, longest: 0 },
    challenges: [],
  },
  aiInsights: {
    givingPersonality: null,
    nextDonationPrediction: null,
    optimizationSuggestions: [],
  },
  loading: {
    profile: false,
    donations: false,
    recommendations: false,
    impact: false,
    engagement: false,
  },
  error: null,
};

const donorSlice = createSlice({
  name: 'donor',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    updateDonationStats: (state, action) => {
      state.donationStats = { ...state.donationStats, ...action.payload };
    },
    addBadge: (state, action) => {
      const existingBadge = state.engagement.badges.find(b => b.name === action.payload.name);
      if (!existingBadge) {
        state.engagement.badges.push({
          ...action.payload,
          earnedAt: new Date().toISOString(),
        });
      }
    },
    updateEngagementPoints: (state, action) => {
      state.engagement.points += action.payload;
      const newLevel = Math.floor(state.engagement.points / 1000) + 1;
      if (newLevel > state.engagement.level) {
        state.engagement.level = newLevel;
      }
    },
    updateStreak: (state, action) => {
      state.engagement.streaks.current = action.payload.current;
      if (action.payload.current > state.engagement.streaks.longest) {
        state.engagement.streaks.longest = action.payload.current;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Profile
      .addCase(fetchDonorProfile.pending, (state) => {
        state.loading.profile = true;
      })
      .addCase(fetchDonorProfile.fulfilled, (state, action) => {
        state.loading.profile = false;
        state.profile = action.payload;
      })
      .addCase(fetchDonorProfile.rejected, (state, action) => {
        state.loading.profile = false;
        state.error = action.payload;
      })
      
      // Update Profile
      .addCase(updateDonorProfile.pending, (state) => {
        state.loading.profile = true;
      })
      .addCase(updateDonorProfile.fulfilled, (state, action) => {
        state.loading.profile = false;
        state.profile = { ...state.profile, ...action.payload };
      })
      .addCase(updateDonorProfile.rejected, (state, action) => {
        state.loading.profile = false;
        state.error = action.payload;
      })
      
      // Fetch Donation History
      .addCase(fetchDonationHistory.pending, (state) => {
        state.loading.donations = true;
      })
      .addCase(fetchDonationHistory.fulfilled, (state, action) => {
        state.loading.donations = false;
        state.donations = action.payload.donations;
        state.donationStats = action.payload.stats;
      })
      .addCase(fetchDonationHistory.rejected, (state, action) => {
        state.loading.donations = false;
        state.error = action.payload;
      })
      
      // Fetch Recommended NGOs
      .addCase(fetchRecommendedNGOs.pending, (state) => {
        state.loading.recommendations = true;
      })
      .addCase(fetchRecommendedNGOs.fulfilled, (state, action) => {
        state.loading.recommendations = false;
        state.recommendedNGOs = action.payload;
      })
      .addCase(fetchRecommendedNGOs.rejected, (state, action) => {
        state.loading.recommendations = false;
        state.error = action.payload;
      })
      
      // Fetch Impact Metrics
      .addCase(fetchImpactMetrics.pending, (state) => {
        state.loading.impact = true;
      })
      .addCase(fetchImpactMetrics.fulfilled, (state, action) => {
        state.loading.impact = false;
        state.impactMetrics = action.payload;
      })
      .addCase(fetchImpactMetrics.rejected, (state, action) => {
        state.loading.impact = false;
        state.error = action.payload;
      })
      
      // Fetch Engagement Data
      .addCase(fetchEngagementData.pending, (state) => {
        state.loading.engagement = true;
      })
      .addCase(fetchEngagementData.fulfilled, (state, action) => {
        state.loading.engagement = false;
        state.engagement = action.payload.engagement;
        state.aiInsights = action.payload.aiInsights;
      })
      .addCase(fetchEngagementData.rejected, (state, action) => {
        state.loading.engagement = false;
        state.error = action.payload;
      });
  },
});

export const {
  clearError,
  updateDonationStats,
  addBadge,
  updateEngagementPoints,
  updateStreak,
} = donorSlice.actions;

export default donorSlice.reducer;
