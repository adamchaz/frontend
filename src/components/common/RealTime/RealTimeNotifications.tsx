/**
 * RealTimeNotifications Component - Live Notification System
 * 
 * Displays real-time notifications with different priority levels:
 * - Toast notifications for immediate alerts
 * - Persistent notification center for important updates
 * - Real-time asset price changes and portfolio updates
 * - System alerts and calculation completion notifications
 * 
 * Part of CLO Management System - TASK 12: Real-time Data and WebSocket Integration
 */
import React, { useState, useMemo } from 'react';
import {
  Box,
  Badge,
  IconButton,
  Drawer,
  Typography,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemSecondaryAction,
  Button,
  Chip,
  Alert,
  Divider,
  Tooltip,
  Paper,
  Stack,
  Avatar,
} from '@mui/material';
import {
  Notifications,
  NotificationsActive,
  Close,
  CheckCircle,
  Warning,
  Error,
  Info,
  TrendingUp,
  TrendingDown,
  AccountBalance,
  Assessment,
  Schedule,
  Clear,
  MarkAsUnread,
} from '@mui/icons-material';
import { format, formatDistanceToNow } from 'date-fns';
import { useSystemAlerts, useRealTimeAssets } from '../../../hooks/useRealTimeData';

interface RealTimeNotificationsProps {
  maxVisible?: number;
  autoHideDelay?: number;
  showAssetUpdates?: boolean;
}

