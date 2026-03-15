import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Container,
  Typography,
  Card,
  Grid,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Avatar,
  TextField,
  IconButton,
  Badge,
  Divider,
  Paper,
  CircularProgress,
  Alert,
} from '@mui/material';
import { Send, Chat as ChatIcon } from '@mui/icons-material';
import { motion } from 'framer-motion';
import api from '../../services/api';
import { formatDistanceToNow } from 'date-fns';

const Messages = () => {
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    if (selectedConversation) {
      fetchMessages(selectedConversation.conversationWith._id);
    }
  }, [selectedConversation]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchConversations = async () => {
    try {
      setLoading(true);
      const response = await api.get('/messages/conversations');
      setConversations(response.data);
      
      // Auto-select first conversation if available
      if (response.data.length > 0) {
        setSelectedConversation(response.data[0]);
      }
    } catch (err) {
      console.error('Error fetching conversations:', err);
      setError('Failed to load conversations');
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (ngoId) => {
    try {
      const response = await api.get(`/messages/${ngoId}`);
      setMessages(response.data);
    } catch (err) {
      console.error('Error fetching messages:', err);
      setError('Failed to load messages');
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation) return;

    try {
      setSending(true);
      await api.post('/messages/send', {
        recipientId: selectedConversation.conversationWith._id,
        recipientType: 'ngo',
        content: newMessage,
        category: 'general',
      });

      setNewMessage('');
      // Refresh messages
      await fetchMessages(selectedConversation.conversationWith._id);
      // Refresh conversations to update last message
      await fetchConversations();
    } catch (err) {
      console.error('Error sending message:', err);
      alert('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
          <ChatIcon sx={{ fontSize: 40, color: 'primary.main' }} />
          <Typography variant="h4" sx={{ fontWeight: 600 }}>
            Messages
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {conversations.length === 0 ? (
          <Card>
            <Box sx={{ p: 8, textAlign: 'center' }}>
              <ChatIcon sx={{ fontSize: 80, color: 'text.disabled', mb: 2 }} />
              <Typography variant="h6" color="text.secondary">
                No conversations yet
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Start a conversation by visiting an NGO profile and sending them a message
              </Typography>
            </Box>
          </Card>
        ) : (
          <Grid container spacing={2} sx={{ height: 'calc(100vh - 250px)' }}>
            {/* Conversations List */}
            <Grid item xs={12} md={4}>
              <Card sx={{ height: '100%', overflow: 'auto' }}>
                <List>
                  {conversations.map((conv, index) => (
                    <React.Fragment key={conv.conversationWith._id}>
                      <ListItem
                        button
                        selected={selectedConversation?.conversationWith._id === conv.conversationWith._id}
                        onClick={() => setSelectedConversation(conv)}
                        sx={{
                          '&.Mui-selected': {
                            backgroundColor: 'action.selected',
                          },
                        }}
                      >
                        <ListItemAvatar>
                          <Badge
                            badgeContent={conv.unreadCount}
                            color="primary"
                            invisible={conv.unreadCount === 0}
                          >
                            <Avatar sx={{ bgcolor: 'primary.main' }}>
                              {conv.conversationWith.organizationName?.charAt(0)}
                            </Avatar>
                          </Badge>
                        </ListItemAvatar>
                        <ListItemText
                          primary={conv.conversationWith.organizationName}
                          secondary={
                            <Typography
                              variant="body2"
                              color="text.secondary"
                              sx={{
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {conv.lastMessage.content}
                            </Typography>
                          }
                        />
                        <Typography variant="caption" color="text.secondary">
                          {formatDistanceToNow(new Date(conv.lastMessage.createdAt), { addSuffix: true })}
                        </Typography>
                      </ListItem>
                      {index < conversations.length - 1 && <Divider />}
                    </React.Fragment>
                  ))}
                </List>
              </Card>
            </Grid>

            {/* Messages Area */}
            <Grid item xs={12} md={8}>
              <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                {selectedConversation ? (
                  <>
                    {/* Header */}
                    <Box
                      sx={{
                        p: 2,
                        borderBottom: 1,
                        borderColor: 'divider',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 2,
                      }}
                    >
                      <Avatar sx={{ bgcolor: 'primary.main' }}>
                        {selectedConversation.conversationWith.organizationName?.charAt(0)}
                      </Avatar>
                      <Box>
                        <Typography variant="h6">
                          {selectedConversation.conversationWith.organizationName}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {selectedConversation.conversationWith.description?.substring(0, 60)}...
                        </Typography>
                      </Box>
                    </Box>

                    {/* Messages */}
                    <Box sx={{ flex: 1, overflow: 'auto', p: 2 }}>
                      {messages.length === 0 ? (
                        <Box sx={{ textAlign: 'center', py: 4 }}>
                          <Typography variant="body2" color="text.secondary">
                            No messages yet. Start the conversation!
                          </Typography>
                        </Box>
                      ) : (
                        messages.map((msg) => {
                          const isOwnMessage = msg.senderType === 'donor';
                          return (
                            <Box
                              key={msg._id}
                              sx={{
                                display: 'flex',
                                justifyContent: isOwnMessage ? 'flex-end' : 'flex-start',
                                mb: 2,
                              }}
                            >
                              <Paper
                                sx={{
                                  p: 2,
                                  maxWidth: '70%',
                                  bgcolor: isOwnMessage ? 'primary.main' : 'grey.100',
                                  color: isOwnMessage ? 'white' : 'text.primary',
                                }}
                              >
                                <Typography variant="body1">{msg.content}</Typography>
                                <Typography
                                  variant="caption"
                                  sx={{
                                    display: 'block',
                                    mt: 0.5,
                                    opacity: 0.8,
                                  }}
                                >
                                  {formatDistanceToNow(new Date(msg.createdAt), { addSuffix: true })}
                                </Typography>
                              </Paper>
                            </Box>
                          );
                        })
                      )}
                      <div ref={messagesEndRef} />
                    </Box>

                    {/* Input */}
                    <Box sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <TextField
                          fullWidth
                          multiline
                          maxRows={4}
                          placeholder="Type a message..."
                          value={newMessage}
                          onChange={(e) => setNewMessage(e.target.value)}
                          onKeyPress={handleKeyPress}
                          disabled={sending}
                        />
                        <IconButton
                          color="primary"
                          onClick={handleSendMessage}
                          disabled={sending || !newMessage.trim()}
                        >
                          <Send />
                        </IconButton>
                      </Box>
                    </Box>
                  </>
                ) : (
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      height: '100%',
                    }}
                  >
                    <Typography variant="body1" color="text.secondary">
                      Select a conversation to view messages
                    </Typography>
                  </Box>
                )}
              </Card>
            </Grid>
          </Grid>
        )}
      </motion.div>
    </Container>
  );
};

export default Messages;
