// hooks/useWebSocket.ts
import { useEffect, useRef, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";

type WebSocketMessage = {
  type: "PRODUCT_CREATED" | "PRODUCT_UPDATED" | "PRODUCT_DELETED";
  data: any;
  timestamp: string;
};

type UseWebSocketProps = {
  url: string;
  onMessage?: (message: WebSocketMessage) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
  onError?: (error: Event) => void;
  reconnectInterval?: number;
  maxReconnectAttempts?: number;
};

export function useWebSocket({
  url,
  onMessage,
  onConnect,
  onDisconnect,
  onError,
  reconnectInterval = 3000,
  maxReconnectAttempts = 5,
}: UseWebSocketProps) {
  const ws = useRef<WebSocket | null>(null);
  const reconnectAttempts = useRef(0);
  const reconnectTimeoutId = useRef<NodeJS.Timeout | null>(null);
  const isIntentionalClose = useRef(false);

  const connect = useCallback(() => {
    try {
      ws.current = new WebSocket(url);

      ws.current.onopen = () => {
        console.log("WebSocket connected");
        reconnectAttempts.current = 0;
        onConnect?.();
      };

      ws.current.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          onMessage?.(message);
        } catch (error) {
          console.error("Error parsing WebSocket message:", error);
        }
      };

      ws.current.onclose = (event) => {
        console.log("WebSocket disconnected", event.code, event.reason);
        onDisconnect?.();

        // Only attempt to reconnect if it wasn't an intentional close
        if (
          !isIntentionalClose.current &&
          reconnectAttempts.current < maxReconnectAttempts
        ) {
          reconnectTimeoutId.current = setTimeout(() => {
            reconnectAttempts.current++;
            console.log(
              `Attempting to reconnect... (${reconnectAttempts.current}/${maxReconnectAttempts})`
            );
            connect();
          }, reconnectInterval);
        }
      };

      ws.current.onerror = (error) => {
        console.error("WebSocket error:", error);
        onError?.(error);
      };
    } catch (error) {
      console.error("Error creating WebSocket connection:", error);
    }
  }, [
    url,
    onMessage,
    onConnect,
    onDisconnect,
    onError,
    reconnectInterval,
    maxReconnectAttempts,
  ]);

  const disconnect = useCallback(() => {
    isIntentionalClose.current = true;
    if (reconnectTimeoutId.current) {
      clearTimeout(reconnectTimeoutId.current);
    }
    if (ws.current) {
      ws.current.close();
      ws.current = null;
    }
  }, []);

  const sendMessage = useCallback((message: any) => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify(message));
    } else {
      console.warn("WebSocket is not connected");
    }
  }, []);

  useEffect(() => {
    connect();

    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  const isConnected = ws.current?.readyState === WebSocket.OPEN;

  return {
    isConnected,
    sendMessage,
    disconnect,
    reconnect: connect,
  };
}

// hooks/useProductWebSocket.ts
export function useProductWebSocket() {
  const queryClient = useQueryClient();

  const handleWebSocketMessage = useCallback(
    (message: WebSocketMessage) => {
      console.log("Received WebSocket message:", message);

      switch (message.type) {
        case "PRODUCT_CREATED":
          // Invalidate products query to refetch the list
          queryClient.invalidateQueries({ queryKey: ["products"] });
          break;

        case "PRODUCT_UPDATED":
          // You can either invalidate or update the cache directly
          queryClient.invalidateQueries({ queryKey: ["products"] });
          // Or update specific product if you have individual product queries
          // queryClient.setQueryData(['product', message.data.id], message.data);
          break;

        case "PRODUCT_DELETED":
          // Invalidate to remove the deleted product from the list
          queryClient.invalidateQueries({ queryKey: ["products"] });
          break;

        default:
          console.warn("Unknown message type:", message.type);
      }
    },
    [queryClient]
  );

  const { isConnected, sendMessage, disconnect, reconnect } = useWebSocket({
    url: "ws://localhost:8080/ws", // Adjust to your WebSocket endpoint
    onMessage: handleWebSocketMessage,
    onConnect: () => {
      console.log("Product WebSocket connected");
    },
    onDisconnect: () => {
      console.log("Product WebSocket disconnected");
    },
    onError: (error) => {
      console.error("Product WebSocket error:", error);
    },
  });

  return {
    isConnected,
    sendMessage,
    disconnect,
    reconnect,
  };
}
