import React from 'react';
import { Box, Container, Typography } from '@mui/material';

const DonationHistory = () => {
  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box textAlign="center">
        <Typography variant="h4" gutterBottom>
          Donation History
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Your donation history and tracking coming soon...
        </Typography>
      </Box>
    </Container>
  );
};

export default DonationHistory;
