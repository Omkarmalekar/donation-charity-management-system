require('dotenv').config({ path: require('path').join(__dirname, '.env') });

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

// Import routes
const authRoutes = require('./routes/auth');
const donorRoutes = require('./routes/donor');
const ngoRoutes = require('./routes/ngo');
const donationRoutes = require('./routes/donation');
const donationsRoutes = require('./routes/donations'); // New comprehensive donations routes
const adminRoutes = require('./routes/admin');
const communicationRoutes = require('./routes/communication');
const analyticsRoutes = require('./routes/analytics');
const blockchainRoutes = require('./routes/blockchain');
const messagesRoutes = require('./routes/messages');
const reviewsRoutes = require('./routes/reviews');

// Import services
const recurringScheduler = require('./services/RecurringPaymentScheduler');
const scheduledPaymentProcessor = require('./services/ScheduledPaymentProcessor');
const emailService = require('./services/emailService');

const app = express();
const server = http.createServer(app);
const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:3002',
  'http://localhost:5173', // Vite default
];

const io = socketIo(server, {
  cors: {
    origin: process.env.NODE_ENV === 'production' ? false : allowedOrigins,
    methods: ["GET", "POST"]
  }
});

// Trust proxy for rate limiting
app.set('trust proxy', 1);

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.NODE_ENV === 'production' ? false : function (origin, callback) {
    if (!origin || allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'production' ? 100 : 1000, // Higher limit for development
  standardHeaders: true,
  legacyHeaders: false,
  trustProxy: true, // Trust proxy headers
  keyGenerator: (req) => {
    return req.ip || req.connection.remoteAddress || 'unknown';
  }
});
app.use(limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve uploaded files statically with CORS headers
app.use('/uploads', (req, res, next) => {
  const origin = req.headers.origin;
  if (allowedOrigins.includes(origin)) {
    res.header('Access-Control-Allow-Origin', origin);
  } else {
    res.header('Access-Control-Allow-Origin', 'http://localhost:3000');
  }
  res.header('Access-Control-Allow-Methods', 'GET');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  res.header('Cross-Origin-Resource-Policy', 'cross-origin');
  next();
}, express.static(path.join(__dirname, 'uploads')));

console.log('📁 Static file serving enabled for /uploads');
console.log('📂 Upload directory:', path.join(__dirname, 'uploads'));

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/donor-ngo-platform', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
  .then(() => console.log('✅ MongoDB connected successfully'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

// Socket.io for real-time communication
io.on('connection', (socket) => {
  console.log('👤 User connected:', socket.id);

  socket.on('join-room', (roomId) => {
    socket.join(roomId);
    console.log(`User ${socket.id} joined room ${roomId}`);
  });

  socket.on('send-message', (data) => {
    socket.to(data.roomId).emit('receive-message', data);
  });

  // Removed: This was broadcasting donation notifications to ALL users
  // Proper notifications are now handled in donation routes with role-based targeting
  // socket.on('donation-update', (data) => {
  //   io.emit('donation-notification', data);
  // });

  socket.on('disconnect', () => {
    console.log('👤 User disconnected:', socket.id);
  });
});

// Make io accessible to routes
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Routes
app.use('/api/health', require('./routes/health'));
app.use('/api/public', require('./routes/public'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/donor', require('./routes/donor'));
app.use('/api/ngo', require('./routes/ngo'));
app.use('/api/donation', require('./routes/donation'));
app.use('/api/donations', donationsRoutes); // New comprehensive donations routes
app.use('/api/admin', adminRoutes);
app.use('/api/communication', require('./routes/communication'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/blockchain', require('./routes/blockchain'));
app.use('/api/messages', messagesRoutes);
app.use('/api/reviews', reviewsRoutes);


// Error handling middleware
app.use((err, req, res, next) => {
  console.error('🚨 Error:', err.stack);
  res.status(500).json({
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : {}
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);

  // Check email service configuration
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    console.log('📧 Email service configured and ready');
  } else {
    console.log('⚠️  Email service not configured - emails will be skipped');
    console.log('   Add SMTP_USER and SMTP_PASS to .env to enable emails');
  }

  // Start recurring payment scheduler
  recurringScheduler.start();
  console.log('⏰ Recurring payment scheduler started');

  // Start scheduled payment processor
  scheduledPaymentProcessor.start();
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  recurringScheduler.stop();
  server.close(() => {
    console.log('HTTP server closed');
    mongoose.connection.close(false, () => {
      console.log('MongoDB connection closed');
      process.exit(0);
    });
  });
});
