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
import crypto from 'crypto';
import { fileURLToPath } from 'url';

// ES module compatibility
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Real Apple Wallet Pass Generation Configuration
interface PassConfig {
  passTypeIdentifier: string;
  teamIdentifier: string;
  organizationName: string;
  webServiceURL: string;
  authenticationToken: string;
}

// Certificate paths and configuration
const PASS_CONFIG: PassConfig = {
  passTypeIdentifier: process.env.APPLE_PASS_TYPE_ID || "pass.com.yourstore.membership",
  teamIdentifier: process.env.APPLE_TEAM_ID || "YOUR_TEAM_ID",
  organizationName: process.env.BUSINESS_NAME || "Your Store",
  webServiceURL: process.env.WEB_SERVICE_URL || `${process.env.REPLIT_DOMAINS || 'http://localhost:5000'}`,
  authenticationToken: process.env.PASS_AUTH_TOKEN || crypto.randomBytes(32).toString('hex')
};

const CERTIFICATE_PATHS = {
  wwdr: path.join(__dirname, '../certificates/apple_ca_certificate.pem'),
  signerCert: path.join(__dirname, '../certificates/pass_certificate.pem'),
  signerKey: path.join(__dirname, '../certificates/pass_private_key.pem'),
  signerKeyPassphrase: process.env.PASS_CERT_PASSPHRASE || undefined
};

// Helper function to check if certificates exist
function checkCertificates(): boolean {
  try {
    return fs.existsSync(CERTIFICATE_PATHS.wwdr) && 
           fs.existsSync(CERTIFICATE_PATHS.signerCert) && 
           fs.existsSync(CERTIFICATE_PATHS.signerKey);
  } catch (error) {
    return false;
  }
}

// Helper function to create demo certificates for development
function createDemoCertificates() {
  const certDir = path.dirname(CERTIFICATE_PATHS.wwdr);
  
  if (!fs.existsSync(certDir)) {
    fs.mkdirSync(certDir, { recursive: true });
  }

  // Create demo certificate files with instructions
  const demoContent = `# DEMO CERTIFICATE FILE
# This is a placeholder file for Apple Wallet certificates.
# 
# To generate real Apple Wallet passes, replace this file with your actual certificate from Apple Developer Portal.
# 
# Required files:
# - apple_ca_certificate.pem: Apple WWDR Certificate
# - pass_certificate.pem: Your Pass Type Certificate  
# - pass_private_key.pem: Your Private Key
#
# Download these from: https://developer.apple.com/account/resources/certificates/list
`;

  if (!fs.existsSync(CERTIFICATE_PATHS.wwdr)) {
    fs.writeFileSync(CERTIFICATE_PATHS.wwdr, demoContent);
  }
  if (!fs.existsSync(CERTIFICATE_PATHS.signerCert)) {
    fs.writeFileSync(CERTIFICATE_PATHS.signerCert, demoContent);
  }
  if (!fs.existsSync(CERTIFICATE_PATHS.signerKey)) {
    fs.writeFileSync(CERTIFICATE_PATHS.signerKey, demoContent);
  }
}

// Initialize demo certificates on startup
createDemoCertificates();

