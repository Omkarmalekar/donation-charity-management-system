import React from 'react';
import { Box, Typography, Container } from '@mui/material';
import { useSelector } from 'react-redux';
import DonorDashboard from './donor/DonorDashboard';
import NGODashboard from './ngo/NGODashboard';

const Dashboard = () => {
  const { user } = useSelector((state) => state.auth);

  if (user?.role === 'donor') {
    return <DonorDashboard />;
  }

  if (user?.role === 'ngo') {
    return <NGODashboard />;
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box textAlign="center">
        <Typography variant="h4" gutterBottom>
          Welcome to DonorConnect
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Please complete your profile setup to access your dashboard.
        </Typography>
      </Box>
    </Container>
  );
};

export default Dashboard;
