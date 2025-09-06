import { Server } from "http";
import { Server as SocketServer } from "socket.io";
import { productEventEmitter, EVENTS } from "../utils/eventEmitter";
import { WebSocketMessage } from "../types/websocket.types";

class WebSocketService {
  private io: SocketServer | null = null;

  initialize(server: Server) {
    this.io = new SocketServer(server, {
      cors: {
        origin: process.env.CLIENT_URL || "http://localhost:3000",
        methods: ["GET", "POST"],
        credentials: true,
      },
    });

    this.setupEventListeners();
    this.setupSocketHandlers();
  }

  private setupEventListeners() {
    // Listen for product events
    productEventEmitter.on(EVENTS.PRODUCT_CREATED, (product) => {
      this.broadcastToAll("PRODUCT_CREATED", product);
    });

    productEventEmitter.on(EVENTS.PRODUCT_UPDATED, (product) => {
      this.broadcastToAll("PRODUCT_UPDATED", product);
    });

    productEventEmitter.on(EVENTS.PRODUCT_DELETED, (productId) => {
      this.broadcastToAll("PRODUCT_DELETED", { id: productId });
    });
  }

  private setupSocketHandlers() {
    if (!this.io) return;

    this.io.on("connection", (socket) => {
      console.log(`Client connected: ${socket.id}`);

      // Join product updates room
      socket.join("product-updates");

      // Handle client joining specific product rooms
      socket.on("join-product", (productId: string) => {
        socket.join(`product-${productId}`);
        console.log(`Client ${socket.id} joined product-${productId}`);
      });

      // Handle client leaving specific product rooms
      socket.on("leave-product", (productId: string) => {
        socket.leave(`product-${productId}`);
        console.log(`Client ${socket.id} left product-${productId}`);
      });

      // Handle disconnection
      socket.on("disconnect", () => {
        console.log(`Client disconnected: ${socket.id}`);
      });

      // Send initial connection confirmation
      socket.emit("connected", {
        message: "Successfully connected to product updates",
        socketId: socket.id,
      });
    });
  }

  // Broadcast to all clients in product-updates room
  private broadcastToAll(type: WebSocketMessage["type"], data: any) {
    if (!this.io) return;

    const message: WebSocketMessage = {
      type,
      data,
      timestamp: new Date(),
    };

    this.io.to("product-updates").emit("product-update", message);
    console.log(`Broadcasted ${type} to all clients`);
  }

  // Broadcast to specific product room
  broadcastToProduct(
    productId: string,
    type: WebSocketMessage["type"],
    data: any
  ) {
    if (!this.io) return;

    const message: WebSocketMessage = {
      type,
      data,
      timestamp: new Date(),
    };

    this.io.to(`product-${productId}`).emit("product-update", message);
    console.log(`Broadcasted ${type} to product-${productId}`);
  }

  // Get connected clients count
  getConnectedClientsCount(): Promise<number> {
    if (!this.io) return Promise.resolve(0);

    return new Promise((resolve) => {
      this.io!.of("/")
        .in("product-updates")
        .allSockets()
        .then((sockets) => {
          resolve(sockets.size);
        });
    });
  }
}

export const webSocketService = new WebSocketService();
