import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { io } from 'socket.io-client';
import {
  setConnected,
  setSocketId,
  setConnectionError,
  addMessage,
  addNotification,
  updateOnlineUsers,
  addOnlineUser,
  removeOnlineUser,
  clearNotifications,
} from '../store/slices/socketSlice';
import { 
  addNotification as addUINotification, 
  clearNotifications as clearUINotifications 
} from '../store/slices/uiSlice';

export const useSocket = () => {
  const dispatch = useDispatch();
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const { connected } = useSelector((state) => state.socket);
  
  // Keep socket instance in ref instead of Redux
  const socketRef = useRef(null);
  const isConnectingRef = useRef(false);
  const hasInitializedRef = useRef(false);
  const connectionTimeoutRef = useRef(null);
  const lastConnectionAttemptRef = useRef(0);

  useEffect(() => {
    // Only attempt socket connection if user is authenticated and has valid data
    if (!isAuthenticated || !user?.id) {
      // Clean up any existing socket if user is not authenticated
      if (socketRef.current) {
        console.log('🔓 User not authenticated, disconnecting socket');
        socketRef.current.removeAllListeners();
        socketRef.current.disconnect();
        socketRef.current = null;
        isConnectingRef.current = false;
        hasInitializedRef.current = false;
        dispatch(setConnected(false));
        dispatch(setSocketId(null));
      }
      return;
    }

    // Debounce connection attempts to prevent rapid reconnections
    const now = Date.now();
    const timeSinceLastAttempt = now - lastConnectionAttemptRef.current;
    const minInterval = 5000; // Increased to 5 seconds between connection attempts
    
    // Prevent multiple connections and only connect when authenticated with user data
    if (!socketRef.current && !isConnectingRef.current) {
      
      // If too soon since last attempt, delay the connection
      if (timeSinceLastAttempt < minInterval) {
        const delay = minInterval - timeSinceLastAttempt;
        console.log(`⏳ Delaying socket connection by ${delay}ms to prevent rapid reconnections`);
        
        connectionTimeoutRef.current = setTimeout(() => {
          // Re-check conditions after delay
          if (isAuthenticated && user?.id && !socketRef.current && !isConnectingRef.current) {
            initializeSocket();
          }
        }, delay);
        
        return () => {
          if (connectionTimeoutRef.current) {
            clearTimeout(connectionTimeoutRef.current);
          }
        };
      } else {
        initializeSocket();
      }
    }
    
    function initializeSocket() {
      isConnectingRef.current = true;
      lastConnectionAttemptRef.current = Date.now();
      
      console.log('🔌 Initializing socket connection for user:', user.id);
      
      // Initialize socket connection with better configuration
      const newSocket = io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000', {
        auth: {
          token: localStorage.getItem('token'),
          userId: user.id,
          role: user.role,
        },
        transports: ['websocket', 'polling'],
        forceNew: false,
        reconnection: false, // Disable automatic reconnection to prevent loops
        timeout: 15000, // Increased connection timeout
        autoConnect: true,
      });

      // Store socket in ref
      socketRef.current = newSocket;

      // Connection events
      newSocket.on('connect', () => {
        console.log('✅ Socket connected:', newSocket.id);
        isConnectingRef.current = false;
        hasInitializedRef.current = true;
        dispatch(setConnected(true));
        dispatch(setSocketId(newSocket.id));
        dispatch(setConnectionError(null));
        
        // Auto-join user-specific room based on role
        console.log(`👤 User connecting - Role: ${user?.role}, ID: ${user?.id}`);
        
        if (user?.role === 'ngo' && user?.id) {
          const roomName = `ngo_${user.id}`;
          newSocket.emit('join-room', roomName);
          console.log(`🏠 NGO joined room: ${roomName}`);
          
          // Clear any existing wrong notifications for NGOs (aggressive cleanup)
          console.log('🧹 Clearing all notifications for NGO to remove any wrong notifications');
          dispatch(clearNotifications());
          dispatch(clearUINotifications());
        } else if (user?.role === 'donor' && user?.id) {
          const roomName = `donor_${user.id}`;
          newSocket.emit('join-room', roomName);
          console.log(`🏠 Donor joined room: ${roomName}`);
          
          // Clear any existing wrong notifications for donors (aggressive cleanup)
          console.log('🧹 Clearing all notifications for donor to remove any wrong donation notifications');
          dispatch(clearNotifications());
          dispatch(clearUINotifications());
          localStorage.setItem('cleared-wrong-notifications', 'true');
        } else {
          console.log(`⚠️ Unknown user role or missing ID: Role=${user?.role}, ID=${user?.id}`);
        }
      });

      newSocket.on('disconnect', (reason) => {
        console.log('❌ Socket disconnected:', reason);
        dispatch(setConnected(false));
        dispatch(setSocketId(null));
        
        // Don't immediately try to reconnect on client disconnect
        if (reason === 'io client disconnect') {
          isConnectingRef.current = false;
        }
      });

      newSocket.on('connect_error', (error) => {
        console.error('🚨 Socket connection error:', error);
        isConnectingRef.current = false;
        dispatch(setConnectionError(error.message));
        dispatch(setConnected(false));
      });

      newSocket.on('reconnect_attempt', (attemptNumber) => {
        console.log(`🔄 Socket reconnection attempt ${attemptNumber}`);
      });

      newSocket.on('reconnect_failed', () => {
        console.error('❌ Socket reconnection failed');
        isConnectingRef.current = false;
      });

      // Message events
      newSocket.on('receive-message', (data) => {
        dispatch(addMessage({
          roomId: data.roomId,
          message: data.message,
        }));
      });

      // Notification events
      newSocket.on('donation-notification', (data) => {
        console.log('🔔 DONATION NOTIFICATION DEBUG:');
        console.log('   - Data received:', data);
        console.log('   - User role:', user?.role);
        console.log('   - User ID:', user?.id);
        console.log('   - Socket ID:', newSocket.id);
        console.log('   - Donor name in notification:', data.donorName);
        
        // STRICT: Only show donation notifications to NGOs, NEVER to donors
        if (user?.role === 'ngo') {
          console.log('✅ Showing donation notification to NGO');
          dispatch(addNotification({
            type: 'donation',
            title: 'New Donation Received!',
            message: `You received a donation of ₹${data.amount} from ${data.donorName}`,
            data: data,
          }));

          dispatch(addUINotification({
            type: 'success',
            title: 'New Donation!',
            message: `₹${data.amount} received from ${data.donorName}`,
          }));
        } else {
          console.log('🚫 BLOCKED donation notification - This should NOT show to donors!');
          console.log('   - Blocked for user role:', user?.role);
          console.log('   - Notification data:', data);
          // Completely block any donation notifications from showing to non-NGO users
          return;
        }
      });

      // Add donation success notification for donors
      newSocket.on('donation-success', (data) => {
        console.log('✅ Donation success notification received:', data, 'User role:', user?.role);
        
        if (user?.role === 'donor') {
          dispatch(addUINotification({
            type: 'success',
            title: 'Donation Successful!',
            message: `Your donation of ₹${data.amount} to ${data.ngoName} was successful`,
          }));
        } else if (user?.role === 'ngo') {
          console.log('🚫 Blocked donation success notification for NGO - this should only go to donors');
        }
      });

      newSocket.on('impact-update', (data) => {
        dispatch(addNotification({
          type: 'impact',
          title: 'Impact Update Available',
          message: `New impact update for your donation to ${data.ngoName}`,
          data: data,
        }));

        dispatch(addUINotification({
          type: 'info',
          title: 'Impact Update',
          message: `New update from ${data.ngoName}`,
        }));
      });

      newSocket.on('verification-update', (data) => {
        dispatch(addNotification({
          type: 'verification',
          title: 'Verification Status Updated',
          message: `Your verification status has been updated to: ${data.status}`,
          data: data,
        }));

        dispatch(addUINotification({
          type: data.status === 'verified' ? 'success' : 'warning',
          title: 'Verification Update',
          message: `Status: ${data.status}`,
        }));
      });

      // User presence events
      newSocket.on('user-online', (userData) => {
        dispatch(addOnlineUser(userData));
      });

      newSocket.on('user-offline', (userId) => {
        dispatch(removeOnlineUser(userId));
      });

      newSocket.on('online-users', (users) => {
        dispatch(updateOnlineUsers(users));
      });

      // AI recommendation events
      newSocket.on('ai-recommendation', (data) => {
        dispatch(addNotification({
          type: 'recommendation',
          title: 'New AI Recommendation',
          message: `We found ${data.matches} NGOs that match your interests`,
          data: data,
        }));
      });

      // Blockchain events
      newSocket.on('blockchain-confirmation', (data) => {
        dispatch(addNotification({
          type: 'blockchain',
          title: 'Blockchain Confirmation',
          message: `Your donation has been confirmed on the blockchain`,
          data: data,
        }));

        dispatch(addUINotification({
          type: 'success',
          title: 'Blockchain Confirmed',
          message: 'Your donation is now on the blockchain',
        }));
      });

      // Campaign events
      newSocket.on('campaign-milestone', (data) => {
        dispatch(addNotification({
          type: 'milestone',
          title: 'Campaign Milestone Reached!',
          message: `${data.campaignName} has reached ${data.percentage}% of its goal`,
          data: data,
        }));
      });

      // Emergency alerts
      newSocket.on('emergency-alert', (data) => {
        dispatch(addNotification({
          type: 'emergency',
          title: 'Emergency Alert',
          message: data.message,
          data: data,
          priority: 'high',
        }));

        dispatch(addUINotification({
          type: 'error',
          title: 'Emergency Alert',
          message: data.message,
        }));
      });

      // Cleanup function for this socket instance
      return () => {
        console.log('🧹 Cleaning up socket connection');
        if (socketRef.current) {
          socketRef.current.removeAllListeners();
          socketRef.current.disconnect();
          socketRef.current = null;
        }
        isConnectingRef.current = false;
        hasInitializedRef.current = false;
        dispatch(setConnected(false));
        dispatch(setSocketId(null));
      };
    } // Close initializeSocket function

    // This cleanup is now handled at the top of the useEffect

    // Cleanup function for the useEffect
    return () => {
      if (connectionTimeoutRef.current) {
        clearTimeout(connectionTimeoutRef.current);
      }
    };
  }, [isAuthenticated, user?.id, user?.role, dispatch]);

  // Socket utility functions
  const joinRoom = (roomId) => {
    if (socketRef.current && connected) {
      socketRef.current.emit('join-room', roomId);
    }
  };

  const leaveRoom = (roomId) => {
    if (socketRef.current && connected) {
      socketRef.current.emit('leave-room', roomId);
    }
  };

  const sendMessage = (roomId, message) => {
    if (socketRef.current && connected) {
      socketRef.current.emit('send-message', {
        roomId,
        message: {
          ...message,
          senderId: user?.id,
          senderName: user?.profile?.firstName + ' ' + user?.profile?.lastName,
          timestamp: new Date().toISOString(),
        },
      });
    }
  };

  const emitDonationUpdate = (donationData) => {
    if (socketRef.current && connected) {
      socketRef.current.emit('donation-update', donationData);
    }
  };

  const emitTyping = (roomId, isTyping) => {
    if (socketRef.current && connected) {
      socketRef.current.emit('typing', { roomId, isTyping, userId: user?.id });
    }
  };

  return {
    socket: socketRef.current,
    connected,
    joinRoom,
    leaveRoom,
    sendMessage,
    emitDonationUpdate,
    emitTyping,
  };
};