// Real pass generation function
async function generateRealPass(customer: any, customerMembership: any, totalPoints: number, serialNumber: string): Promise<Buffer | null> {
  try {
    if (!checkCertificates()) {
      console.log("Apple certificates not found, cannot generate real pass");
      return null;
    }

    // Create pass data structure
    const passJson = {
      formatVersion: 1,
      passTypeIdentifier: PASS_CONFIG.passTypeIdentifier,
      teamIdentifier: PASS_CONFIG.teamIdentifier,
      organizationName: PASS_CONFIG.organizationName,
      serialNumber: serialNumber,
      description: `${customerMembership.membershipLevel.name} Membership Card`,
      
      // Pass structure for membership card
      generic: {
        headerFields: [
          {
            key: "membership-level",
            label: "MEMBERSHIP LEVEL",
            value: customerMembership.membershipLevel.name.toUpperCase()
          }
        ],
        primaryFields: [
          {
            key: "member-name",
            label: "MEMBER",
            value: customer.name
          }
        ],
        secondaryFields: [
          {
            key: "member-since",
            label: "MEMBER SINCE",
            value: new Date(customerMembership.createdAt).getFullYear().toString()
          },
          {
            key: "discount",
            label: "DISCOUNT",
            value: `${customerMembership.membershipLevel.discountPercentage}%`
          }
        ],
        auxiliaryFields: [
          {
            key: "reward-points",
            label: "REWARD POINTS",
            value: totalPoints.toString()
          },
          {
            key: "total-spent",
            label: "TOTAL SPENT",
            value: `$${customerMembership.totalSpent.toFixed(2)}`
          }
        ],
        backFields: [
          {
            key: "benefits",
            label: "MEMBERSHIP BENEFITS",
            value: customerMembership.membershipLevel.benefits?.join('\n• ') || "Exclusive member benefits"
          },
          {
            key: "customer-id",
            label: "CUSTOMER ID",
            value: customer.id
          },
          {
            key: "terms",
            label: "TERMS & CONDITIONS",
            value: "This membership card is non-transferable and subject to store terms and conditions. Present this card at checkout to receive member benefits."
          }
        ]
      },

      // QR Code for scanning at checkout
      barcodes: [
        {
          message: customer.id,
          format: "PKBarcodeFormatQR",
          messageEncoding: "iso-8859-1",
          altText: `Member ID: ${customer.id}`
        }
      ],

      // Visual styling
      backgroundColor: customerMembership.membershipLevel.color || "rgb(107, 114, 128)",
      foregroundColor: "rgb(255, 255, 255)",
      labelColor: "rgb(229, 231, 235)",

      // Web service for updates
      webServiceURL: PASS_CONFIG.webServiceURL,
      authenticationToken: PASS_CONFIG.authenticationToken,

      // Location relevance (show when near store)
      locations: [
        {
          latitude: 22.3193,
          longitude: 114.1694,
          relevantText: "Show your membership card to get discounts!"
        }
      ],

      // Pass metadata
      expirationDate: customerMembership.expirationDate ? new Date(customerMembership.expirationDate).toISOString() : undefined,
      relevantDate: new Date().toISOString()
    };

    // Generate the pass using PKPass
    const pass = new PKPass(
      {
        "pass.json": JSON.stringify(passJson)
      },
      {
        wwdr: CERTIFICATE_PATHS.wwdr,
        signerCert: CERTIFICATE_PATHS.signerCert,
        signerKey: CERTIFICATE_PATHS.signerKey,
        signerKeyPassphrase: CERTIFICATE_PATHS.signerKeyPassphrase
      }
    );

    // Generate and return the pass buffer
    const passBuffer = await pass.generate();
    return passBuffer;

  } catch (error) {
    console.error("Error generating real Apple Wallet pass:", error);
    return null;
  }
}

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

      // Try to generate real .pkpass file
      const passBuffer = await generateRealPass(customer, customerMembership, totalPoints, serialNumber);
      
      if (passBuffer) {
        // Real pass generation successful - return the .pkpass file
        res.setHeader('Content-Type', 'application/vnd.apple.pkpass');
        res.setHeader('Content-Disposition', `attachment; filename="membership-${customer.name.replace(/\s+/g, '-')}.pkpass"`);
        res.setHeader('Content-Length', passBuffer.length.toString());
        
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
        }
        
        return res.send(passBuffer);
      } else {
        // Fallback to JSON response if certificate generation fails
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
        }

        // Return pass data structure for development/testing
        res.setHeader('Content-Type', 'application/json');
        res.json({
          success: true,
          message: "Apple Wallet pass generated (demo mode - certificates not configured)",
          passData: passData,
          serialNumber: serialNumber,
          passTypeIdentifier: passTypeIdentifier,
          certificateStatus: {
            configured: checkCertificates(),
            required: [
              "Apple WWDR Certificate (apple_ca_certificate.pem)",
              "Pass Type Certificate (pass_certificate.pem)",
              "Private Key (pass_private_key.pem)"
            ],
            location: "server/certificates/"
          },
          downloadUrl: `/api/wallet/membership-pass/download/${serialNumber}`,
          instructions: [
            "Real .pkpass generation requires Apple Developer certificates",
            "1. Get Apple Developer account and create Pass Type ID",
            "2. Download certificates and place in server/certificates/",
            "3. Set environment variables for configuration",
            "4. API will automatically generate real .pkpass files"
          ]
        });
      }

    } catch (error) {
      console.error("Error generating Apple Wallet pass:", error);
      res.status(500).json({ message: "Failed to generate membership pass" });
    }
  });

  // GET /api/wallet/membership-pass/download/:serialNumber - Download real .pkpass file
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

      // Get customer and membership data for regeneration
      const customer = await customersStorage.getCustomer(walletPass.customerId);
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }

      const customerMembership = await storage.getCustomerMembershipWithLevel(walletPass.customerId);
      if (!customerMembership) {
        return res.status(404).json({ message: "Customer membership not found" });
      }

      const totalPoints = await storage.getCustomerRewardPoints(walletPass.customerId);

      // Update last viewed timestamp
      await db.update(walletPasses)
        .set({ lastViewedAt: new Date() })
        .where(eq(walletPasses.id, walletPass.id));

      // Try to generate real .pkpass file
      const passBuffer = await generateRealPass(customer, customerMembership, totalPoints, serialNumber);
      
      if (passBuffer) {
        // Return the actual .pkpass file
        res.setHeader('Content-Type', 'application/vnd.apple.pkpass');
        res.setHeader('Content-Disposition', `attachment; filename="membership-${customer.name.replace(/\s+/g, '-')}.pkpass"`);
        res.setHeader('Content-Length', passBuffer.length.toString());
        return res.send(passBuffer);
      } else {
        // Fallback response if certificates not configured
        return res.status(503).json({ 
          message: "Apple Wallet pass generation requires proper certificates",
          passInfo: {
            serialNumber: walletPass.serialNumber,
            passType: walletPass.passType,
            customerId: walletPass.customerId,
            metadata: walletPass.metadata
          },
          certificateStatus: {
            configured: checkCertificates(),
            required: [
              "Apple WWDR Certificate (apple_ca_certificate.pem)",
              "Pass Type Certificate (pass_certificate.pem)", 
              "Private Key (pass_private_key.pem)"
            ],
            location: "server/certificates/"
          },
          instructions: [
            "To enable real .pkpass downloads:",
            "1. Get Apple Developer account and create Pass Type ID",
            "2. Download certificates and place in server/certificates/",
            "3. Set environment variables for configuration",
            "4. API will automatically generate downloadable .pkpass files"
          ]
        });
      }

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