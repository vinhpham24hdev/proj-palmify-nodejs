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

// Real pass generation function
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

    // Define icon paths for mobile compatibility
    const iconPaths = {
      icon: path.join(__dirname, '../wallet_icons/icon.png'),
      'icon@2x': path.join(__dirname, '../wallet_icons/icon@2x.png'),
      'icon@3x': path.join(__dirname, '../wallet_icons/icon@3x.png'),
    };

    // Create pass with icons and trimmed certificate content
    const pass = new PKPass(
      iconPaths,
      {
        wwdr: wwdrContent,
        signerCert: signerCertContent,
        signerKey: signerKeyContent,
        signerKeyPassphrase: CERTIFICATE_PATHS.signerKeyPassphrase
      }
    );

    console.log("🔍 Debug: PKPass instance created");

    // Set basic pass properties
    pass.passTypeIdentifier = PASS_CONFIG.passTypeIdentifier;
    pass.teamIdentifier = PASS_CONFIG.teamIdentifier;
    pass.organizationName = PASS_CONFIG.organizationName;
    pass.serialNumber = serialNumber;
    pass.description = `${customerMembership.membershipLevel.name} Membership Card`;

    console.log("🔍 Debug: Basic properties set");

    // Set pass type explicitly - this should fix the "type is missing" error
    pass.type = "storeCard";

    console.log("🔍 Debug: Pass type set to storeCard");

    // Initialize field arrays if they don't exist
    if (!pass.headerFields) pass.headerFields = [];
    if (!pass.primaryFields) pass.primaryFields = [];
    if (!pass.secondaryFields) pass.secondaryFields = [];
    if (!pass.auxiliaryFields) pass.auxiliaryFields = [];
    if (!pass.backFields) pass.backFields = [];
    if (!pass.barcodes) pass.barcodes = [];
    if (!pass.locations) pass.locations = [];

    // Add header fields
    pass.headerFields.push({
      key: "membership-level",
      label: "MEMBERSHIP LEVEL",
      value: customerMembership.membershipLevel.name.toUpperCase()
    });

    // Add primary fields
    pass.primaryFields.push({
      key: "member-name",
      label: "MEMBER",
      value: customer.name
    });

    // Add secondary fields
    pass.secondaryFields.push(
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
    );

    // Add auxiliary fields
    pass.auxiliaryFields.push(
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
    );

    // Add back fields
    pass.backFields.push(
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
    );

    // Add QR Code
    pass.barcodes.push({
      message: customer.id,
      format: "PKBarcodeFormatQR",
      messageEncoding: "iso-8859-1",
      altText: `Member ID: ${customer.id}`
    });

    // Set visual styling
    pass.backgroundColor = customerMembership.membershipLevel.color || "rgb(107, 114, 128)";
    pass.foregroundColor = "rgb(255, 255, 255)";
    pass.labelColor = "rgb(229, 231, 235)";

    // Web service for updates
    pass.webServiceURL = PASS_CONFIG.webServiceURL;
    pass.authenticationToken = PASS_CONFIG.authenticationToken;

    // Location relevance
    pass.locations.push({
      latitude: 22.3193,
      longitude: 114.1694,
      relevantText: "Show your membership card to get discounts!"
    });

    // Pass metadata
    if (customerMembership.expirationDate) {
      pass.expirationDate = new Date(customerMembership.expirationDate).toISOString();
    }
    pass.relevantDate = new Date().toISOString();

    // Generate and return the pass buffer
    const passBuffer = await pass.getAsBuffer();
    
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
  
  // Download test pass file for mobile testing
  app.get("/api/wallet/test-pass-download", async (req: Request, res: Response) => {
    try {
      // Find the most recent iOS-compatible pass file
      const passFiles = fs.readdirSync('.')
        .filter(file => file.startsWith('iOS_COMPATIBLE_MEMBERSHIP_PASS_') && file.endsWith('.pkpass'))
        .sort()
        .reverse();
      
      if (passFiles.length === 0) {
        return res.status(404).json({ error: "No iOS-compatible test pass found" });
      }
      
      const testPassPath = passFiles[0];
      const passBuffer = fs.readFileSync(testPassPath);
      
      res.setHeader('Content-Type', 'application/vnd.apple.pkpass');
      res.setHeader('Content-Disposition', 'attachment; filename="test-membership-pass.pkpass"');
      res.setHeader('Content-Length', passBuffer.length);
      
      console.log(`📱 Serving mobile pass: ${testPassPath} (${passBuffer.length} bytes)`);
      res.send(passBuffer);
    } catch (error) {
      console.error("Error downloading test pass:", error);
      res.status(500).json({ error: "Failed to download test pass" });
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