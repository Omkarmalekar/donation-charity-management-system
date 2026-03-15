import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  connected: false,
  socketId: null,
  activeRooms: [],
  messages: {},
  notifications: [],
  onlineUsers: [],
  connectionError: null,
};

const socketSlice = createSlice({
  name: 'socket',
  initialState,
  reducers: {
    setConnected: (state, action) => {
      state.connected = action.payload;
      if (!action.payload) {
        state.socketId = null;
        state.activeRooms = [];
        state.onlineUsers = [];
      }
    },
    setSocketId: (state, action) => {
      state.socketId = action.payload;
    },
    setConnectionError: (state, action) => {
      state.connectionError = action.payload;
    },
    joinRoom: (state, action) => {
      const roomId = action.payload;
      if (!state.activeRooms.includes(roomId)) {
        state.activeRooms.push(roomId);
      }
      if (!state.messages[roomId]) {
        state.messages[roomId] = [];
      }
    },
    leaveRoom: (state, action) => {
      const roomId = action.payload;
      state.activeRooms = state.activeRooms.filter(id => id !== roomId);
    },
    addMessage: (state, action) => {
      const { roomId, message } = action.payload;
      if (!state.messages[roomId]) {
        state.messages[roomId] = [];
      }
      state.messages[roomId].push({
        ...message,
        timestamp: new Date().toISOString(),
        id: Date.now() + Math.random(),
      });
      
      // Keep only last 100 messages per room
      if (state.messages[roomId].length > 100) {
        state.messages[roomId] = state.messages[roomId].slice(-100);
      }
    },
    addNotification: (state, action) => {
      const notification = {
        ...action.payload,
        id: Date.now() + Math.random(),
        timestamp: new Date().toISOString(),
        read: false,
      };
      state.notifications.unshift(notification);
      
      // Keep only last 50 notifications
      if (state.notifications.length > 50) {
        state.notifications = state.notifications.slice(0, 50);
      }
    },
    markNotificationRead: (state, action) => {
      const notification = state.notifications.find(n => n.id === action.payload);
      if (notification) {
        notification.read = true;
      }
    },
    clearNotifications: (state) => {
      state.notifications = [];
    },
    updateOnlineUsers: (state, action) => {
      state.onlineUsers = action.payload;
    },
    addOnlineUser: (state, action) => {
      const user = action.payload;
      if (!state.onlineUsers.find(u => u.id === user.id)) {
        state.onlineUsers.push(user);
      }
    },
    removeOnlineUser: (state, action) => {
      const userId = action.payload;
      state.onlineUsers = state.onlineUsers.filter(u => u.id !== userId);
    },
    clearMessages: (state, action) => {
      if (action.payload) {
        // Clear messages for specific room
        delete state.messages[action.payload];
      } else {
        // Clear all messages
        state.messages = {};
      }
    },
  },
});

export const {
  setConnected,
  setSocketId,
  setConnectionError,
  joinRoom,
  leaveRoom,
  addMessage,
  addNotification,
  markNotificationRead,
  clearNotifications,
  updateOnlineUsers,
  addOnlineUser,
  removeOnlineUser,
  clearMessages,
} = socketSlice.actions;

export default socketSlice.reducer;
