import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import io from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCounts, setUnreadCounts] = useState({}); // { [transactionId]: count }
  const { user, token, API_URL } = useAuth();

  // Pull persisted notifications from the DB so unread alerts survive being
  // offline, logging out, or just refreshing the page.
  const fetchNotifications = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/notifications`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setNotifications(data.data);
        setUnreadCounts(data.unreadCounts || {});
      }
    } catch (err) {
      console.error('Error fetching notifications:', err);
    }
  }, [token, API_URL]);

  useEffect(() => {
    if (user) {
      fetchNotifications();
    }
  }, [user, fetchNotifications]);

  useEffect(() => {
    if (!user) {
      setSocket((prev) => {
        if (prev) prev.disconnect();
        return null;
      });
      setNotifications([]);
      setUnreadCounts({});
      return;
    }

    // Connect to WebSocket server with JWT auth handshake
    const newSocket = io('http://localhost:5000', {
      auth: {
        token: `Bearer ${token}`
      }
    });
    setSocket(newSocket);

    // Join user room for private backend push alerts
    newSocket.emit('join_user', user._id);

    // Live status-change notifications arrive here already persisted server-side
    newSocket.on('notification', (notif) => {
      setNotifications(prev => [notif, ...prev]);
      setUnreadCounts(prev => ({
        ...prev,
        [notif.transactionId]: (prev[notif.transactionId] || 0) + 1
      }));
    });

    // Live chat notifications, same deal — already saved in the DB by the server
    newSocket.on('chat_notification', (notif) => {
      setNotifications(prev => [notif, ...prev]);
      setUnreadCounts(prev => ({
        ...prev,
        [notif.transactionId]: (prev[notif.transactionId] || 0) + 1
      }));
    });

    return () => {
      newSocket.disconnect();
    };
  }, [user]);

  const markNotificationRead = async (id) => {
    // Optimistic UI update
    setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));

    try {
      await fetch(`${API_URL}/notifications/${id}/read`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
    } catch (err) {
      console.error('Error marking notification read:', err);
    }
  };

  // Marks all unread notifications for a given transaction as read (used when
  // a user opens that transaction's chat/portal) and clears its badge count.
  const markTransactionRead = async (transactionId) => {
    setNotifications(prev => prev.map(n => n.transactionId === transactionId ? { ...n, isRead: true } : n));
    setUnreadCounts(prev => {
      const next = { ...prev };
      delete next[transactionId];
      return next;
    });

    try {
      await fetch(`${API_URL}/notifications/read-all`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ transactionId })
      });
    } catch (err) {
      console.error('Error marking transaction notifications read:', err);
    }
  };

  // Dismiss from the bell dropdown without necessarily marking read elsewhere
  const clearNotification = (id) => {
    const notif = notifications.find(n => n._id === id);
    setNotifications(prev => prev.filter(n => n._id !== id));
    if (notif && !notif.isRead) {
      markNotificationRead(id);
    }
  };

  const totalUnread = notifications.filter(n => !n.isRead).length;

  return (
    <SocketContext.Provider value={{
      socket,
      notifications,
      unreadCounts,
      totalUnread,
      clearNotification,
      markNotificationRead,
      markTransactionRead,
      refreshNotifications: fetchNotifications
    }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
export default SocketContext;

