import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';
import toast from 'react-hot-toast';

// Async thunks
export const createDonation = createAsyncThunk(
  'donation/create',
  async (donationData, { rejectWithValue }) => {
    try {
      const response = await api.post('/donation/create', donationData);
      toast.success('Donation created successfully!');
      return response.data;
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to create donation';
      toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const processDonation = createAsyncThunk(
  'donation/process',
  async ({ donationId, paymentData }, { rejectWithValue }) => {
    try {
      const response = await api.post(`/donation/${donationId}/process`, paymentData);
      toast.success('Donation processed successfully!');
      return response.data;
    } catch (error) {
      const message = error.response?.data?.message || 'Payment processing failed';
      toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const fetchDonations = createAsyncThunk(
  'donation/fetchAll',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await api.get('/donation', { params });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch donations');
    }
  }
);

export const fetchDonationById = createAsyncThunk(
  'donation/fetchById',
  async (donationId, { rejectWithValue }) => {
    try {
      const response = await api.get(`/donation/${donationId}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch donation');
    }
  }
);

export const trackDonationImpact = createAsyncThunk(
  'donation/trackImpact',
  async (donationId, { rejectWithValue }) => {
    try {
      const response = await api.get(`/donation/${donationId}/impact`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to track impact');
    }
  }
);

export const generateReceipt = createAsyncThunk(
  'donation/generateReceipt',
  async (donationId, { rejectWithValue }) => {
    try {
      const response = await api.post(`/donation/${donationId}/receipt`);
      toast.success('Receipt generated successfully!');
      return response.data;
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to generate receipt';
      toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const setupRecurringDonation = createAsyncThunk(
  'donation/setupRecurring',
  async (recurringData, { rejectWithValue }) => {
    try {
      const response = await api.post('/donation/recurring', recurringData);
      toast.success('Recurring donation set up successfully!');
      return response.data;
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to set up recurring donation';
      toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const cancelRecurringDonation = createAsyncThunk(
  'donation/cancelRecurring',
  async (donationId, { rejectWithValue }) => {
    try {
      const response = await api.delete(`/donation/recurring/${donationId}`);
      toast.success('Recurring donation cancelled successfully!');
      return response.data;
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to cancel recurring donation';
      toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const fetchBlockchainTransaction = createAsyncThunk(
  'donation/fetchBlockchainTransaction',
  async (transactionHash, { rejectWithValue }) => {
    try {
      const response = await api.get(`/blockchain/transaction/${transactionHash}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch blockchain data');
    }
  }
);

const initialState = {
  donations: [],
  currentDonation: null,
  recurringDonations: [],
  impactData: {},
  blockchainData: {},
  stats: {
    total: 0,
    count: 0,
    average: 0,
    thisMonth: 0,
    thisYear: 0,
  },
  filters: {
    status: 'all',
    dateRange: 'all',
    ngo: 'all',
    amount: { min: 0, max: 10000 },
  },
  loading: {
    create: false,
    process: false,
    fetch: false,
    impact: false,
    receipt: false,
    recurring: false,
    blockchain: false,
  },
  error: null,
};

const donationSlice = createSlice({
  name: 'donation',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setCurrentDonation: (state, action) => {
      state.currentDonation = action.payload;
    },
    updateFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearCurrentDonation: (state) => {
      state.currentDonation = null;
    },
    updateDonationStatus: (state, action) => {
      const { donationId, status } = action.payload;
      const donation = state.donations.find(d => d._id === donationId);
      if (donation) {
        donation.status = status;
      }
      if (state.currentDonation && state.currentDonation._id === donationId) {
        state.currentDonation.status = status;
      }
    },
    addImpactUpdate: (state, action) => {
      const { donationId, update } = action.payload;
      if (!state.impactData[donationId]) {
        state.impactData[donationId] = { updates: [] };
      }
      state.impactData[donationId].updates.push(update);
    },
  },
  extraReducers: (builder) => {
    builder
      // Create Donation
      .addCase(createDonation.pending, (state) => {
        state.loading.create = true;
        state.error = null;
      })
      .addCase(createDonation.fulfilled, (state, action) => {
        state.loading.create = false;
        state.currentDonation = action.payload;
        state.donations.unshift(action.payload);
      })
      .addCase(createDonation.rejected, (state, action) => {
        state.loading.create = false;
        state.error = action.payload;
      })
      
      // Process Donation
      .addCase(processDonation.pending, (state) => {
        state.loading.process = true;
        state.error = null;
      })
      .addCase(processDonation.fulfilled, (state, action) => {
        state.loading.process = false;
        const donationIndex = state.donations.findIndex(d => d._id === action.payload._id);
        if (donationIndex !== -1) {
          state.donations[donationIndex] = action.payload;
        }
        if (state.currentDonation && state.currentDonation._id === action.payload._id) {
          state.currentDonation = action.payload;
        }
      })
      .addCase(processDonation.rejected, (state, action) => {
        state.loading.process = false;
        state.error = action.payload;
      })
      
      // Fetch Donations
      .addCase(fetchDonations.pending, (state) => {
        state.loading.fetch = true;
      })
      .addCase(fetchDonations.fulfilled, (state, action) => {
        state.loading.fetch = false;
        state.donations = action.payload.donations;
        state.stats = action.payload.stats;
        state.recurringDonations = action.payload.recurringDonations || [];
      })
      .addCase(fetchDonations.rejected, (state, action) => {
        state.loading.fetch = false;
        state.error = action.payload;
      })
      
      // Fetch Donation by ID
      .addCase(fetchDonationById.pending, (state) => {
        state.loading.fetch = true;
      })
      .addCase(fetchDonationById.fulfilled, (state, action) => {
        state.loading.fetch = false;
        state.currentDonation = action.payload;
      })
      .addCase(fetchDonationById.rejected, (state, action) => {
        state.loading.fetch = false;
        state.error = action.payload;
      })
      
      // Track Impact
      .addCase(trackDonationImpact.pending, (state) => {
        state.loading.impact = true;
      })
      .addCase(trackDonationImpact.fulfilled, (state, action) => {
        state.loading.impact = false;
        state.impactData[action.payload.donationId] = action.payload.impact;
      })
      .addCase(trackDonationImpact.rejected, (state, action) => {
        state.loading.impact = false;
        state.error = action.payload;
      })
      
      // Generate Receipt
      .addCase(generateReceipt.pending, (state) => {
        state.loading.receipt = true;
      })
      .addCase(generateReceipt.fulfilled, (state, action) => {
        state.loading.receipt = false;
        const donation = state.donations.find(d => d._id === action.payload.donationId);
        if (donation) {
          donation.tax.receiptGenerated = true;
          donation.tax.receiptUrl = action.payload.receiptUrl;
        }
      })
      .addCase(generateReceipt.rejected, (state, action) => {
        state.loading.receipt = false;
        state.error = action.payload;
      })
      
      // Setup Recurring Donation
      .addCase(setupRecurringDonation.pending, (state) => {
        state.loading.recurring = true;
      })
      .addCase(setupRecurringDonation.fulfilled, (state, action) => {
        state.loading.recurring = false;
        state.recurringDonations.push(action.payload);
      })
      .addCase(setupRecurringDonation.rejected, (state, action) => {
        state.loading.recurring = false;
        state.error = action.payload;
      })
      
      // Cancel Recurring Donation
      .addCase(cancelRecurringDonation.fulfilled, (state, action) => {
        state.recurringDonations = state.recurringDonations.filter(
          d => d._id !== action.payload.donationId
        );
      })
      
      // Fetch Blockchain Transaction
      .addCase(fetchBlockchainTransaction.pending, (state) => {
        state.loading.blockchain = true;
      })
      .addCase(fetchBlockchainTransaction.fulfilled, (state, action) => {
        state.loading.blockchain = false;
        state.blockchainData[action.payload.transactionHash] = action.payload;
      })
      .addCase(fetchBlockchainTransaction.rejected, (state, action) => {
        state.loading.blockchain = false;
        state.error = action.payload;
      });
  },
});

export const {
  clearError,
  setCurrentDonation,
  updateFilters,
  clearCurrentDonation,
  updateDonationStatus,
  addImpactUpdate,
} = donationSlice.actions;

export default donationSlice.reducer;
