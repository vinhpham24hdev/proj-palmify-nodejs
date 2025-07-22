import express from "express";
import path from "path";
import fs from "fs";

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit", 
    second: "2-digit",
    hour12: true,
  });
  console.log(`${formattedTime} [${source}] ${message}`);
}

export function serveStatic(app: express.Application) {
  // Serve static files from dist/client
  app.use(express.static(path.resolve("dist/client")));
  
  // Serve index.html for all non-API routes (SPA routing)
  app.get("*", (req, res) => {
    if (req.path.startsWith("/api")) {
      return; // Let API routes handle themselves
    }
    
    const indexPath = path.resolve("dist/client/index.html");
    if (fs.existsSync(indexPath)) {
      res.sendFile(indexPath);
    } else {
      res.status(404).send("Client build not found. Run 'npm run build' first.");
    }
  });
}