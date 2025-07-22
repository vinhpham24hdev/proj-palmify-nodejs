import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { initializeTimeoutService } from "./lib/database";

// Import appropriate modules based on environment
const isProduction = process.env.NODE_ENV === 'production';
let setupVite: any, serveStatic: any, log: any;

if (isProduction) {
  // Use production module (no Vite dependencies)
  const prodModule = await import("./production");
  serveStatic = prodModule.serveStatic;
  log = prodModule.log;
} else {
  // Use development module (with Vite)
  const viteModule = await import("./vite");
  setupVite = viteModule.setupVite;
  serveStatic = viteModule.serveStatic;
  log = viteModule.log;
}

const app = express();

// Special handling for Stripe webhooks - raw body needed for signature verification
app.use('/api/webhooks/stripe', express.raw({ type: 'application/json' }));

// Default JSON parsing for all other routes
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: false, limit: '50mb' }));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  // Database initialization handled by Supabase migrations
  
  // Initialize payment timeout job (Kubernetes-compatible)
  await initializeTimeoutService();
  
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

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (isProduction) {
    serveStatic(app);
  } else {
    await setupVite(app, server);
  }

  // ALWAYS serve the app on port 5000
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = 5000;
  server.listen(port, "0.0.0.0", () => {
    log(`serving on port ${port}`);
    console.log('🚀 Application started successfully');
    console.log('⚡ Payment timeout job running (suitable for Kubernetes deployment)');
  });
})();
