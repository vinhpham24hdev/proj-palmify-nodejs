import type { Express, Request, Response } from "express";
import { PKPass } from "passkit-generator";
import { storage } from '../storage';
import { customersStorage } from '../storage/customers';
import { 
  customerAuth,
  AuthenticatedRequest 
} from '../middleware/auth';
import { db } from '../db';
import { walletPasses } from '../../shared/schema';
import { eq, and } from 'drizzle-orm';
import path from 'path';
import fs from 'fs';

// Apple Wallet API Registration Function
export function registerWalletRoutes(app: Express): void {
  
  // GET /api/wallet/membership-pass - Generate Apple Wallet membership pass
  app.get("/api/wallet/membership-pass", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user?.id;
      
      if (!customerId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      // Get customer data
      const customer = await customersStorage.getCustomer(customerId);
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }

      // Get customer membership
      const customerMembership = await storage.getCustomerMembershipWithLevel(customerId);
      if (!customerMembership) {
        return res.status(404).json({ message: "No membership found for customer" });
      }

      // Get customer reward points
      const rewardPoints = await customersStorage.getCustomerRewardPoints(customerId);
      const totalPoints = rewardPoints.reduce((sum, point) => point.isActive ? sum + point.points : sum, 0);

      // Generate unique serial number
      const serialNumber = `membership-${customerId}-${Date.now()}`;
      const passTypeIdentifier = "pass.com.yourstore.membership";

      // Create pass data
      const passData = {
        // Pass Type Identifier (should match your Apple Developer configuration)
        passTypeIdentifier: passTypeIdentifier,
        
        // Team Identifier (your Apple Developer Team ID)
        teamIdentifier: "YOUR_TEAM_ID",
        
        // Organization Name
        organizationName: "Your Store",
        
        // Description
        description: `${customerMembership.membershipLevel.name} Membership Card`,
        
        // Serial Number (unique for each pass)
        serialNumber: serialNumber,
        
        // Pass Information
        generic: {
          headerFields: [
            {
              key: "membership-level",
              label: "MEMBERSHIP LEVEL",
              value: customerMembership.membershipLevel.name.toUpperCase(),
            }
          ],
          primaryFields: [
            {
              key: "member-name",
              label: "MEMBER",
              value: customer.name,
            }
          ],
          secondaryFields: [
            {
              key: "member-since",
              label: "MEMBER SINCE",
              value: new Date(customerMembership.createdAt).getFullYear().toString(),
            },
            {
              key: "discount",
              label: "DISCOUNT",
              value: `${customerMembership.membershipLevel.discountPercentage}%`,
            }
          ],
          auxiliaryFields: [
            {
              key: "reward-points",
              label: "REWARD POINTS",
              value: totalPoints.toString(),
            },
            {
              key: "total-spent",
              label: "TOTAL SPENT",
              value: `$${customerMembership.totalSpent.toFixed(2)}`,
            }
          ],
          backFields: [
            {
              key: "benefits",
              label: "MEMBERSHIP BENEFITS",
              value: customerMembership.membershipLevel.benefits?.join('\n• ') || "Exclusive member benefits",
            },
            {
              key: "terms",
              label: "TERMS & CONDITIONS",
              value: "This membership card is non-transferable and subject to store terms and conditions. Present this card at checkout to receive member benefits.",
            }
          ]
        },
        
        // Barcode (for scanning at checkout)
        barcodes: [
          {
            message: customerId, // Customer ID for scanning
            format: "PKBarcodeFormatQR",
            messageEncoding: "iso-8859-1"
          }
        ],
        
        // Colors
        backgroundColor: customerMembership.membershipLevel.color || "#6B7280",
        foregroundColor: "#FFFFFF",
        labelColor: "#E5E7EB",
        
        // Web Service URL (for pass updates)
        webServiceURL: "https://your-domain.com",
        authenticationToken: "your-auth-token",
        
        // Expiration
        expirationDate: customerMembership.expirationDate ? new Date(customerMembership.expirationDate).toISOString() : undefined,
        
        // Relevant date (when to show on lock screen)
        relevantDate: new Date().toISOString(),
      };

      // Track the generated pass in database
      try {
        await db.insert(walletPasses).values({
          customerId: customerId,
          passTypeIdentifier: passTypeIdentifier,
          serialNumber: serialNumber,
          passType: "membership",
          isActive: true,
          downloadedAt: new Date(),
          metadata: {
            membershipLevel: customerMembership.membershipLevel.name,
            discountPercentage: customerMembership.membershipLevel.discountPercentage,
            rewardPoints: totalPoints,
            expirationDate: customerMembership.expirationDate?.toISOString(),
            backgroundColor: customerMembership.membershipLevel.color || "#6B7280"
          }
        });
      } catch (error) {
        console.error("Error tracking wallet pass:", error);
        // Continue with pass generation even if tracking fails
      }

      // In a real implementation, you would need:
      // 1. Apple Developer certificates and keys
      // 2. Pass signing certificates
      // 3. Proper directory structure with pass.json, manifest.json, signature files
      
      // For demo purposes, return pass data as JSON
      // In production, you would generate the actual .pkpass file
      res.setHeader('Content-Type', 'application/json');
      res.json({
        success: true,
        message: "Apple Wallet pass data generated successfully",
        passData: passData,
        serialNumber: serialNumber,
        passTypeIdentifier: passTypeIdentifier,
        instructions: [
          "To create a real Apple Wallet pass, you need:",
          "1. Apple Developer Account with Pass Type ID configured",
          "2. Pass signing certificates from Apple", 
          "3. Proper pass bundle structure with signed manifest",
          "4. PKPass file generation with certificates"
        ],
        downloadUrl: `/api/wallet/membership-pass/download/${serialNumber}`,
        addToWalletUrl: `https://example.com/passes/${serialNumber}.pkpass` // Would be actual pass URL in production
      });

    } catch (error) {
      console.error("Error generating Apple Wallet pass:", error);
      res.status(500).json({ message: "Failed to generate membership pass" });
    }
  });

  // GET /api/wallet/membership-pass/download/:serialNumber - Download .pkpass file (placeholder)
  app.get("/api/wallet/membership-pass/download/:serialNumber", async (req: Request, res: Response) => {
    try {
      const serialNumber = req.params.serialNumber;
      
      // Get pass from database
      const [walletPass] = await db.select().from(walletPasses).where(eq(walletPasses.serialNumber, serialNumber));
      
      if (!walletPass) {
        return res.status(404).json({ message: "Pass not found" });
      }

      if (!walletPass.isActive) {
        return res.status(410).json({ message: "Pass is no longer active" });
      }

      // Update last viewed timestamp
      await db.update(walletPasses)
        .set({ lastViewedAt: new Date() })
        .where(eq(walletPasses.id, walletPass.id));

      // In a real implementation, you would:
      // 1. Generate the actual .pkpass file using PKPass with certificates
      // 2. Return the binary .pkpass file for download
      
      res.status(501).json({ 
        message: "Apple Wallet pass download requires Apple Developer certificates",
        passInfo: {
          serialNumber: walletPass.serialNumber,
          passType: walletPass.passType,
          customerId: walletPass.customerId,
          metadata: walletPass.metadata
        },
        instructions: [
          "To implement pass download:",
          "1. Configure Apple Developer certificates", 
          "2. Set up pass signing infrastructure",
          "3. Generate signed .pkpass bundle",
          "4. Return binary pass file with proper headers"
        ]
      });

    } catch (error) {
      console.error("Error downloading Apple Wallet pass:", error);
      res.status(500).json({ message: "Failed to download membership pass" });
    }
  });

  // GET /api/wallet/passes - List customer's wallet passes
  app.get("/api/wallet/passes", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user?.id;
      
      if (!customerId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const customerPasses = await db.select().from(walletPasses)
        .where(and(eq(walletPasses.customerId, customerId), eq(walletPasses.isActive, true)));

      res.json({
        success: true,
        passes: customerPasses.map(pass => ({
          id: pass.id,
          serialNumber: pass.serialNumber,
          passType: pass.passType,
          passTypeIdentifier: pass.passTypeIdentifier,
          metadata: pass.metadata,
          downloadedAt: pass.downloadedAt,
          installedAt: pass.installedAt,
          lastViewedAt: pass.lastViewedAt,
          createdAt: pass.createdAt,
          downloadUrl: `/api/wallet/membership-pass/download/${pass.serialNumber}`
        }))
      });

    } catch (error) {
      console.error("Error fetching wallet passes:", error);
      res.status(500).json({ message: "Failed to fetch wallet passes" });
    }
  });

  // POST /api/wallet/pass-update - Handle pass update notifications from Apple
  app.post("/api/wallet/pass-update", async (req: Request, res: Response) => {
    try {
      // Apple Wallet will POST to this endpoint when passes need updates
      const { passTypeIdentifier, serialNumber } = req.body;
      
      console.log("Pass update requested:", { passTypeIdentifier, serialNumber });
      
      // Extract customer ID from serial number
      const customerIdMatch = serialNumber?.match(/membership-(.+?)-\d+/);
      if (!customerIdMatch) {
        return res.status(400).json({ message: "Invalid serial number format" });
      }
      
      const customerId = customerIdMatch[1];
      
      // Get updated customer data
      const customer = await customersStorage.getCustomer(customerId);
      const customerMembership = await storage.getCustomerMembershipWithLevel(customerId);
      
      if (!customer || !customerMembership) {
        return res.status(404).json({ message: "Customer or membership not found" });
      }

      // Return updated pass data
      // In production, this would return the updated .pkpass file
      res.json({
        success: true,
        message: "Pass updated successfully",
        lastUpdated: new Date().toISOString()
      });

    } catch (error) {
      console.error("Error updating Apple Wallet pass:", error);
      res.status(500).json({ message: "Failed to update pass" });
    }
  });

  // GET /api/wallet/membership-status - Get membership info for wallet integration
  app.get("/api/wallet/membership-status", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user?.id;
      
      if (!customerId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const customer = await customersStorage.getCustomer(customerId);
      const customerMembership = await storage.getCustomerMembershipWithLevel(customerId);
      const rewardPoints = await customersStorage.getCustomerRewardPoints(customerId);
      
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }

      const totalPoints = rewardPoints.reduce((sum, point) => point.isActive ? sum + point.points : sum, 0);

      res.json({
        customer: {
          id: customer.id,
          name: customer.name,
          email: customer.email,
          totalSpent: customer.totalSpent
        },
        membership: customerMembership ? {
          level: customerMembership.membershipLevel.name,
          discountPercentage: customerMembership.membershipLevel.discountPercentage,
          color: customerMembership.membershipLevel.color,
          benefits: customerMembership.membershipLevel.benefits,
          totalSpent: customerMembership.totalSpent,
          expirationDate: customerMembership.expirationDate,
          memberSince: customerMembership.createdAt
        } : null,
        rewardPoints: {
          total: totalPoints,
          breakdown: rewardPoints.filter(point => point.isActive)
        },
        walletEligible: !!customerMembership,
        lastUpdated: new Date().toISOString()
      });

    } catch (error) {
      console.error("Error fetching membership status:", error);
      res.status(500).json({ message: "Failed to fetch membership status" });
    }
  });
}