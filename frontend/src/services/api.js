import axios from 'axios';
import toast from 'react-hot-toast';

// Create axios instance
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    const { response } = error;
    
    if (response) {
      const { status, data } = response;
      
      switch (status) {
        case 401:
          // Unauthorized - clear token and redirect to login
          localStorage.removeItem('token');
          if (window.location.pathname !== '/login') {
            toast.error('Session expired. Please login again.');
            window.location.href = '/login';
          }
          break;
          
        case 403:
          // Forbidden
          if (data.code === 'EMAIL_NOT_VERIFIED') {
            toast.error('Please verify your email address to continue.');
          } else {
            toast.error('Access denied. Insufficient permissions.');
          }
          break;
          
        case 404:
          // Not found
          toast.error('Resource not found.');
          break;
          
        case 429:
          // Rate limit exceeded
          toast.error('Too many requests. Please try again later.');
          break;
          
        case 500:
          // Server error
          toast.error('Server error. Please try again later.');
          break;
          
        default:
          // Other errors
          const message = data?.message || 'An unexpected error occurred.';
          toast.error(message);
      }
    } else if (error.code === 'NETWORK_ERROR' || error.message === 'Network Error') {
      toast.error('Network error. Please check your connection.');
    } else if (error.code === 'ECONNABORTED') {
      toast.error('Request timeout. Please try again.');
    } else {
      toast.error('An unexpected error occurred.');
    }
    
    return Promise.reject(error);
  }
);

// API endpoints
export const authAPI = {
  register: (userData) => api.post('/auth/register', userData),
  login: (credentials) => api.post('/auth/login', credentials),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
  verifyEmail: (token) => api.post('/auth/verify-email', { token }),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => api.post('/auth/reset-password', { token, password }),
  changePassword: (passwordData) => api.post('/auth/change-password', passwordData),
};

export const donorAPI = {
  getProfile: () => api.get('/donor/profile'),
  updateProfile: (profileData) => api.put('/donor/profile', profileData),
  getDonations: (params) => api.get('/donor/donations', { params }),
  getRecommendations: () => api.get('/donor/recommendations'),
  getImpact: () => api.get('/donor/impact'),
  updatePreferences: (preferences) => api.put('/donor/preferences', preferences),
  getEngagement: () => api.get('/donor/engagement'),
};

export const ngoAPI = {
  getProfile: () => api.get('/ngo/profile'),
  updateProfile: (profileData) => api.put('/ngo/profile', profileData),
  getDonors: (params) => api.get('/ngo/donors', { params }),
  getProjects: (params) => api.get('/ngo/projects', { params }),
  createProject: (projectData) => api.post('/ngo/projects', projectData),
  updateProject: (id, projectData) => api.put(`/ngo/projects/${id}`, projectData),
  deleteProject: (id) => api.delete(`/ngo/projects/${id}`),
  getAnalytics: (timeframe) => api.get(`/ngo/analytics?timeframe=${timeframe}`),
  getCampaigns: () => api.get('/ngo/campaigns'),
  createCampaign: (campaignData) => api.post('/ngo/campaigns', campaignData),
  updateCampaign: (id, campaignData) => api.put(`/ngo/campaigns/${id}`, campaignData),
};

export const donationAPI = {
  // Legacy endpoints
  create: (donationData) => api.post('/donation/create', donationData),
  process: (donationId, paymentData) => api.post(`/donation/${donationId}/process`, paymentData),
  getAll: (params) => api.get('/donation', { params }),
  getById: (donationId) => api.get(`/donation/${donationId}`),
  trackImpact: (donationId) => api.get(`/donation/${donationId}/impact`),
  generateReceipt: (donationId) => api.post(`/donation/${donationId}/receipt`),
  setupRecurring: (recurringData) => api.post('/donation/recurring', recurringData),
  cancelRecurring: (donationId) => api.delete(`/donation/recurring/${donationId}`),
  updateImpact: (donationId, impactData) => api.put(`/donation/${donationId}/impact`, impactData),
  
  // New comprehensive donation endpoints
  createMoney: (donationData) => api.post('/donations/money', donationData),
  createMaterial: (materialData) => api.post('/donations/material', materialData),
  getAllDonations: (params) => api.get('/donations', { params }),
  getRecurring: () => api.get('/donations/recurring'),
  cancelRecurringNew: (donationId) => api.post(`/donations/recurring/${donationId}/cancel`),
  getDonationById: (donationId, type = 'money') => api.get(`/donations/${donationId}?type=${type}`),
  updateMaterialStatus: (donationId, statusData) => api.put(`/donations/material/${donationId}/status`, statusData),
};

export const communicationAPI = {
  getConversations: () => api.get('/communication/conversations'),
  getMessages: (conversationId) => api.get(`/communication/conversations/${conversationId}/messages`),
  sendMessage: (conversationId, messageData) => api.post(`/communication/conversations/${conversationId}/messages`, messageData),
  createConversation: (participantId) => api.post('/communication/conversations', { participantId }),
  markAsRead: (conversationId) => api.put(`/communication/conversations/${conversationId}/read`),
};

export const analyticsAPI = {
  getDashboard: (role) => api.get(`/analytics/dashboard/${role}`),
  getImpactMetrics: (params) => api.get('/analytics/impact', { params }),
  getDonationTrends: (params) => api.get('/analytics/donations/trends', { params }),
  getNGOPerformance: (ngoId) => api.get(`/analytics/ngo/${ngoId}/performance`),
  getDonorInsights: (donorId) => api.get(`/analytics/donor/${donorId}/insights`),
};

export const blockchainAPI = {
  getTransaction: (transactionHash) => api.get(`/blockchain/transaction/${transactionHash}`),
  verifyDonation: (donationId) => api.post(`/blockchain/verify/${donationId}`),
  mintNFT: (donationId) => api.post(`/blockchain/nft/mint/${donationId}`),
  getWalletBalance: (address) => api.get(`/blockchain/wallet/${address}/balance`),
};

export const uploadAPI = {
  uploadFile: (file, folder = 'general') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);
    return api.post('/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  uploadMultiple: (files, folder = 'general') => {
    const formData = new FormData();
    files.forEach(file => formData.append('files', file));
    formData.append('folder', folder);
    return api.post('/upload/multiple', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
};

// Utility functions
export const setAuthToken = (token) => {
  if (token) {
    localStorage.setItem('token', token);
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    localStorage.removeItem('token');
    delete api.defaults.headers.common['Authorization'];
  }
};

export const getAuthToken = () => {
  return localStorage.getItem('token');
};

export const isAuthenticated = () => {
  const token = getAuthToken();
  return !!token;
};

export default api;
