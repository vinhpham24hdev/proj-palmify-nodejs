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

// Validate certificates exist on startup
if (!checkCertificates()) {
  console.warn('⚠️  Apple Wallet certificates not found. Please ensure certificate files are present in server/certificates/');
}

// Real pass generation function using correct passkit-generator API
async function generateRealPass(customer: any, customerMembership: any, totalPoints: number, serialNumber: string): Promise<Buffer | null> {
  try {
    if (!checkCertificates()) {
      console.log("Apple certificates not found, cannot generate real pass");
      return null;
    }

    console.log("🔍 Debug: Starting Apple Wallet pass generation");
    
    // Load certificate content with proper trimming to resolve PEM formatting issues
    const wwdrContent = fs.readFileSync(CERTIFICATE_PATHS.wwdr, 'utf8').trim();
    const signerCertContent = fs.readFileSync(CERTIFICATE_PATHS.signerCert, 'utf8').trim();
    const signerKeyContent = fs.readFileSync(CERTIFICATE_PATHS.signerKey, 'utf8').trim();

    // Load icon files as buffers (correct approach per documentation)
    const iconBuffers: { [key: string]: Buffer } = {};
    
    const iconFiles = [
      'icon.png',
      'icon@2x.png', 
      'icon@3x.png'
    ];

    for (const iconFile of iconFiles) {
      const iconPath = path.join(__dirname, '../wallet_icons', iconFile);
      if (fs.existsSync(iconPath)) {
        iconBuffers[iconFile] = fs.readFileSync(iconPath);
        console.log(`✅ Loaded icon: ${iconFile}`);
      } else {
        console.warn(`⚠️  Icon not found: ${iconPath}`);
      }
    }

    // Create pass.json content with proper structure
    const passJsonContent = {
      formatVersion: 1,
      passTypeIdentifier: PASS_CONFIG.passTypeIdentifier,
      teamIdentifier: PASS_CONFIG.teamIdentifier,
      organizationName: PASS_CONFIG.organizationName,
      serialNumber: serialNumber,
      description: `${customerMembership.membershipLevel.name} Membership Card`,
      
      // Pass type specific object (storeCard in this case)
      storeCard: {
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
      
      // Add QR Code barcode
      barcodes: [
        {
          message: customer.id,
          format: "PKBarcodeFormatQR",
          messageEncoding: "iso-8859-1",
          altText: `Member ID: ${customer.id}`
        }
      ],
      
      // Visual styling
      backgroundColor: customerMembership.membershipLevel.color || "rgb(79, 70, 229)", // #4F46E5
      foregroundColor: "rgb(255, 255, 255)", // #FFFFFF
      labelColor: "rgb(229, 231, 235)", // #E5E7EB
      
      // Web service for updates
      webServiceURL: PASS_CONFIG.webServiceURL,
      authenticationToken: PASS_CONFIG.authenticationToken,
      
      // Location relevance for iOS
      locations: [
        {
          latitude: 22.3193,
          longitude: 114.1694,
          relevantText: "Show your membership card to get discounts!"
        }
      ],
      
      // Pass metadata
      relevantDate: new Date().toISOString()
    };

    // Add expiration date if available
    if (customerMembership.expirationDate) {
      passJsonContent.expirationDate = new Date(customerMembership.expirationDate).toISOString();
    }

    // Add pass.json to buffers
    iconBuffers['pass.json'] = Buffer.from(JSON.stringify(passJsonContent, null, 2));

    // Create pass using correct PKPass constructor with buffers and certificates
    const pass = new PKPass(
      iconBuffers,
      {
        wwdr: wwdrContent,
        signerCert: signerCertContent,
        signerKey: signerKeyContent,
        signerKeyPassphrase: CERTIFICATE_PATHS.signerKeyPassphrase
      }
    );

    console.log("🔍 Debug: PKPass instance created with proper structure");

    // Generate and return the pass buffer
    const passBuffer = pass.getAsBuffer();
    
    return passBuffer;

  } catch (error) {
    console.error("Error generating real Apple Wallet pass:", error);
    return null;
  }
}

// Test certificate parsing endpoint
async function testCertificates(req: Request, res: Response) {
  try {
    console.log("🔍 Testing certificate parsing...");
    
    // Read certificate contents
    const wwdrContent = fs.readFileSync(CERTIFICATE_PATHS.wwdr, 'utf8');
    const signerCertContent = fs.readFileSync(CERTIFICATE_PATHS.signerCert, 'utf8');
    const signerKeyContent = fs.readFileSync(CERTIFICATE_PATHS.signerKey, 'utf8');

    console.log("🔍 Certificate lengths:", {
      wwdr: wwdrContent.length,
      signerCert: signerCertContent.length,
      signerKey: signerKeyContent.length
    });

    // Try to create PKPass instance
    const pass = new PKPass(
      {},
      {
        wwdr: wwdrContent,
        signerCert: signerCertContent,
        signerKey: signerKeyContent,
        signerKeyPassphrase: CERTIFICATE_PATHS.signerKeyPassphrase
      }
    );

    console.log("✅ PKPass instance created successfully");
    res.json({ success: true, message: "Certificate parsing successful" });
  } catch (error) {
    console.log("❌ Certificate parsing failed:", error);
    res.status(500).json({ error: error.message });
  }
}

// Apple Wallet API Registration Function
export function registerWalletRoutes(app: Express): void {
  
  // Test endpoint for certificate debugging
  app.post('/api/wallet/test-certificates', testCertificates);
  
  // Download test pass file for mobile testing - generates fresh pass for sharing
  app.get("/api/wallet/test-pass-download", async (req: Request, res: Response) => {
    try {
      console.log("📱 Generating fresh test pass for mobile sharing...");
      
      // Create test customer data
      const testCustomer = {
        id: "TEST-CUSTOMER-123",
        name: "Test User",
        email: "test@example.com"
      };
      
      const testMembership = {
        membershipLevel: {
          name: "VIP",
          discountPercentage: 15,
          color: "rgb(79, 70, 229)"
        },
        expirationDate: null
      };
      
      const serialNumber = `TEST-MOBILE-PASS-${Date.now()}`;
      
      // Generate fresh pass buffer
      const passBuffer = await generateRealPass(testCustomer, testMembership, 1250, serialNumber);
      
      if (!passBuffer) {
        return res.status(500).json({ error: "Failed to generate test pass" });
      }
      
      // Set proper headers for iOS sharing compatibility
      res.setHeader('Content-Type', 'application/vnd.apple.pkpass');
      res.setHeader('Content-Disposition', 'attachment; filename="VIP-Membership-Pass.pkpass"');
      res.setHeader('Content-Length', passBuffer.length.toString());
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      
      console.log(`📱 Serving fresh mobile pass: ${passBuffer.length} bytes`);
      res.send(passBuffer);
    } catch (error) {
      console.error("Error generating test pass for mobile:", error);
      res.status(500).json({ error: "Failed to generate test pass" });
    }
  });

  // Special endpoint for Flutter share_plus compatibility - returns pass as file for sharing
  app.get("/api/wallet/share-pass", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user?.id;
      
      if (!customerId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      console.log("📱 Generating pass for Flutter share_plus...");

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
      const totalPoints = rewardPoints ? rewardPoints.reduce((sum, point) => point.isActive ? sum + point.points : sum, 0) : 0;

      // Generate unique serial number
      const serialNumber = `share-${customerId}-${Date.now()}`;

      // Generate real .pkpass file
      const passBuffer = await generateRealPass(customer, customerMembership, totalPoints, serialNumber);
      
      if (!passBuffer) {
        return res.status(500).json({ 
          message: "Failed to generate Apple Wallet pass" 
        });
      }

      // Optimized headers for Flutter share_plus
      const filename = `${customer.name.replace(/[^a-zA-Z0-9]/g, '-')}-Membership.pkpass`;
      
      res.setHeader('Content-Type', 'application/vnd.apple.pkpass');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', passBuffer.length.toString());
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      
      console.log(`📱 Sharing pass for Flutter: ${filename} (${passBuffer.length} bytes)`);
      res.send(passBuffer);

    } catch (error) {
      console.error("Error generating pass for sharing:", error);
      res.status(500).json({ message: "Failed to generate pass for sharing" });
    }
  });
  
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
      const totalPoints = rewardPoints ? rewardPoints.reduce((sum, point) => point.isActive ? sum + point.points : sum, 0) : 0;

      // Generate unique serial number
      const serialNumber = `membership-${customerId}-${Date.now()}`;
      const passTypeIdentifier = PASS_CONFIG.passTypeIdentifier;

      // Generate real .pkpass file
      const passBuffer = await generateRealPass(customer, customerMembership, totalPoints, serialNumber);
      
      if (!passBuffer) {
        return res.status(500).json({ 
          message: "Failed to generate Apple Wallet pass - certificate configuration issue" 
        });
      }

      // Return the .pkpass file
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

      const rewardPoints = await customersStorage.getCustomerRewardPoints(walletPass.customerId);
      const totalPoints = rewardPoints ? rewardPoints.reduce((sum, point) => point.isActive ? sum + point.points : sum, 0) : 0;

      // Update last viewed timestamp
      await db.update(walletPasses)
        .set({ lastViewedAt: new Date() })
        .where(eq(walletPasses.id, walletPass.id));

      // Generate real .pkpass file
      const passBuffer = await generateRealPass(customer, customerMembership, totalPoints, serialNumber);
      
      if (!passBuffer) {
        return res.status(500).json({ 
          message: "Failed to generate Apple Wallet pass - certificate configuration issue"
        });
      }

      // Return the .pkpass file
      res.setHeader('Content-Type', 'application/vnd.apple.pkpass');
      res.setHeader('Content-Disposition', `attachment; filename="membership-${customer.name.replace(/\s+/g, '-')}.pkpass"`);
      res.setHeader('Content-Length', passBuffer.length.toString());
      return res.send(passBuffer);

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

      const totalPoints = rewardPoints ? rewardPoints.reduce((sum, point) => point.isActive ? sum + point.points : sum, 0) : 0;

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
          breakdown: rewardPoints ? rewardPoints.filter(point => point.isActive) : []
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