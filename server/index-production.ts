import type { Request, Response, NextFunction } from "express";
import express from "express";
import { registerRoutes } from "./routes";
import { serveStatic, log } from "./production-static";
import { initializeTimeoutService } from "./lib/database";

const app = express();

(async () => {
  app.set("trust proxy", true);

  // Initialize payment timeout service
  try {
    await initializeTimeoutService();
  } catch (error) {
    console.error('Failed to initialize timeout service:', error);
    process.exit(1);
  }
  
  const server = await registerRoutes(app);
  
  // Graceful shutdown handling for Kubernetes
  const gracefulShutdown = (signal: string) => {
    console.log(`🔄 Received ${signal}. Shutting down gracefully...`);
    
    // Stop the payment timeout job
    const timeoutService = require('./lib/database').getTimeoutService();
    if (timeoutService) {
      timeoutService.stop();
      console.log('🛑 Payment timeout job stopped');
    }
    
    server.close(() => {
      console.log('🔄 HTTP server closed');
      process.exit(0);
    });
    
    // Force close after 30 seconds
    setTimeout(() => {
      console.error('⏰ Could not close connections in time, forcefully shutting down');
      process.exit(1);
    }, 30000);
  };
  
  // Handle different termination signals
  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // Production mode - serve static files only
  serveStatic(app);

  // ALWAYS serve the app on port 5000
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = 5000;
  server.listen(port, "0.0.0.0", () => {
    log(`serving on port ${port}`);
    console.log('🚀 Application started successfully (production mode)');
    console.log('⚡ Payment timeout job running (suitable for Kubernetes deployment)');
  });
})();