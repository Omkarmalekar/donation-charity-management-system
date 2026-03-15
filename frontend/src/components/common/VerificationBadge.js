import React from 'react';
import { Chip, Tooltip } from '@mui/material';
import {
  Verified,
  HourglassEmpty,
  Cancel,
  Warning,
  Block
} from '@mui/icons-material';

const VerificationBadge = ({ 
  status, 
  size = 'small', 
  showLabel = true, 
  variant = 'filled',
  sx = {} 
}) => {
  const getVerificationConfig = (status) => {
    switch (status) {
      case 'verified':
        return {
          label: 'Verified',
          icon: <Verified />,
          color: 'success',
          tooltip: 'This organization has been verified by our admin team'
        };
      case 'pending':
        return {
          label: 'Pending',
          icon: <HourglassEmpty />,
          color: 'warning',
          tooltip: 'Verification is pending admin review'
        };
      case 'rejected':
        return {
          label: 'Rejected',
          icon: <Cancel />,
          color: 'error',
          tooltip: 'Verification was rejected by admin'
        };
      case 'suspended':
        return {
          label: 'Suspended',
          icon: <Block />,
          color: 'error',
          tooltip: 'This organization has been suspended'
        };
      default:
        return {
          label: 'Unverified',
          icon: <Warning />,
          color: 'default',
          tooltip: 'This organization is not verified'
        };
    }
  };

  const config = getVerificationConfig(status);

  const chipProps = {
    size,
    variant,
    color: config.color,
    sx: {
      fontWeight: 500,
      ...sx
    }
  };

  if (showLabel) {
    chipProps.label = config.label;
    chipProps.icon = config.icon;
  } else {
    chipProps.label = config.icon;
  }

  return (
    <Tooltip title={config.tooltip} arrow>
      <Chip {...chipProps} />
    </Tooltip>
  );
};

export default VerificationBadge;
