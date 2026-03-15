import React from 'react';
import { Box, Container, Typography } from '@mui/material';

const ImpactTracker = () => {
  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box textAlign="center">
        <Typography variant="h4" gutterBottom>
          Impact Tracker
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Real-time impact tracking and visualization coming soon...
        </Typography>
      </Box>
    </Container>
  );
};

export default ImpactTracker;
