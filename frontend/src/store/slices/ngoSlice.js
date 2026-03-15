import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';
import toast from 'react-hot-toast';

// Async thunks
export const fetchNGOProfile = createAsyncThunk(
  'ngo/fetchProfile',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('/ngo/profile');
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch profile');
    }
  }
);

export const updateNGOProfile = createAsyncThunk(
  'ngo/updateProfile',
  async (profileData, { rejectWithValue }) => {
    try {
      const response = await api.put('/ngo/profile', profileData);
      toast.success('Profile updated successfully!');
      return response.data;
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to update profile';
      toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const fetchDonors = createAsyncThunk(
  'ngo/fetchDonors',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await api.get('/ngo/donors', { params });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch donors');
    }
  }
);

export const fetchProjects = createAsyncThunk(
  'ngo/fetchProjects',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await api.get('/ngo/projects', { params });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch projects');
    }
  }
);

export const createProject = createAsyncThunk(
  'ngo/createProject',
  async (projectData, { rejectWithValue }) => {
    try {
      const response = await api.post('/ngo/projects', projectData);
      toast.success('Project created successfully!');
      return response.data;
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to create project';
      toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const updateProject = createAsyncThunk(
  'ngo/updateProject',
  async ({ id, projectData }, { rejectWithValue }) => {
    try {
      const response = await api.put(`/ngo/projects/${id}`, projectData);
      toast.success('Project updated successfully!');
      return response.data;
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to update project';
      toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const fetchAnalytics = createAsyncThunk(
  'ngo/fetchAnalytics',
  async (timeframe = '30d', { rejectWithValue }) => {
    try {
      const response = await api.get(`/ngo/analytics?timeframe=${timeframe}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch analytics');
    }
  }
);

export const fetchCampaigns = createAsyncThunk(
  'ngo/fetchCampaigns',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('/ngo/campaigns');
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch campaigns');
    }
  }
);

export const createCampaign = createAsyncThunk(
  'ngo/createCampaign',
  async (campaignData, { rejectWithValue }) => {
    try {
      const response = await api.post('/ngo/campaigns', campaignData);
      toast.success('Campaign created successfully!');
      return response.data;
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to create campaign';
      toast.error(message);
      return rejectWithValue(message);
    }
  }
);

const initialState = {
  profile: null,
  donors: [],
  projects: [],
  campaigns: [],
  analytics: {
    donations: {
      total: 0,
      thisMonth: 0,
      growth: 0,
      trend: [],
    },
    donors: {
      total: 0,
      active: 0,
      new: 0,
      retention: 0,
    },
    impact: {
      beneficiaries: 0,
      projectsCompleted: 0,
      communities: 0,
    },
    performance: {
      donorRetentionRate: 0,
      projectSuccessRate: 0,
      fundUtilizationRate: 0,
      responseTime: 0,
    },
    predictions: {
      nextMonthFunding: 0,
      donorChurnRisk: 0,
      optimalCampaignTiming: [],
    },
  },
  verification: {
    status: 'pending',
    documents: [],
    notes: '',
  },
  loading: {
    profile: false,
    donors: false,
    projects: false,
    campaigns: false,
    analytics: false,
  },
  error: null,
};

const ngoSlice = createSlice({
  name: 'ngo',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    updateVerificationStatus: (state, action) => {
      state.verification.status = action.payload;
    },
    addDocument: (state, action) => {
      state.verification.documents.push(action.payload);
    },
    removeDocument: (state, action) => {
      state.verification.documents = state.verification.documents.filter(
        doc => doc.id !== action.payload
      );
    },
    updateAnalytics: (state, action) => {
      state.analytics = { ...state.analytics, ...action.payload };
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Profile
      .addCase(fetchNGOProfile.pending, (state) => {
        state.loading.profile = true;
      })
      .addCase(fetchNGOProfile.fulfilled, (state, action) => {
        state.loading.profile = false;
        state.profile = action.payload.profile;
        state.verification = action.payload.verification;
      })
      .addCase(fetchNGOProfile.rejected, (state, action) => {
        state.loading.profile = false;
        state.error = action.payload;
      })
      
      // Update Profile
      .addCase(updateNGOProfile.pending, (state) => {
        state.loading.profile = true;
      })
      .addCase(updateNGOProfile.fulfilled, (state, action) => {
        state.loading.profile = false;
        state.profile = { ...state.profile, ...action.payload };
      })
      .addCase(updateNGOProfile.rejected, (state, action) => {
        state.loading.profile = false;
        state.error = action.payload;
      })
      
      // Fetch Donors
      .addCase(fetchDonors.pending, (state) => {
        state.loading.donors = true;
      })
      .addCase(fetchDonors.fulfilled, (state, action) => {
        state.loading.donors = false;
        state.donors = action.payload;
      })
      .addCase(fetchDonors.rejected, (state, action) => {
        state.loading.donors = false;
        state.error = action.payload;
      })
      
      // Fetch Projects
      .addCase(fetchProjects.pending, (state) => {
        state.loading.projects = true;
      })
      .addCase(fetchProjects.fulfilled, (state, action) => {
        state.loading.projects = false;
        state.projects = action.payload;
      })
      .addCase(fetchProjects.rejected, (state, action) => {
        state.loading.projects = false;
        state.error = action.payload;
      })
      
      // Create Project
      .addCase(createProject.fulfilled, (state, action) => {
        state.projects.unshift(action.payload);
      })
      
      // Update Project
      .addCase(updateProject.fulfilled, (state, action) => {
        const index = state.projects.findIndex(p => p._id === action.payload._id);
        if (index !== -1) {
          state.projects[index] = action.payload;
        }
      })
      
      // Fetch Analytics
      .addCase(fetchAnalytics.pending, (state) => {
        state.loading.analytics = true;
      })
      .addCase(fetchAnalytics.fulfilled, (state, action) => {
        state.loading.analytics = false;
        state.analytics = action.payload;
      })
      .addCase(fetchAnalytics.rejected, (state, action) => {
        state.loading.analytics = false;
        state.error = action.payload;
      })
      
      // Fetch Campaigns
      .addCase(fetchCampaigns.pending, (state) => {
        state.loading.campaigns = true;
      })
      .addCase(fetchCampaigns.fulfilled, (state, action) => {
        state.loading.campaigns = false;
        state.campaigns = action.payload;
      })
      .addCase(fetchCampaigns.rejected, (state, action) => {
        state.loading.campaigns = false;
        state.error = action.payload;
      })
      
      // Create Campaign
      .addCase(createCampaign.fulfilled, (state, action) => {
        state.campaigns.unshift(action.payload);
      });
  },
});

export const {
  clearError,
  updateVerificationStatus,
  addDocument,
  removeDocument,
  updateAnalytics,
} = ngoSlice.actions;

export default ngoSlice.reducer;
