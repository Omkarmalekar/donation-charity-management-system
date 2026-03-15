import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  Button,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Avatar,
  Tooltip,
  Alert,
  CircularProgress,
  Tabs,
  Tab,
  Badge,
  Menu,
  MenuItem as MenuItemComponent
} from '@mui/material';
import {
  People,
  Business,
  Edit,
  Delete,
  Block,
  CheckCircle,
  MoreVert,
  Visibility,
  Email,
  Phone,
  LocationOn,
  ArrowBack,
  Refresh,
  Add,
  Search,
  VerifiedUser,
  Cancel
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

const UserManagement = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [selectedTab, setSelectedTab] = useState(0);
  const [selectedUser, setSelectedUser] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [actionMenuAnchor, setActionMenuAnchor] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [donorData, setDonorData] = useState(null);

  const userTabs = [
    { label: 'All Users', value: 'all', count: 0 },
    { label: 'Donors', value: 'donor', count: 0 },
    { label: 'NGOs', value: 'ngo', count: 0 },
    { label: 'Admins', value: 'admin', count: 0 }
  ];

  const statusColors = {
    active: 'success',
    inactive: 'error',
    pending: 'warning',
    verified: 'success',
    unverified: 'warning',
    blocked: 'error'
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    filterUsers();
  }, [users, selectedTab, searchTerm]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await api.get('/admin/users');
      setUsers(response.data.users || []);
      setError(null);
    } catch (err) {
      console.error('Error fetching users:', err);
      setError('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const filterUsers = () => {
    let filtered = users;
    
    // Filter by role
    const tabValue = userTabs[selectedTab].value;
    if (tabValue !== 'all') {
      filtered = filtered.filter(user => user.role === tabValue);
    }
    
    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(user => 
        user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (user.profile?.firstName && user.profile.firstName.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (user.profile?.lastName && user.profile.lastName.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }
    
    setFilteredUsers(filtered);
    
    // Update counts
    userTabs.forEach(tab => {
      if (tab.value === 'all') {
        tab.count = users.length;
      } else {
        tab.count = users.filter(u => u.role === tab.value).length;
      }
    });
  };

  const handleUserAction = async (action, userId, data = {}) => {
    try {
      let response;
      switch (action) {
        case 'block':
          response = await api.put(`/admin/users/${userId}/block`);
          break;
        case 'unblock':
          response = await api.put(`/admin/users/${userId}/unblock`);
          break;
        case 'verify':
          response = await api.put(`/admin/users/${userId}/verify`);
          break;
        case 'unverify':
          response = await api.put(`/admin/users/${userId}/unverify`);
          break;
        case 'delete':
          response = await api.delete(`/admin/users/${userId}`);
          break;
        case 'update':
          response = await api.put(`/admin/users/${userId}`, data);
          break;
        default:
          return;
      }
      
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
      await fetchUsers();
      
      // Close dialogs
      setEditOpen(false);
      setDeleteOpen(false);
      setActionMenuAnchor(null);
      
    } catch (err) {
      console.error(`Error ${action} user:`, err);
      setError(`Failed to ${action} user`);
    }
  };

  const openActionMenu = (event, user) => {
    setSelectedUser(user);
    setActionMenuAnchor(event.currentTarget);
  };

  const closeActionMenu = () => {
    setActionMenuAnchor(null);
    // Don't clear selectedUser here - let individual actions handle it
  };

  const getUserName = (user) => {
    const firstName = user.profile?.firstName || '';
    const lastName = user.profile?.lastName || '';
    const fullName = `${firstName} ${lastName}`.trim();
    return fullName || user.email.split('@')[0];
  };

  const getUserStatus = (user) => {
    if (user.isBlocked) return 'blocked';
    if (user.isVerified) return 'verified';
    return 'unverified';
  };

  if (loading) {
    return (
      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Header */}
        <Box sx={{ mb: 4 }}>
          <Button
            startIcon={<ArrowBack />}
            onClick={() => navigate('/admin/dashboard')}
            sx={{ mb: 2 }}
          >
            Back to Dashboard
          </Button>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 600, mb: 1 }}>
                User Management
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Manage all platform users - donors, NGOs, and admins
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField
                size="small"
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} />
                }}
              />
              <Button
                variant="outlined"
                startIcon={<Refresh />}
                onClick={fetchUsers}
              >
                Refresh
              </Button>
            </Box>
          </Box>
        </Box>

        {/* Error/Success Messages */}
        {error && (
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}
        {success && (
          <Alert severity="success" sx={{ mb: 3 }}>
            User action completed successfully!
          </Alert>
        )}

        {/* User Type Tabs */}
        <Card sx={{ mb: 3 }}>
          <Tabs
            value={selectedTab}
            onChange={(e, newValue) => setSelectedTab(newValue)}
            variant="scrollable"
            scrollButtons="auto"
          >
            {userTabs.map((tab, index) => (
              <Tab
                key={tab.value}
                label={
                  <Badge badgeContent={tab.count} color="primary">
                    {tab.label}
                  </Badge>
                }
              />
            ))}
          </Tabs>
        </Card>

        {/* Users Table */}
        <Card>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>User</TableCell>
                  <TableCell>Role</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Joined</TableCell>
                  <TableCell>Last Active</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredUsers.map((user) => (
                  <TableRow key={user._id} hover>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Avatar sx={{ width: 40, height: 40 }}>
                          {user.role === 'ngo' ? <Business /> : <People />}
                        </Avatar>
                        <Box>
                          <Typography variant="body2" fontWeight="medium">
                            {getUserName(user)}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {user.email}
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip 
                        label={user.role} 
                        size="small"
                        color={user.role === 'admin' ? 'error' : user.role === 'ngo' ? 'primary' : 'secondary'}
                      />
                    </TableCell>
                    <TableCell>
                      <Chip 
                        label={getUserStatus(user)} 
                        size="small"
                        color={statusColors[getUserStatus(user)]}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {new Date(user.createdAt).toLocaleDateString()}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {user.lastActive ? new Date(user.lastActive).toLocaleDateString() : 'Never'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <IconButton
                        size="small"
                        onClick={(e) => openActionMenu(e, user)}
                      >
                        <MoreVert />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>

        {/* Action Menu */}
        <Menu
          anchorEl={actionMenuAnchor}
          open={Boolean(actionMenuAnchor)}
          onClose={closeActionMenu}
          >
            <MenuItemComponent onClick={async () => {
              console.log('Opening user details for:', selectedUser);
              setDetailsOpen(true);
              
              // If user is a donor, fetch donor profile with Aadhaar
              if (selectedUser.role === 'donor') {
                try {
                  // First get all donors to find the donor profile ID
                  const response = await api.get(`/donor/profile/${selectedUser._id}`);
                  setDonorData(response.data);
                } catch (err) {
                  console.error('Error fetching donor data:', err);
                  setDonorData(null);
                }
              } else {
                setDonorData(null);
              }
              
              closeActionMenu();
            }}>
              <Visibility sx={{ mr: 1 }} /> View Details
            </MenuItemComponent>
          <MenuItemComponent onClick={() => {
            setEditOpen(true);
            closeActionMenu();
          }}>
            <Edit sx={{ mr: 1 }} /> Edit User
          </MenuItemComponent>
          {selectedUser && !selectedUser.isBlocked ? (
            <MenuItemComponent onClick={() => {
              handleUserAction('block', selectedUser._id);
              closeActionMenu();
            }}>
              <Block sx={{ mr: 1 }} /> Block User
            </MenuItemComponent>
          ) : (
            <MenuItemComponent onClick={() => {
              handleUserAction('unblock', selectedUser._id);
              closeActionMenu();
            }}>
              <CheckCircle sx={{ mr: 1 }} /> Unblock User
            </MenuItemComponent>
          )}
          {selectedUser && !selectedUser.isVerified ? (
            <MenuItemComponent onClick={() => {
              handleUserAction('verify', selectedUser._id);
              closeActionMenu();
            }}>
              <VerifiedUser sx={{ mr: 1 }} /> Verify User
            </MenuItemComponent>
          ) : (
            <MenuItemComponent onClick={() => {
              handleUserAction('unverify', selectedUser._id);
              closeActionMenu();
            }}>
              <Cancel sx={{ mr: 1 }} /> Unverify User
            </MenuItemComponent>
          )}
          <MenuItemComponent 
            onClick={() => {
              setDeleteOpen(true);
              closeActionMenu();
            }}
            sx={{ color: 'error.main' }}
          >
            <Delete sx={{ mr: 1 }} /> Delete User
          </MenuItemComponent>
        </Menu>

        {/* User Details Dialog */}
        <Dialog open={detailsOpen} onClose={() => {
          setDetailsOpen(false);
          setSelectedUser(null);
        }} maxWidth="md" fullWidth>
          <DialogTitle>User Details</DialogTitle>
          <DialogContent>
            {selectedUser ? (
              <Box sx={{ pt: 2 }}>
                {/* User Avatar and Basic Info */}
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                  <Avatar sx={{ width: 80, height: 80, mr: 3 }}>
                    {selectedUser.role === 'ngo' ? <Business /> : <People />}
                  </Avatar>
                  <Box>
                    <Typography variant="h5" gutterBottom>
                      {getUserName(selectedUser)}
                    </Typography>
                    <Typography variant="body1" color="text.secondary" gutterBottom>
                      {selectedUser.email}
                    </Typography>
                    <Chip 
                      label={selectedUser.role.toUpperCase()} 
                      color={selectedUser.role === 'admin' ? 'error' : selectedUser.role === 'ngo' ? 'primary' : 'secondary'}
                      size="small"
                    />
                  </Box>
                </Box>

                {/* Account Information */}
                <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>Account Information</Typography>
                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, mb: 3 }}>
                  <Box>
                    <Typography variant="body2" color="text.secondary">Status</Typography>
                    <Chip 
                      label={getUserStatus(selectedUser)} 
                      color={statusColors[getUserStatus(selectedUser)]}
                      size="small"
                      sx={{ mt: 0.5 }}
                    />
                  </Box>
                  <Box>
                    <Typography variant="body2" color="text.secondary">Verified</Typography>
                    <Typography variant="body1">{selectedUser.isVerified ? 'Yes' : 'No'}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="body2" color="text.secondary">Joined</Typography>
                    <Typography variant="body1">{new Date(selectedUser.createdAt).toLocaleDateString()}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="body2" color="text.secondary">Last Active</Typography>
                    <Typography variant="body1">
                      {selectedUser.lastActive ? new Date(selectedUser.lastActive).toLocaleDateString() : 'Never'}
                    </Typography>
                  </Box>
                </Box>

                {/* Profile Information */}
                <Typography variant="h6" gutterBottom>Profile Information</Typography>
                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, mb: 3 }}>
                  <Box>
                    <Typography variant="body2" color="text.secondary">First Name</Typography>
                    <Typography variant="body1">{selectedUser.profile?.firstName || 'Not provided'}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="body2" color="text.secondary">Last Name</Typography>
                    <Typography variant="body1">{selectedUser.profile?.lastName || 'Not provided'}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="body2" color="text.secondary">Phone</Typography>
                    <Typography variant="body1">{selectedUser.profile?.phone || 'Not provided'}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="body2" color="text.secondary">Bio</Typography>
                    <Typography variant="body1">{selectedUser.profile?.bio || 'Not provided'}</Typography>
                  </Box>
                </Box>

                {/* Location Information */}
                {selectedUser.profile?.location && (
                  <>
                    <Typography variant="h6" gutterBottom>Location</Typography>
                    <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 2, mb: 3 }}>
                      <Box>
                        <Typography variant="body2" color="text.secondary">City</Typography>
                        <Typography variant="body1">{selectedUser.profile.location.city || 'Not provided'}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="body2" color="text.secondary">State</Typography>
                        <Typography variant="body1">{selectedUser.profile.location.state || 'Not provided'}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="body2" color="text.secondary">Country</Typography>
                        <Typography variant="body1">{selectedUser.profile.location.country || 'Not provided'}</Typography>
                      </Box>
                    </Box>
                  </>
                )}

                {/* Additional Info */}
                <Typography variant="h6" gutterBottom>Additional Information</Typography>
                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, mb: 3 }}>
                  <Box>
                    <Typography variant="body2" color="text.secondary">User ID</Typography>
                    <Typography variant="body1" sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
                      {selectedUser._id}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="body2" color="text.secondary">Blocked</Typography>
                    <Typography variant="body1">{selectedUser.isBlocked ? 'Yes' : 'No'}</Typography>
                  </Box>
                </Box>
                
                {/* KYC Documents - For Donors */}
                {selectedUser.role === 'donor' && (
                  <>
                    <Typography variant="h6" gutterBottom>KYC Documents</Typography>
                    {donorData?.documents?.aadhaarCard ? (
                      <Box>
                        <Box sx={{ mb: 2 }}>
                          <Typography variant="body2" color="text.secondary" gutterBottom>
                            Aadhaar Card
                          </Typography>
                          <Box sx={{ 
                            border: '1px solid #e0e0e0', 
                            borderRadius: 1, 
                            p: 2, 
                            backgroundColor: '#f5f5f5'
                          }}>
                            <Typography variant="body2" sx={{ mb: 1 }}>
                              <strong>Filename:</strong> {donorData.documents.aadhaarCard.filename}
                            </Typography>
                            <Typography variant="body2" sx={{ mb: 1 }}>
                              <strong>Uploaded:</strong> {new Date(donorData.documents.aadhaarCard.uploadedAt).toLocaleDateString()}
                            </Typography>
                            <Typography variant="body2" sx={{ mb: 2 }}>
                              <strong>Status:</strong> 
                              <Chip 
                                label={donorData.documents.aadhaarCard.verified ? 'Verified' : 'Pending Verification'}
                                color={donorData.documents.aadhaarCard.verified ? 'success' : 'warning'}
                                size="small"
                                sx={{ ml: 1 }}
                              />
                            </Typography>
                            <Button
                              variant="contained"
                              size="small"
                              startIcon={<Visibility />}
                              onClick={() => window.open(`http://localhost:5000${donorData.documents.aadhaarCard.path}`, '_blank')}
                            >
                              View Aadhaar Card
                            </Button>
                          </Box>
                        </Box>
                      </Box>
                    ) : (
                      <Alert severity="warning" sx={{ mb: 2 }}>
                        No Aadhaar card uploaded yet
                      </Alert>
                    )}
                  </>
                )}
              </Box>
            ) : (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Typography variant="body1" color="text.secondary">
                  No user selected
                </Typography>
              </Box>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => {
              setDetailsOpen(false);
              setSelectedUser(null);
            }}>Close</Button>
          </DialogActions>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteOpen} onClose={() => {
          setDeleteOpen(false);
          setSelectedUser(null);
        }}>
          <DialogTitle>Delete User</DialogTitle>
          <DialogContent>
            <Typography>
              Are you sure you want to delete this user? This action cannot be undone.
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => {
              setDeleteOpen(false);
              setSelectedUser(null);
            }}>Cancel</Button>
            <Button 
              onClick={() => handleUserAction('delete', selectedUser?._id)}
              color="error"
              variant="contained"
            >
              Delete
            </Button>
          </DialogActions>
        </Dialog>
      </motion.div>
    </Container>
  );
};

export default UserManagement;
