import React from 'react';
import { Box, Container, Typography } from '@mui/material';

const Settings = () => {
  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box textAlign="center">
        <Typography variant="h4" gutterBottom>
          Settings
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Account settings and preferences coming soon...
        </Typography>
      </Box>
    </Container>
  );
};

export default Settings;
