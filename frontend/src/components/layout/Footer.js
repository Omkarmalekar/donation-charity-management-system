import React from 'react';
import {
  Box,
  Container,
  Grid,
  Typography,
  Link,
  IconButton,
  Divider,
} from '@mui/material';
import {
  Facebook,
  Twitter,
  LinkedIn,
  Instagram,
  Email,
  Phone,
  LocationOn,
} from '@mui/icons-material';
import { motion } from 'framer-motion';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  const footerLinks = {
    'Platform': [
      { name: 'How it Works', href: '/how-it-works' },
      { name: 'Browse NGOs', href: '/ngos' },
      { name: 'Impact Stories', href: '/impact' },
      { name: 'Transparency', href: '/transparency' },
    ],
    'For Donors': [
      { name: 'Start Donating', href: '/register?role=donor' },
      { name: 'Tax Benefits', href: '/tax-benefits' },
      { name: 'Impact Tracking', href: '/impact-tracking' },
      { name: 'Donor Resources', href: '/donor-resources' },
    ],
    'For NGOs': [
      { name: 'Join Platform', href: '/register?role=ngo' },
      { name: 'Verification Process', href: '/verification' },
      { name: 'Fundraising Tools', href: '/fundraising-tools' },
      { name: 'NGO Resources', href: '/ngo-resources' },
    ],
    'Support': [
      { name: 'Help Center', href: '/help' },
      { name: 'Contact Us', href: '/contact' },
      { name: 'Privacy Policy', href: '/privacy' },
      { name: 'Terms of Service', href: '/terms' },
    ],
  };

  const socialLinks = [
    { icon: <Facebook />, href: 'https://facebook.com', label: 'Facebook' },
    { icon: <Twitter />, href: 'https://twitter.com', label: 'Twitter' },
    { icon: <LinkedIn />, href: 'https://linkedin.com', label: 'LinkedIn' },
    { icon: <Instagram />, href: 'https://instagram.com', label: 'Instagram' },
  ];

  return (
    <Box
      component="footer"
      sx={{
        background: 'linear-gradient(135deg, #1a202c 0%, #2d3748 100%)',
        color: 'white',
        pt: 6,
        pb: 3,
        mt: 'auto',
      }}
    >
      <Container maxWidth="lg">
        <Grid container spacing={4}>
          {/* Brand Section */}
          <Grid item xs={12} md={4}>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <Typography
                variant="h5"
                sx={{
                  fontFamily: 'Poppins',
                  fontWeight: 700,
                  mb: 2,
                  background: 'linear-gradient(45deg, #667eea, #764ba2)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                DonorConnect
              </Typography>
              <Typography variant="body2" sx={{ mb: 3, color: 'grey.300' }}>
                Connecting hearts with causes through transparent, impactful giving. 
                Join thousands of donors and NGOs making a difference together.
              </Typography>
              
              {/* Contact Info */}
              <Box sx={{ mb: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                  <Email sx={{ mr: 1, fontSize: 18 }} />
                  <Typography variant="body2">support@donorconnect.com</Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                  <Phone sx={{ mr: 1, fontSize: 18 }} />
                  <Typography variant="body2">+1 (555) 123-4567</Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <LocationOn sx={{ mr: 1, fontSize: 18 }} />
                  <Typography variant="body2">Amravati, India</Typography>
                </Box>
              </Box>

              {/* Social Links */}
              <Box>
                {socialLinks.map((social) => (
                  <IconButton
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    sx={{
                      color: 'grey.300',
                      mr: 1,
                      '&:hover': {
                        color: '#667eea',
                        transform: 'translateY(-2px)',
                      },
                      transition: 'all 0.3s ease',
                    }}
                  >
                    {social.icon}
                  </IconButton>
                ))}
              </Box>
            </motion.div>
          </Grid>

          {/* Links Sections */}
          {Object.entries(footerLinks).map(([category, links], index) => (
            <Grid item xs={6} md={2} key={category}>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.1 * (index + 1) }}
              >
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 600,
                    mb: 2,
                    fontSize: '1rem',
                    color: 'grey.100',
                  }}
                >
                  {category}
                </Typography>
                <Box>
                  {links.map((link) => (
                    <Link
                      key={link.name}
                      href={link.href}
                      sx={{
                        display: 'block',
                        color: 'grey.300',
                        textDecoration: 'none',
                        mb: 1,
                        fontSize: '0.875rem',
                        '&:hover': {
                          color: '#667eea',
                          textDecoration: 'underline',
                        },
                        transition: 'color 0.3s ease',
                      }}
                    >
                      {link.name}
                    </Link>
                  ))}
                </Box>
              </motion.div>
            </Grid>
          ))}
        </Grid>

        <Divider sx={{ my: 4, borderColor: 'grey.700' }} />

        {/* Bottom Section */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.8 }}
        >
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={6}>
              <Typography variant="body2" color="grey.400">
                © {currentYear} DonorConnect. All rights reserved.
              </Typography>
            </Grid>
            <Grid item xs={12} md={6}>
              <Box sx={{ display: 'flex', justifyContent: { xs: 'flex-start', md: 'flex-end' } }}>
                <Typography variant="body2" color="grey.400">
                  Made with ❤️ for a better world
                </Typography>
              </Box>
            </Grid>
          </Grid>
        </motion.div>

        {/* Trust Indicators */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 1 }}
        >
          <Box
            sx={{
              mt: 4,
              pt: 3,
              borderTop: '1px solid',
              borderColor: 'grey.700',
              textAlign: 'center',
            }}
          >
            <Typography variant="body2" color="grey.400" sx={{ mb: 2 }}>
              Trusted by 10,000+ donors and 500+ verified NGOs worldwide
            </Typography>
            <Box sx={{ display: 'flex', justifyContent: 'center', gap: 4, flexWrap: 'wrap' }}>
              <Typography variant="caption" color="grey.500">
                🔒 SSL Secured
              </Typography>
              <Typography variant="caption" color="grey.500">
                🛡️ Privacy Protected
              </Typography>
              <Typography variant="caption" color="grey.500">
                ✅ Verified NGOs
              </Typography>
              <Typography variant="caption" color="grey.500">
                📊 100% Transparent
              </Typography>
            </Box>
          </Box>
        </motion.div>
      </Container>
    </Box>
  );
};

export default Footer;
