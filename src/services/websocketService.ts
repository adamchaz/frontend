import { store } from '../store';
import { cloApi } from '../store/api/cloApi';
import { authService } from './auth';

export interface WebSocketMessage {
  type: 'portfolio_update' | 'calculation_complete' | 'system_alert' | 'asset_update' | 'pong';
  payload: any;
  timestamp: string;
}

export interface WebSocketSubscription {
  id: string;
  channel: string;
  callback: (message: WebSocketMessage) => void;
}

/**
 * WebSocket service for real-time CLO system updates
 * Handles connection management, subscriptions, and automatic reconnection
 */
class WebSocketService {
  private ws: WebSocket | null = null;
  private subscriptions = new Map<string, WebSocketSubscription>();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000; // Start with 1 second
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private isConnected = false;
  private isConnecting = false;
  
  private readonly wsUrl = process.env.REACT_APP_WS_URL || 'ws://localhost:8000/ws';

  /**
   * Initialize WebSocket connection
   */
  async connect(): Promise<void> {
    if (this.isConnected || this.isConnecting) {
      return;
    }

    this.isConnecting = true;

    try {
      const token = authService.getAccessToken();
      if (!token) {
        throw new Error('No authentication token available');
      }

      // Create WebSocket connection with auth token
      const wsUrl = `${this.wsUrl}?token=${token}`;
      this.ws = new WebSocket(wsUrl);

      // Set up event listeners
      this.ws.onopen = this.handleOpen.bind(this);
      this.ws.onmessage = this.handleMessage.bind(this);
      this.ws.onclose = this.handleClose.bind(this);
      this.ws.onerror = this.handleError.bind(this);

      // Wait for connection to be established
      return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('WebSocket connection timeout'));
        }, 10000);

        this.ws!.onopen = (event) => {
          clearTimeout(timeout);
          this.handleOpen(event);
          resolve();
        };

        this.ws!.onerror = (event) => {
          clearTimeout(timeout);
          this.handleError(event);
          reject(new Error('WebSocket connection failed'));
        };
      });
    } catch (error) {
      this.isConnecting = false;
      console.error('WebSocket connection failed:', error);
      throw error;
    }
  }

  /**
   * Close WebSocket connection
   */
  disconnect(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }

    if (this.ws && this.isConnected) {
      this.ws.close(1000, 'Client disconnecting');
    }

    this.isConnected = false;
    this.isConnecting = false;
    this.subscriptions.clear();
  }

  /**
   * Subscribe to a specific channel for updates
   */
  subscribe(
    channel: string, 
    callback: (message: WebSocketMessage) => void
  ): string {
    const subscriptionId = `${channel}_${Date.now()}_${Math.random()}`;
    
    const subscription: WebSocketSubscription = {
      id: subscriptionId,
      channel,
      callback,
    };

    this.subscriptions.set(subscriptionId, subscription);

    // Send subscription message to server if connected
    if (this.isConnected && this.ws) {
      this.ws.send(JSON.stringify({
        type: 'subscribe',
        channel,
        subscription_id: subscriptionId,
      }));
    }

    return subscriptionId;
  }

  /**
   * Unsubscribe from a channel
   */
  unsubscribe(subscriptionId: string): void {
    const subscription = this.subscriptions.get(subscriptionId);
    if (!subscription) {
      return;
    }

    // Send unsubscribe message to server if connected
    if (this.isConnected && this.ws) {
      this.ws.send(JSON.stringify({
        type: 'unsubscribe',
        channel: subscription.channel,
        subscription_id: subscriptionId,
      }));
    }

    this.subscriptions.delete(subscriptionId);
  }

  /**
   * Subscribe to portfolio updates
   */
  subscribeToPortfolio(dealId: string, callback: (data: any) => void): string {
    return this.subscribe(`portfolio:${dealId}`, (message) => {
      if (message.type === 'portfolio_update') {
        callback(message.payload);
        // Invalidate relevant RTK Query cache
        store.dispatch(
          cloApi.util.invalidateTags([{ type: 'Portfolio', id: dealId }])
        );
      }
    });
  }

  /**
   * Subscribe to calculation updates
   */
  subscribeToCalculations(dealId: string, callback: (data: any) => void): string {
    return this.subscribe(`calculations:${dealId}`, (message) => {
      if (message.type === 'calculation_complete') {
        callback(message.payload);
        // Invalidate calculation cache
        store.dispatch(
          cloApi.util.invalidateTags(['Calculation', 'Risk', 'Analytics'])
        );
      }
    });
  }

  /**
   * Subscribe to system alerts
   */
  subscribeToSystemAlerts(callback: (data: any) => void): string {
    return this.subscribe('system:alerts', (message) => {
      if (message.type === 'system_alert') {
        callback(message.payload);
        // Refresh system health
        store.dispatch(
          cloApi.util.invalidateTags(['SystemHealth'])
        );
      }
    });
  }

  /**
   * Subscribe to asset updates
   */
  subscribeToAssets(callback: (data: any) => void): string {
    return this.subscribe('assets:updates', (message) => {
      if (message.type === 'asset_update') {
        callback(message.payload);
        // Invalidate asset cache
        store.dispatch(
          cloApi.util.invalidateTags(['Asset', 'Correlation', 'Analytics'])
        );
      }
    });
  }

  /**
   * Get connection status
   */
  getConnectionStatus(): 'connected' | 'connecting' | 'disconnected' {
    if (this.isConnected) return 'connected';
    if (this.isConnecting) return 'connecting';
    return 'disconnected';
  }

  // Private event handlers
  private handleOpen(event: Event): void {
    console.log('WebSocket connected');
    this.isConnected = true;
    this.isConnecting = false;
    this.reconnectAttempts = 0;
    this.reconnectDelay = 1000;

    // Start heartbeat
    this.startHeartbeat();

    // Resubscribe to all channels
    this.resubscribeAll();
  }

  private handleMessage(event: MessageEvent): void {
    try {
      const message: WebSocketMessage = JSON.parse(event.data);
      
      // Handle heartbeat responses
      if (message.type === 'pong') {
        return;
      }

      // Route message to appropriate subscribers
      this.subscriptions.forEach(subscription => {
        if (this.shouldRouteMessage(message, subscription.channel)) {
          try {
            subscription.callback(message);
          } catch (error) {
            console.error('Error in WebSocket message callback:', error);
          }
        }
      });
    } catch (error) {
      console.error('Error parsing WebSocket message:', error);
    }
  }

  private handleClose(event: CloseEvent): void {
    console.log('WebSocket disconnected:', event.code, event.reason);
    this.isConnected = false;
    this.isConnecting = false;

    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }

    // Attempt reconnection if not a clean close
    if (event.code !== 1000 && this.reconnectAttempts < this.maxReconnectAttempts) {
      this.scheduleReconnect();
    }
  }

  private handleError(event: Event): void {
    console.error('WebSocket error:', event);
    this.isConnecting = false;
  }

  private startHeartbeat(): void {
    this.heartbeatInterval = setInterval(() => {
      if (this.ws && this.isConnected) {
        this.ws.send(JSON.stringify({ type: 'ping' }));
      }
    }, 30000); // Send ping every 30 seconds
  }

  private scheduleReconnect(): void {
    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1); // Exponential backoff
    
    console.log(`Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
    
    setTimeout(() => {
      if (!this.isConnected) {
        this.connect().catch(error => {
          console.error('Reconnection failed:', error);
        });
      }
    }, delay);
  }

  private resubscribeAll(): void {
    this.subscriptions.forEach(subscription => {
      if (this.ws && this.isConnected) {
        this.ws.send(JSON.stringify({
          type: 'subscribe',
          channel: subscription.channel,
          subscription_id: subscription.id,
        }));
      }
    });
  }

  private shouldRouteMessage(message: WebSocketMessage, channel: string): boolean {
    // Extract the base channel from the message
    // For example, 'portfolio:DEAL001' matches 'portfolio:DEAL001'
    return channel === 'system:alerts' || 
           channel === 'assets:updates' ||
           (message.payload?.deal_id && channel.includes(message.payload.deal_id)) ||
           channel.includes(':') && message.type.includes(channel.split(':')[0]);
  }
}

// Export singleton instance
export const websocketService = new WebSocketService();

// Auto-connect when user is authenticated
export const initializeWebSocket = async (): Promise<void> => {
  if (authService.getAccessToken()) {
    try {
      await websocketService.connect();
      console.log('WebSocket connection established');
    } catch (error) {
      console.error('Failed to establish WebSocket connection:', error);
    }
  }
};

// Cleanup on page unload
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    websocketService.disconnect();
  });
}