import React, { useEffect, useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Button,
  Grid,
  Card,
  Avatar,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import {
  TrendingUp,
  Security,
  Visibility,
  Speed,
  Favorite,
  Group,
  Public,
  EmojiEvents,
  Campaign,
  EventNote,
  Newspaper,
  RocketLaunch,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';

const Home = () => {
  const theme = useTheme();
  useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();
  const { isAuthenticated } = useSelector((state) => state.auth);
  
  const [stats, setStats] = useState({
    totalDonations: 0,
    totalDonors: 0,
    totalNGOs: 0,
    beneficiaries: 0,
  });

  // Fetch real stats and animate counter
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch('/api/public/stats');
        if (response.ok) {
          const realStats = await response.json();
          
          const targetStats = {
            totalDonations: realStats.totalDonations || 2500000,
            totalDonors: realStats.totalDonors || 15000,
            totalNGOs: realStats.verifiedNGOs || 500,
            beneficiaries: realStats.totalBeneficiaries || 100000,
          };

          // Animate counter
          const duration = 2000;
          const steps = 60;
          const stepDuration = duration / steps;

          let currentStep = 0;
          const timer = setInterval(() => {
            currentStep++;
            const progress = currentStep / steps;
            
            setStats({
              totalDonations: Math.floor(targetStats.totalDonations * progress),
              totalDonors: Math.floor(targetStats.totalDonors * progress),
              totalNGOs: Math.floor(targetStats.totalNGOs * progress),
              beneficiaries: Math.floor(targetStats.beneficiaries * progress),
            });

            if (currentStep >= steps) {
              clearInterval(timer);
              setStats(targetStats);
            }
          }, stepDuration);

          return () => clearInterval(timer);
        }
      } catch (error) {
        console.error('Error fetching stats:', error);
        // Fallback to default animation
        const targetStats = {
          totalDonations: 2500000,
          totalDonors: 15000,
          totalNGOs: 500,
          beneficiaries: 100000,
        };
        
        const duration = 2000;
        const steps = 60;
        const stepDuration = duration / steps;

        let currentStep = 0;
        const timer = setInterval(() => {
          currentStep++;
          const progress = currentStep / steps;
          
          setStats({
            totalDonations: Math.floor(targetStats.totalDonations * progress),
            totalDonors: Math.floor(targetStats.totalDonors * progress),
            totalNGOs: Math.floor(targetStats.totalNGOs * progress),
            beneficiaries: Math.floor(targetStats.beneficiaries * progress),
          });

          if (currentStep >= steps) {
            clearInterval(timer);
            setStats(targetStats);
          }
        }, stepDuration);
      }
    };

    fetchStats();
  }, []);

  const features = [
    {
      icon: <Security />,
      title: 'Blockchain Transparency',
      description: 'Every donation is recorded on the blockchain for complete transparency and trust.',
      color: '#4caf50',
    },
    {
      icon: <TrendingUp />,
      title: 'AI-Powered Matching',
      description: 'Our AI finds the perfect NGOs based on your interests and giving patterns.',
      color: '#2196f3',
    },
    {
      icon: <Visibility />,
      title: 'Real-time Impact Tracking',
      description: 'See exactly how your donations are making a difference with live updates.',
      color: '#ff9800',
    },
    {
      icon: <Speed />,
      title: 'Instant Donations',
      description: 'Make secure donations in seconds with multiple payment options.',
      color: '#9c27b0',
    },
  ];

  const objectives = [
    {
      icon: <EventNote />,
      title: 'Social Events',
      description: 'We run community-driven social events to foster engagement and raise awareness for critical causes.',
      gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    },
    {
      icon: <Newspaper />,
      title: 'News Updates',
      description: 'Get real-time updates and news about NGO projects, success stories, and platform milestones.',
      gradient: 'linear-gradient(135deg, #2af598 0%, #009efd 100%)',
    },
  ];

  const testimonials = [
    {
      name: 'Sarah Johnson',
      role: 'Regular Donor',
      avatar: '/avatars/placeholder.svg',
      quote: 'DonorConnect has transformed how I give. The transparency and impact tracking give me confidence that my donations are making a real difference.',
    },
    {
      name: 'Green Earth Foundation',
      role: 'Environmental NGO',
      avatar: '/avatars/placeholder.svg',
      quote: 'The platform has helped us connect with passionate donors and raise 300% more funds for our reforestation projects.',
    },
    {
      name: 'Michael Chen',
      role: 'Tech Entrepreneur',
      avatar: '/avatars/placeholder.svg',
      quote: 'The AI recommendations are spot-on. I\'ve discovered amazing NGOs I never would have found otherwise.',
    },
  ];

  const formatNumber = (num) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(0) + 'K';
    }
    return num.toLocaleString();
  };

  return (
    <Box>
      {/* Hero Section */}
      <Box
        className="hero-section"
        sx={{
          backgroundColor: '#667eea',
          color: 'white',
          py: { xs: 8, md: 12 },
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <Container maxWidth="lg">
          <Grid container spacing={4} alignItems="center">
            <Grid item xs={12} md={6}>
              <motion.div
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8 }}
              >
                <Typography
                  variant="h2"
                  sx={{
                    fontFamily: 'Poppins',
                    fontWeight: 700,
                    mb: 3,
                    fontSize: { xs: '1.75rem', sm: '2.5rem', md: '3.5rem' },
                    lineHeight: 1.2,
                  }}
                >
                  Transparent Giving for a Better World
                </Typography>
                <Typography
                  variant="h5"
                  sx={{
                    mb: 4,
                    opacity: 0.9,
                    fontWeight: 300,
                    fontSize: { xs: '1rem', sm: '1.2rem', md: '1.5rem' },
                  }}
                >
                  Connect with verified NGOs, track your impact in real-time, and make donations that truly matter.
                </Typography>
                <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', flexDirection: { xs: 'column', sm: 'row' } }}>
                  <Button
                    variant="contained"
                    size="large"
                    onClick={() => navigate(isAuthenticated ? '/dashboard' : '/register')}
                    sx={{
                      backgroundColor: 'white',
                      color: '#667eea',
                      px: { xs: 3, sm: 4 },
                      py: 1.5,
                      fontSize: { xs: '1rem', sm: '1.1rem' },
                      fontWeight: 600,
                      width: { xs: '100%', sm: 'auto' },
                      '&:hover': {
                        backgroundColor: 'rgba(255, 255, 255, 0.9)',
                        transform: 'translateY(-2px)',
                      },
                      transition: 'all 0.3s ease',
                    }}
                  >
                    {isAuthenticated ? 'Go to Dashboard' : 'Start Donating'}
                  </Button>
                  <Button
                    variant="outlined"
                    size="large"
                    onClick={() => navigate('/ngos')}
                    sx={{
                      borderColor: 'white',
                      color: 'white',
                      px: { xs: 3, sm: 4 },
                      py: 1.5,
                      fontSize: { xs: '1rem', sm: '1.1rem' },
                      fontWeight: 600,
                      width: { xs: '100%', sm: 'auto' },
                      '&:hover': {
                        backgroundColor: 'rgba(255, 255, 255, 0.1)',
                        borderColor: 'white',
                        transform: 'translateY(-2px)',
                      },
                      transition: 'all 0.3s ease',
                    }}
                  >
                    Browse NGOs
                  </Button>
                </Box>
              </motion.div>
            </Grid>
            <Grid item xs={12} md={6}>
              <motion.div
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8, delay: 0.2 }}
              >
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    height: { xs: 300, md: 400 },
                  }}
                >
                  {/* NGO Donor Logo */}
                  <Box
                    sx={{
                      width: '100%',
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      position: 'relative',
                    }}
                  >
                    <Box
                      component="img"
                      src="/ngodonor.png"
                      alt="NGO Donor Platform"
                      sx={{
                        maxWidth: '100%',
                        maxHeight: '100%',
                        width: 'auto',
                        height: 'auto',
                        objectFit: 'contain',
                        filter: 'drop-shadow(0 8px 32px rgba(255, 255, 255, 0.2))',
                        transition: 'transform 0.3s ease',
                        '&:hover': {
                          transform: 'scale(1.05)',
                        },
                      }}
                    />
                    {/* Decorative elements with solid colors */}
                    <Box
                      sx={{
                        position: 'absolute',
                        top: '10%',
                        right: '10%',
                        width: 60,
                        height: 60,
                        backgroundColor: '#4caf50',
                        borderRadius: '50%',
                        opacity: 0.3,
                        animation: 'float 3s ease-in-out infinite',
                        '@keyframes float': {
                          '0%, 100%': { transform: 'translateY(0px)' },
                          '50%': { transform: 'translateY(-10px)' },
                        },
                      }}
                    />
                    <Box
                      sx={{
                        position: 'absolute',
                        bottom: '15%',
                        left: '15%',
                        width: 40,
                        height: 40,
                        backgroundColor: '#667eea',
                        borderRadius: '50%',
                        opacity: 0.3,
                        animation: 'float 3s ease-in-out infinite 1s',
                      }}
                    />
                    <Box
                      sx={{
                        position: 'absolute',
                        top: '60%',
                        right: '25%',
                        width: 30,
                        height: 30,
                        backgroundColor: '#ff9800',
                        borderRadius: '50%',
                        opacity: 0.3,
                        animation: 'float 3s ease-in-out infinite 2s',
                      }}
                    />
                  </Box>
                </Box>
              </motion.div>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Objective Section */}
      <Box 
        sx={{ 
          py: 10, 
          position: 'relative',
          background: 'linear-gradient(to bottom, #ffffff, #f0f2f5)',
          overflow: 'hidden'
        }}
      >
        <Container maxWidth="lg">
          <Grid container spacing={6} alignItems="center">
            <Grid item xs={12} md={5}>
              <motion.div
                initial={{ opacity: 0, x: -50 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8 }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <RocketLaunch sx={{ color: '#667eea', mr: 1 }} />
                  <Typography
                    variant="overline"
                    sx={{ fontWeight: 700, letterSpacing: 2, color: '#667eea' }}
                  >
                    Our Mission
                  </Typography>
                </Box>
                <Typography
                  variant="h3"
                  sx={{
                    fontFamily: 'Poppins',
                    fontWeight: 700,
                    mb: 3,
                    background: 'linear-gradient(45deg, #333 30%, #667eea 90%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    lineHeight: 1.2
                  }}
                >
                  Our Core Objective
                </Typography>
                <Typography
                  variant="body1"
                  sx={{ color: 'text.secondary', mb: 4, fontSize: '1.1rem', lineHeight: 1.8 }}
                >
                  We are more than just a donation platform. We are a community-driven ecosystem that 
                  connects hearts with causes through active engagement and transparent communication.
                </Typography>
              </motion.div>
            </Grid>
            <Grid item xs={12} md={7}>
              <Grid container spacing={3}>
                {objectives.map((obj, index) => (
                  <Grid item xs={12} sm={6} key={obj.title}>
                    <motion.div
                      initial={{ opacity: 0, y: 30 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.6, delay: index * 0.2 }}
                    >
                      <Card
                        sx={{
                          p: 4,
                          height: '100%',
                          borderRadius: 4,
                          background: 'rgba(255, 255, 255, 0.8)',
                          backdropFilter: 'blur(10px)',
                          border: '1px solid rgba(255, 255, 255, 0.3)',
                          boxShadow: '0 8px 32px rgba(0,0,0,0.05)',
                          transition: 'all 0.3s ease',
                          '&:hover': {
                            transform: 'translateY(-10px)',
                            boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
                          }
                        }}
                      >
                        <Box 
                          sx={{ 
                            width: 60, 
                            height: 60, 
                            borderRadius: '15px', 
                            display: 'flex', 
                            alignItems: 'center', 
                            justifyContent: 'center',
                            background: obj.gradient,
                            color: 'white',
                            mb: 3,
                            boxShadow: '0 10px 20px rgba(0,0,0,0.1)'
                          }}
                        >
                          {obj.icon}
                        </Box>
                        <Typography variant="h5" fontWeight={700} gutterBottom>
                          {obj.title}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
                          {obj.description}
                        </Typography>
                      </Card>
                    </motion.div>
                  </Grid>
                ))}
              </Grid>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Stats Section */}
      <Box sx={{ py: 8, backgroundColor: 'grey.50' }}>
        <Container maxWidth="lg">
          <Grid container spacing={4}>
            {[
              { label: 'Total Donations', value: stats.totalDonations, prefix: '₹', icon: <Favorite /> },
              { label: 'Active Donors', value: stats.totalDonors, icon: <Group /> },
              { label: 'Verified NGOs', value: stats.totalNGOs, icon: <EmojiEvents /> },
              { label: 'Lives Impacted', value: stats.beneficiaries, icon: <Public /> },
            ].map((stat, index) => (
              <Grid item xs={6} md={3} key={stat.label}>
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                >
                  <Card
                    sx={{
                      textAlign: 'center',
                      p: { xs: 2, sm: 3 },
                      height: '100%',
                      background: 'linear-gradient(135deg, #fff 0%, #f8f9fa 100%)',
                      boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                    }}
                  >
                    <Box sx={{ color: '#667eea', mb: { xs: 1, sm: 2 }, '& svg': { fontSize: { xs: '1.5rem', sm: '2rem' } } }}>
                      {stat.icon}
                    </Box>
                    <Typography
                      variant="h3"
                      className="stats-counter"
                      sx={{
                        fontFamily: 'Poppins',
                        fontWeight: 700,
                        color: '#667eea',
                        mb: 1,
                        fontSize: { xs: '1.5rem', sm: '2rem', md: '3rem' },
                      }}
                    >
                      {stat.prefix}{formatNumber(stat.value)}
                    </Typography>
                    <Typography variant="body1" color="text.secondary" sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}>
                      {stat.label}
                    </Typography>
                  </Card>
                </motion.div>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* Features Section */}
      <Box sx={{ py: 10 }}>
        <Container maxWidth="lg">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <Typography
              variant="h3"
              align="center"
              sx={{
                fontFamily: 'Poppins',
                fontWeight: 600,
                mb: 2,
                color: 'text.primary',
                fontSize: { xs: '1.75rem', sm: '2.5rem', md: '3rem' },
              }}
            >
              Why Choose DonorConnect?
            </Typography>
            <Typography
              variant="h6"
              align="center"
              color="text.secondary"
              sx={{ mb: 6, maxWidth: 600, mx: 'auto', fontSize: { xs: '0.875rem', sm: '1rem', md: '1.25rem' }, px: { xs: 2, sm: 0 } }}
            >
              Experience the future of charitable giving with our cutting-edge features
            </Typography>
          </motion.div>

          <Grid container spacing={4}>
            {features.map((feature, index) => (
              <Grid item xs={12} md={6} key={feature.title}>
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                >
                  <Card
                    className="feature-card"
                    sx={{
                      p: { xs: 3, sm: 4 },
                      height: '100%',
                      border: '1px solid',
                      borderColor: 'grey.200',
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: { xs: 2, sm: 3 }, flexDirection: { xs: 'column', sm: 'row' } }}>
                      <Avatar
                        sx={{
                          backgroundColor: feature.color,
                          width: { xs: 48, sm: 56 },
                          height: { xs: 48, sm: 56 },
                        }}
                      >
                        {feature.icon}
                      </Avatar>
                      <Box>
                        <Typography
                          variant="h5"
                          sx={{
                            fontWeight: 600,
                            mb: 2,
                            color: 'text.primary',
                            fontSize: { xs: '1.25rem', sm: '1.5rem' },
                          }}
                        >
                          {feature.title}
                        </Typography>
                        <Typography variant="body1" color="text.secondary" sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}>
                          {feature.description}
                        </Typography>
                      </Box>
                    </Box>
                  </Card>
                </motion.div>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* Testimonials Section */}
      <Box sx={{ py: 10, backgroundColor: 'grey.50' }}>
        <Container maxWidth="lg">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <Typography
              variant="h3"
              align="center"
              sx={{
                fontFamily: 'Poppins',
                fontWeight: 600,
                mb: 2,
                color: 'text.primary',
                fontSize: { xs: '1.75rem', sm: '2.5rem', md: '3rem' },
              }}
            >
              Trusted by Thousands
            </Typography>
            <Typography
              variant="h6"
              align="center"
              color="text.secondary"
              sx={{ mb: 6, fontSize: { xs: '0.875rem', sm: '1rem', md: '1.25rem' } }}
            >
              See what our community has to say
            </Typography>
          </motion.div>

          <Grid container spacing={4}>
            {testimonials.map((testimonial, index) => (
              <Grid item xs={12} md={4} key={testimonial.name}>
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: index * 0.2 }}
                >
                  <Card
                    sx={{
                      p: { xs: 3, sm: 4 },
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    <Typography
                      variant="body1"
                      sx={{
                        mb: 3,
                        fontStyle: 'italic',
                        flexGrow: 1,
                        lineHeight: 1.6,
                        fontSize: { xs: '0.875rem', sm: '1rem' },
                      }}
                    >
                      "{testimonial.quote}"
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Avatar src={testimonial.avatar} alt={testimonial.name} />
                      <Box>
                        <Typography variant="subtitle1" fontWeight={600}>
                          {testimonial.name}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {testimonial.role}
                        </Typography>
                      </Box>
                    </Box>
                  </Card>
                </motion.div>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* CTA Section */}
      <Box
        sx={{
          py: 10,
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
        }}
      >
        <Container maxWidth="md">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <Typography
              variant="h3"
              align="center"
              sx={{
                fontFamily: 'Poppins',
                fontWeight: 600,
                mb: 3,
                fontSize: { xs: '1.75rem', sm: '2.5rem', md: '3rem' },
                px: { xs: 2, sm: 0 },
              }}
            >
              Ready to Make a Difference?
            </Typography>
            <Typography
              variant="h6"
              align="center"
              sx={{ mb: 4, opacity: 0.9, fontSize: { xs: '0.875rem', sm: '1rem', md: '1.25rem' }, px: { xs: 2, sm: 0 } }}
            >
              Join thousands of donors and NGOs creating positive change together
            </Typography>
            <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, flexDirection: { xs: 'column', sm: 'row' }, px: { xs: 2, sm: 0 } }}>
              <Button
                variant="contained"
                size="large"
                onClick={() => navigate('/register?role=donor')}
                sx={{
                  backgroundColor: 'white',
                  color: '#667eea',
                  px: { xs: 3, sm: 4 },
                  py: 1.5,
                  fontSize: { xs: '1rem', sm: '1.1rem' },
                  fontWeight: 600,
                  width: { xs: '100%', sm: 'auto' },
                  '&:hover': {
                    backgroundColor: 'rgba(255, 255, 255, 0.9)',
                  },
                }}
              >
                Become a Donor
              </Button>
              <Button
                variant="outlined"
                size="large"
                onClick={() => navigate('/register?role=ngo')}
                sx={{
                  borderColor: 'white',
                  color: 'white',
                  px: { xs: 3, sm: 4 },
                  py: 1.5,
                  fontSize: { xs: '1rem', sm: '1.1rem' },
                  fontWeight: 600,
                  width: { xs: '100%', sm: 'auto' },
                  '&:hover': {
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  },
                }}
              >
                Register NGO
              </Button>
            </Box>
          </motion.div>
        </Container>
      </Box>
    </Box>
  );
};

export default Home;
