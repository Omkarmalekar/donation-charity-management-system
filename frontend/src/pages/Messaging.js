import React from 'react';
import { Box, Container, Typography } from '@mui/material';

const Messaging = () => {
  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box textAlign="center">
        <Typography variant="h4" gutterBottom>
          Messages
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Real-time messaging between donors and NGOs coming soon...
        </Typography>
      </Box>
    </Container>
  );
};

export default Messaging;
