

import express from "express";
import { createServer } from "http";
import router from "./routes/product.route";
import { webSocketService } from "./services/websocket.service";
const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use("/", router);



const port = process.env.PORT || 6002;

// Create HTTP server
const server = createServer(app);

// Initialize WebSocket service
webSocketService.initialize(server);

// Start server
server.listen(port, () => {
  console.log(`🚀 Product service listening at http://localhost:${port}`);
  console.log(`🔌 WebSocket server ready for connections`);
});

server.on("error", (error) => {
  console.error("Server error:", error);
});

// Graceful shutdown
process.on("SIGTERM", () => {
  console.log("SIGTERM received, shutting down gracefully");
  server.close(() => {
    console.log("Process terminated");
  });
});