const RealTimeNotifications: React.FC<RealTimeNotificationsProps> = ({
  maxVisible = 5,
  autoHideDelay = 5000,
  showAssetUpdates = true,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showToasts, setShowToasts] = useState(true);
  
  const {
    alerts,
    unreadCount,
    markAsRead,
    markAllAsRead,
    dismissAlert,
    clearAll,
    getCriticalAlerts,
  } = useSystemAlerts();

  const {
    assetUpdates,
    clearUpdates,
  } = useRealTimeAssets();

  // Combine alerts and asset updates for unified display
  const allNotifications = useMemo(() => {
    const notifications = [...alerts];
    
    if (showAssetUpdates) {
      const assetNotifications = assetUpdates.slice(0, 10).map(update => ({
        id: `asset_${update.assetId}_${update.lastUpdate}`,
        type: update.priceChange > 0 ? 'success' : update.priceChange < 0 ? 'warning' : 'info',
        title: `${update.cusip} Price Update`,
        message: `Price ${update.priceChange > 0 ? 'increased' : 'decreased'} by ${Math.abs(update.priceChange).toFixed(2)}% to $${update.newPrice.toFixed(2)}`,
        timestamp: update.lastUpdate,
        category: 'asset' as const,
        severity: Math.abs(update.priceChange) > 10 ? 'high' : Math.abs(update.priceChange) > 5 ? 'medium' : 'low',
        autoHide: true,
      }));
      
      notifications.push(...assetNotifications as any);
    }
    
    return notifications.sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }, [alerts, assetUpdates, showAssetUpdates]);

  const criticalAlerts = getCriticalAlerts();
  const hasUnread = unreadCount > 0 || criticalAlerts.length > 0;

  const getNotificationIcon = (type: string, category: string) => {
    if (category === 'asset') {
      return <AccountBalance />;
    }
    
    switch (type) {
      case 'success':
        return <CheckCircle color="success" />;
      case 'warning':
        return <Warning color="warning" />;
      case 'error':
        return <Error color="error" />;
      default:
        return <Info color="info" />;
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'success':
        return 'success';
      case 'warning':
        return 'warning';
      case 'error':
        return 'error';
      default:
        return 'info';
    }
  };

  const getSeverityChip = (severity: string) => {
    const config = {
      critical: { color: 'error' as const, label: 'Critical' },
      high: { color: 'error' as const, label: 'High' },
      medium: { color: 'warning' as const, label: 'Medium' },
      low: { color: 'default' as const, label: 'Low' },
    };
    
    const severityConfig = config[severity as keyof typeof config] || config.low;
    
    return (
      <Chip
        label={severityConfig.label}
        color={severityConfig.color}
        size="small"
        variant="outlined"
      />
    );
  };

  const handleToggleDrawer = () => {
    setDrawerOpen(!drawerOpen);
  };

  const handleMarkAllRead = () => {
    markAllAsRead();
    clearUpdates();
  };

  const handleClearAll = () => {
    clearAll();
    clearUpdates();
  };

  return (
    <>
      {/* Notification Icon Button */}
      <Tooltip title="Notifications">
        <IconButton 
          onClick={handleToggleDrawer}
          color={hasUnread ? 'primary' : 'default'}
        >
          <Badge 
            badgeContent={unreadCount} 
            color="error"
            overlap="circular"
            anchorOrigin={{
              vertical: 'top',
              horizontal: 'right',
            }}
          >
            {hasUnread ? <NotificationsActive /> : <Notifications />}
          </Badge>
        </IconButton>
      </Tooltip>

      {/* Critical Alerts Toast */}
      {showToasts && criticalAlerts.length > 0 && (
        <Box
          sx={{
            position: 'fixed',
            top: 80,
            right: 16,
            zIndex: 1400,
            maxWidth: 400,
          }}
        >
          <Stack spacing={1}>
            {criticalAlerts.slice(0, maxVisible).map((alert) => (
              <Alert
                key={alert.id}
                severity={getNotificationColor(alert.type)}
                action={
                  <IconButton
                    size="small"
                    onClick={() => dismissAlert(alert.id)}
                  >
                    <Close fontSize="small" />
                  </IconButton>
                }
                sx={{ 
                  boxShadow: 3,
                  '& .MuiAlert-message': {
                    width: '100%',
                  },
                }}
              >
                <Box>
                  <Typography variant="body2" fontWeight={600}>
                    {alert.title}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {alert.message}
                  </Typography>
                </Box>
              </Alert>
            ))}
          </Stack>
        </Box>
      )}

      {/* Notification Drawer */}
      <Drawer
        anchor="right"
        open={drawerOpen}
        onClose={handleToggleDrawer}
        PaperProps={{
          sx: { width: 400 },
        }}
      >
        <Box sx={{ p: 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6">
              Notifications ({unreadCount})
            </Typography>
            <Box>
              <Tooltip title="Mark All Read">
                <IconButton size="small" onClick={handleMarkAllRead}>
                  <MarkAsUnread fontSize="small" />
                </IconButton>
              </Tooltip>
              <Tooltip title="Clear All">
                <IconButton size="small" onClick={handleClearAll}>
                  <Clear fontSize="small" />
                </IconButton>
              </Tooltip>
              <Tooltip title="Close">
                <IconButton size="small" onClick={handleToggleDrawer}>
                  <Close fontSize="small" />
                </IconButton>
              </Tooltip>
            </Box>
          </Box>

          {/* Toggle Controls */}
          <Box sx={{ mb: 2 }}>
            <Button
              size="small"
              variant={showToasts ? 'contained' : 'outlined'}
              onClick={() => setShowToasts(!showToasts)}
              sx={{ mr: 1 }}
            >
              Toast Alerts: {showToasts ? 'On' : 'Off'}
            </Button>
          </Box>

          <Divider sx={{ mb: 2 }} />
        </Box>

        {/* Notifications List */}
        {allNotifications.length === 0 ? (
          <Box sx={{ p: 3, textAlign: 'center' }}>
            <Notifications sx={{ fontSize: 48, color: 'text.disabled', mb: 2 }} />
            <Typography variant="body2" color="text.secondary">
              No notifications
            </Typography>
          </Box>
        ) : (
          <List sx={{ flex: 1, overflow: 'auto' }}>
            {allNotifications.map((notification, index) => (
              <React.Fragment key={notification.id}>
                <ListItem
                  alignItems="flex-start"
                  sx={{
                    bgcolor: notification.read ? 'transparent' : 'action.hover',
                    cursor: 'pointer',
                  }}
                  onClick={() => markAsRead(notification.id)}
                >
                  <ListItemIcon>
                    <Avatar sx={{ width: 32, height: 32 }}>
                      {getNotificationIcon(notification.type, notification.category)}
                    </Avatar>
                  </ListItemIcon>
                  
                  <ListItemText
                    primary={
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <Typography variant="body2" fontWeight={600}>
                          {notification.title}
                        </Typography>
                        {getSeverityChip(notification.severity)}
                      </Box>
                    }
                    secondary={
                      <Box>
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                          {notification.message}
                        </Typography>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 1 }}>
                          <Chip
                            label={notification.category}
                            size="small"
                            variant="outlined"
                          />
                          <Typography variant="caption" color="text.secondary">
                            {formatDistanceToNow(new Date(notification.timestamp), { addSuffix: true })}
                          </Typography>
                        </Box>
                      </Box>
                    }
                  />
                  
                  <ListItemSecondaryAction>
                    <IconButton
                      size="small"
                      onClick={(e) => {
                        e.stopPropagation();
                        dismissAlert(notification.id);
                      }}
                    >
                      <Close fontSize="small" />
                    </IconButton>
                  </ListItemSecondaryAction>
                </ListItem>
                
                {index < allNotifications.length - 1 && <Divider />}
              </React.Fragment>
            ))}
          </List>
        )}
      </Drawer>
    </>
  );
};

export default RealTimeNotifications;