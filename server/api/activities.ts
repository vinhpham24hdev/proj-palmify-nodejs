import type { Express, Request, Response } from "express";
import { activitiesStorage } from '../storage/activities';
import { adminAuth } from '../middleware/auth';

export function registerActivitiesRoutes(app: Express) {
  // GET /api/activities - Get all activities with pagination and filtering
  app.get("/api/activities", adminAuth, async (req: Request, res: Response) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const type = req.query.type as string;
      const userId = req.query.userId as string;
      
      const activities = await activitiesStorage.getActivities({
        page,
        limit,
        type,
        userId
      });
      
      res.json(activities);
    } catch (error) {
      console.error("Error fetching activities:", error);
      res.status(500).json({ error: "Failed to fetch activities" });
    }
  });

  // GET /api/activities/:id - Get single activity by ID
  app.get("/api/activities/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const activity = await activitiesStorage.getActivity(id);
      
      if (!activity) {
        return res.status(404).json({ error: "Activity not found" });
      }
      
      res.json(activity);
    } catch (error) {
      console.error("Error fetching activity:", error);
      res.status(500).json({ error: "Failed to fetch activity" });
    }
  });

  // POST /api/activities - Create new activity/audit log entry
  app.post("/api/activities", adminAuth, async (req: Request, res: Response) => {
    try {
      const activityData = req.body;
      const activity = await activitiesStorage.createActivity(activityData);
      
      res.status(201).json(activity);
    } catch (error) {
      console.error("Error creating activity:", error);
      res.status(500).json({ error: "Failed to create activity" });
    }
  });

  // DELETE /api/activities/:id - Delete activity
  app.delete("/api/activities/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const success = await activitiesStorage.deleteActivity(id);
      
      if (!success) {
        return res.status(404).json({ error: "Activity not found" });
      }
      
      res.status(204).end();
    } catch (error) {
      console.error("Error deleting activity:", error);
      res.status(500).json({ error: "Failed to delete activity" });
    }
  });

  // GET /api/activities/user/:userId - Get activities for specific user
  app.get("/api/activities/user/:userId", adminAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.params.userId;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      
      const activities = await activitiesStorage.getActivitiesByUser(userId, { page, limit });
      
      res.json(activities);
    } catch (error) {
      console.error("Error fetching user activities:", error);
      res.status(500).json({ error: "Failed to fetch user activities" });
    }
  });

  // GET /api/activities/type/:type - Get activities by type
  app.get("/api/activities/type/:type", adminAuth, async (req: Request, res: Response) => {
    try {
      const type = req.params.type;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      
      const activities = await activitiesStorage.getActivitiesByType(type, { page, limit });
      
      res.json(activities);
    } catch (error) {
      console.error("Error fetching activities by type:", error);
      res.status(500).json({ error: "Failed to fetch activities by type" });
    }
  });
}