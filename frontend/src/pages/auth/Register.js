import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  TextField,
  Button,
  Typography,
  Link,
  FormControl,
  FormLabel,
  RadioGroup,
  FormControlLabel,
  Radio,
  Stepper,
  Step,
  StepLabel,
  Alert,
  InputAdornment,
  IconButton,
} from '@mui/material';
import {
  Person,
  Email,
  Lock,
  Business,
  Visibility,
  VisibilityOff,
  CloudUpload,
  Description,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useDispatch, useSelector } from 'react-redux';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router-dom';
import { register as registerUser, clearError } from '../../store/slices/authSlice';

const schema = yup.object({
  firstName: yup.string().required('First name is required'),
  lastName: yup.string().required('Last name is required'),
  email: yup.string().email('Invalid email').required('Email is required'),
  password: yup.string().min(6, 'Password must be at least 6 characters').required('Password is required'),
  confirmPassword: yup.string()
    .oneOf([yup.ref('password'), null], 'Passwords must match')
    .required('Please confirm your password'),
  role: yup.string().oneOf(['donor', 'ngo']).required('Please select a role'),
  organizationName: yup.string().when('role', {
    is: 'ngo',
    then: (schema) => schema.required('Organization name is required for NGOs'),
    otherwise: (schema) => schema.notRequired(),
  }),
});

const steps = ['Choose Role', 'Personal Info', 'Account Details'];

const Register = () => {
  const [activeStep, setActiveStep] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [aadhaarFile, setAadhaarFile] = useState(null);
  const [ngoLicenseFile, setNgoLicenseFile] = useState(null);
  const [ngoAadhaarFile, setNgoAadhaarFile] = useState(null);
  const [searchParams] = useSearchParams();
  
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error } = useSelector((state) => state.auth);

  const defaultRole = searchParams.get('role') || '';

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
    setValue,
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      role: defaultRole,
    },
  });

  const watchedRole = watch('role');

  // Clear any existing errors when component mounts
  useEffect(() => {
    dispatch(clearError());
  }, [dispatch]);

  const onSubmit = async (data) => {
    // Create FormData to handle file upload
    const formData = new FormData();
    Object.keys(data).forEach(key => {
      formData.append(key, data[key]);
    });
    
    // Add Aadhaar file if uploaded and user is donor
    if (aadhaarFile && data.role === 'donor') {
      formData.append('aadhaarCard', aadhaarFile);
    }
    
    // Add NGO documents if uploaded and user is NGO
    if (data.role === 'ngo') {
      if (ngoLicenseFile) {
        formData.append('ngoLicense', ngoLicenseFile);
      }
      if (ngoAadhaarFile) {
        formData.append('ngoAadhaar', ngoAadhaarFile);
      }
    }
    
    const result = await dispatch(registerUser(formData));
    if (registerUser.fulfilled.match(result)) {
      navigate('/dashboard');
    }
  };

  const handleNext = () => {
    setActiveStep((prevActiveStep) => prevActiveStep + 1);
  };

  const handleBack = () => {
    setActiveStep((prevActiveStep) => prevActiveStep - 1);
  };

  const renderStepContent = (step) => {
    switch (step) {
      case 0:
        return (
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
          >
            <FormControl component="fieldset" fullWidth>
              <FormLabel component="legend" sx={{ mb: 2, fontWeight: 600 }}>
                I want to join as:
              </FormLabel>
              <RadioGroup
                value={watchedRole}
                onChange={(e) => setValue('role', e.target.value)}
              >
                <Card
                  variant="outlined"
                  sx={{
                    p: 2,
                    mb: 2,
                    cursor: 'pointer',
                    border: watchedRole === 'donor' ? 2 : 1,
                    borderColor: watchedRole === 'donor' ? 'primary.main' : 'grey.300',
                    '&:hover': { borderColor: 'primary.main' },
                  }}
                  onClick={() => setValue('role', 'donor')}
                >
                  <FormControlLabel
                    value="donor"
                    control={<Radio />}
                    label={
                      <Box>
                        <Typography variant="h6" sx={{ fontWeight: 600 }}>
                          Donor
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          I want to donate to verified NGOs and track my impact
                        </Typography>
                      </Box>
                    }
                  />
                </Card>

                <Card
                  variant="outlined"
                  sx={{
                    p: 2,
                    cursor: 'pointer',
                    border: watchedRole === 'ngo' ? 2 : 1,
                    borderColor: watchedRole === 'ngo' ? 'primary.main' : 'grey.300',
                    '&:hover': { borderColor: 'primary.main' },
                  }}
                  onClick={() => setValue('role', 'ngo')}
                >
                  <FormControlLabel
                    value="ngo"
                    control={<Radio />}
                    label={
                      <Box>
                        <Typography variant="h6" sx={{ fontWeight: 600 }}>
                          NGO
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          I represent an NGO and want to receive donations
                        </Typography>
                      </Box>
                    }
                  />
                </Card>
              </RadioGroup>
              {errors.role && (
                <Typography variant="body2" color="error" sx={{ mt: 1 }}>
                  {errors.role.message}
                </Typography>
              )}
            </FormControl>
          </motion.div>
        );

      case 1:
        return (
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
          >
            <TextField
              fullWidth
              label="First Name"
              margin="normal"
              {...register('firstName')}
              error={!!errors.firstName}
              helperText={errors.firstName?.message}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Person color="action" />
                  </InputAdornment>
                ),
              }}
            />

            <TextField
              fullWidth
              label="Last Name"
              margin="normal"
              {...register('lastName')}
              error={!!errors.lastName}
              helperText={errors.lastName?.message}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Person color="action" />
                  </InputAdornment>
                ),
              }}
            />

            {watchedRole === 'ngo' && (
              <>
                <TextField
                  fullWidth
                  label="Organization Name"
                  margin="normal"
                  {...register('organizationName')}
                  error={!!errors.organizationName}
                  helperText={errors.organizationName?.message}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Business color="action" />
                      </InputAdornment>
                    ),
                  }}
                />
                
                {/* NGO License Upload */}
                <Box sx={{ mt: 2 }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    Upload NGO License/Registration Certificate (Required)
                  </Typography>
                  <Button
                    variant="outlined"
                    component="label"
                    fullWidth
                    startIcon={ngoLicenseFile ? <Description /> : <CloudUpload />}
                    sx={{ 
                      py: 1.5, 
                      justifyContent: 'flex-start',
                      color: ngoLicenseFile ? 'success.main' : 'inherit',
                      borderColor: ngoLicenseFile ? 'success.main' : 'inherit'
                    }}
                  >
                    {ngoLicenseFile ? ngoLicenseFile.name : 'Choose License Document'}
                    <input
                      type="file"
                      hidden
                      accept="image/*,.pdf"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          setNgoLicenseFile(e.target.files[0]);
                        }
                      }}
                    />
                  </Button>
                  {ngoLicenseFile && (
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                      File selected: {(ngoLicenseFile.size / 1024 / 1024).toFixed(2)} MB
                    </Typography>
                  )}
                </Box>
                
                {/* NGO Representative Aadhaar Upload */}
                <Box sx={{ mt: 2 }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    Upload Representative's Aadhaar Card (Required)
                  </Typography>
                  <Button
                    variant="outlined"
                    component="label"
                    fullWidth
                    startIcon={ngoAadhaarFile ? <Description /> : <CloudUpload />}
                    sx={{ 
                      py: 1.5, 
                      justifyContent: 'flex-start',
                      color: ngoAadhaarFile ? 'success.main' : 'inherit',
                      borderColor: ngoAadhaarFile ? 'success.main' : 'inherit'
                    }}
                  >
                    {ngoAadhaarFile ? ngoAadhaarFile.name : 'Choose Aadhaar Card'}
                    <input
                      type="file"
                      hidden
                      accept="image/*,.pdf"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          setNgoAadhaarFile(e.target.files[0]);
                        }
                      }}
                    />
                  </Button>
                  {ngoAadhaarFile && (
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                      File selected: {(ngoAadhaarFile.size / 1024 / 1024).toFixed(2)} MB
                    </Typography>
                  )}
                  <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                    Accepted formats: JPG, PNG, PDF (Max 5MB)
                  </Typography>
                </Box>
              </>
            )}
            
            {watchedRole === 'donor' && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  Upload Aadhaar Card (Required for KYC)
                </Typography>
                <Button
                  variant="outlined"
                  component="label"
                  fullWidth
                  startIcon={aadhaarFile ? <Description /> : <CloudUpload />}
                  sx={{ 
                    py: 1.5, 
                    justifyContent: 'flex-start',
                    color: aadhaarFile ? 'success.main' : 'inherit',
                    borderColor: aadhaarFile ? 'success.main' : 'inherit'
                  }}
                >
                  {aadhaarFile ? aadhaarFile.name : 'Choose Aadhaar Card'}
                  <input
                    type="file"
                    hidden
                    accept="image/*,.pdf"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setAadhaarFile(e.target.files[0]);
                      }
                    }}
                  />
                </Button>
                {aadhaarFile && (
                  <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                    File selected: {(aadhaarFile.size / 1024 / 1024).toFixed(2)} MB
                  </Typography>
                )}
                <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                  Accepted formats: JPG, PNG, PDF (Max 5MB)
                </Typography>
              </Box>
            )}
          </motion.div>
        );

      case 2:
        return (
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
          >
            <TextField
              fullWidth
              label="Email Address"
              type="email"
              margin="normal"
              {...register('email')}
              error={!!errors.email}
              helperText={errors.email?.message}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Email color="action" />
                  </InputAdornment>
                ),
              }}
            />

            <TextField
              fullWidth
              label="Password"
              type={showPassword ? 'text' : 'password'}
              margin="normal"
              {...register('password')}
              error={!!errors.password}
              helperText={errors.password?.message}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Lock color="action" />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowPassword(!showPassword)}
                      edge="end"
                    >
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />

            <TextField
              fullWidth
              label="Confirm Password"
              type={showConfirmPassword ? 'text' : 'password'}
              margin="normal"
              {...register('confirmPassword')}
              error={!!errors.confirmPassword}
              helperText={errors.confirmPassword?.message}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Lock color="action" />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      edge="end"
                    >
                      {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
          </motion.div>
        );

      default:
        return null;
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        p: 2,
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Card
          sx={{
            maxWidth: 500,
            width: '100%',
            backdropFilter: 'blur(10px)',
            background: 'rgba(255, 255, 255, 0.95)',
          }}
        >
          <CardContent sx={{ p: 4 }}>
            <Box textAlign="center" mb={3}>
              <Typography
                variant="h4"
                sx={{
                  fontFamily: 'Poppins',
                  fontWeight: 700,
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  mb: 1,
                }}
              >
                Join DonorConnect
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Create your account and start making a difference
              </Typography>
            </Box>

            <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
              {steps.map((label) => (
                <Step key={label}>
                  <StepLabel>{label}</StepLabel>
                </Step>
              ))}
            </Stepper>

            {error && (
              <Alert severity="error" sx={{ mb: 3 }}>
                {error}
              </Alert>
            )}

            <form onSubmit={handleSubmit(onSubmit)}>
              {renderStepContent(activeStep)}

              <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
                <Button
                  disabled={activeStep === 0}
                  onClick={handleBack}
                  variant="outlined"
                >
                  Back
                </Button>

                {activeStep === steps.length - 1 ? (
                  <Button
                    type="submit"
                    variant="contained"
                    disabled={loading}
                    sx={{
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      '&:hover': {
                        background: 'linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%)',
                      },
                    }}
                  >
                    {loading ? 'Creating Account...' : 'Create Account'}
                  </Button>
                ) : (
                  <Button
                    onClick={handleNext}
                    variant="contained"
                    disabled={!watchedRole && activeStep === 0}
                    sx={{
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      '&:hover': {
                        background: 'linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%)',
                      },
                    }}
                  >
                    Next
                  </Button>
                )}
              </Box>
            </form>

            <Box textAlign="center" mt={3}>
              <Typography variant="body2" color="text.secondary">
                Already have an account?{' '}
                <Link
                  component={RouterLink}
                  to="/login"
                  sx={{
                    color: 'primary.main',
                    textDecoration: 'none',
                    fontWeight: 600,
                  }}
                >
                  Sign in here
                </Link>
              </Typography>
            </Box>
          </CardContent>
        </Card>
      </motion.div>
    </Box>
  );
};

export default Register;
