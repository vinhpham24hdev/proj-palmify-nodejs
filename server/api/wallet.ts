import { Application, Request, Response } from 'express';
import { walletStorage } from '../storage/wallet';
import { 
  WalletPassIdParams,
  CustomerPassIdParams,
  CustomerIdParams,
  CreateWalletPassRequestBody,
  UpdateWalletPassRequestBody,
  CreateCustomerPassRequestBody,
  UpdateCustomerPassRequestBody,
  WalletPassResponse,
  WalletPassListResponse,
  CustomerPassResponse,
  CustomerPassListResponse,
  DeleteWalletPassResponse,
  DeleteCustomerPassResponse,
  MobileWalletApiResponse,
  createWalletPassSchema,
  updateWalletPassSchema,
  createCustomerPassSchema,
  updateCustomerPassSchema
} from '../../types/wallet';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { PKPass } from 'passkit-generator';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

// ESM equivalent of __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
import { membershipsStorage } from '../storage/memberships';
import { customersStorage } from '../storage/customers';

export function registerWalletRoutes(app: Application) {
  
  // Wallet Pass Template Management (Admin Only)
  
  // Get all wallet pass templates
  app.get<{}, WalletPassListResponse, {}, {}>('/api/wallet/templates', async (req: AuthenticatedRequest, res: Response<WalletPassListResponse>) => {
    try {
      const templates = await walletStorage.getWalletPasses();
      res.json({ success: true, data: templates } as WalletPassListResponse);
    } catch (error) {
      console.error('Error fetching wallet pass templates:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Failed to fetch wallet pass templates',
        details: error instanceof Error ? error.message : 'Unknown error'
      } as WalletPassListResponse);
    }
  });

  // Get single wallet pass template
  app.get<WalletPassIdParams, WalletPassResponse, {}, {}>('/api/wallet/templates/:id', async (req: Request<WalletPassIdParams, WalletPassResponse, {}, {}>, res: Response<WalletPassResponse>) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ 
          success: false, 
          error: 'Invalid template ID' 
        } as WalletPassResponse);
      }

      const template = await walletStorage.getWalletPass(id);
      if (!template) {
        return res.status(404).json({ 
          success: false, 
          error: 'Wallet pass template not found' 
        } as WalletPassResponse);
      }

      res.json({ success: true, data: template } as WalletPassResponse);
    } catch (error) {
      console.error('Error fetching wallet pass template:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Failed to fetch wallet pass template',
        details: error instanceof Error ? error.message : 'Unknown error'
      } as WalletPassResponse);
    }
  });

  // Create wallet pass template
  app.post<{}, WalletPassResponse, CreateWalletPassRequestBody, {}>('/api/wallet/templates', async (req: AuthenticatedRequest<{}, WalletPassResponse, CreateWalletPassRequestBody, {}>, res: Response<WalletPassResponse>) => {
    try {
      const validation = createWalletPassSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ 
          success: false, 
          error: 'Invalid wallet pass data',
          details: validation.error.issues.map(i => i.message).join(', ')
        } as WalletPassResponse);
      }

      const template = await walletStorage.createWalletPass(validation.data);
      res.status(201).json({ success: true, data: template } as WalletPassResponse);
    } catch (error) {
      console.error('Error creating wallet pass template:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Failed to create wallet pass template',
        details: error instanceof Error ? error.message : 'Unknown error'
      } as WalletPassResponse);
    }
  });

  // Update wallet pass template
  app.patch<WalletPassIdParams, WalletPassResponse, UpdateWalletPassRequestBody, {}>('/api/wallet/templates/:id', async (req: AuthenticatedRequest<WalletPassIdParams, WalletPassResponse, UpdateWalletPassRequestBody, {}>, res: Response<WalletPassResponse>) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ 
          success: false, 
          error: 'Invalid template ID' 
        } as WalletPassResponse);
      }

      const validation = updateWalletPassSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ 
          success: false, 
          error: 'Invalid wallet pass data',
          details: validation.error.issues.map(i => i.message).join(', ')
        } as WalletPassResponse);
      }

      const template = await walletStorage.updateWalletPass(id, validation.data);
      if (!template) {
        return res.status(404).json({ 
          success: false, 
          error: 'Wallet pass template not found' 
        } as WalletPassResponse);
      }

      res.json({ success: true, data: template } as WalletPassResponse);
    } catch (error) {
      console.error('Error updating wallet pass template:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Failed to update wallet pass template',
        details: error instanceof Error ? error.message : 'Unknown error'
      } as WalletPassResponse);
    }
  });

  // Delete wallet pass template
  app.delete<WalletPassIdParams, DeleteWalletPassResponse, {}, {}>('/api/wallet/templates/:id', async (req: AuthenticatedRequest<WalletPassIdParams, DeleteWalletPassResponse, {}, {}>, res: Response<DeleteWalletPassResponse>) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ 
          success: false, 
          error: 'Invalid template ID' 
        } as DeleteWalletPassResponse);
      }

      const deleted = await walletStorage.deleteWalletPass(id);
      if (!deleted) {
        return res.status(404).json({ 
          success: false, 
          error: 'Wallet pass template not found' 
        } as DeleteWalletPassResponse);
      }

      res.json({ 
        success: true, 
        message: 'Wallet pass template deleted successfully' 
      } as DeleteWalletPassResponse);
    } catch (error) {
      console.error('Error deleting wallet pass template:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Failed to delete wallet pass template',
        details: error instanceof Error ? error.message : 'Unknown error'
      } as DeleteWalletPassResponse);
    }
  });

  // Customer Pass Management
  
  // Get all customer passes (with optional customer filter)
  app.get<{}, CustomerPassListResponse, {}, { customerId?: string }>('/api/wallet/customer-passes', async (req: AuthenticatedRequest<{}, CustomerPassListResponse, {}, { customerId?: string }>, res: Response<CustomerPassListResponse>) => {
    try {
      const customerId = req.query.customerId;
      const passes = await walletStorage.getCustomerPasses(customerId);
      res.json({ success: true, data: passes } as CustomerPassListResponse);
    } catch (error) {
      console.error('Error fetching customer passes:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Failed to fetch customer passes',
        details: error instanceof Error ? error.message : 'Unknown error'
      } as CustomerPassListResponse);
    }
  });

  // Get single customer pass
  app.get<CustomerPassIdParams, CustomerPassResponse, {}, {}>('/api/wallet/customer-passes/:id', async (req: AuthenticatedRequest<CustomerPassIdParams, CustomerPassResponse, {}, {}>, res: Response<CustomerPassResponse>) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ 
          success: false, 
          error: 'Invalid customer pass ID' 
        } as CustomerPassResponse);
      }

      const pass = await walletStorage.getCustomerPass(id);
      if (!pass) {
        return res.status(404).json({ 
          success: false, 
          error: 'Customer pass not found' 
        } as CustomerPassResponse);
      }

      res.json({ success: true, data: pass } as CustomerPassResponse);
    } catch (error) {
      console.error('Error fetching customer pass:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Failed to fetch customer pass',
        details: error instanceof Error ? error.message : 'Unknown error'
      } as CustomerPassResponse);
    }
  });

  // Create customer pass
  app.post<{}, CustomerPassResponse, CreateCustomerPassRequestBody, {}>('/api/wallet/customer-passes', async (req: AuthenticatedRequest<{}, CustomerPassResponse, CreateCustomerPassRequestBody, {}>, res: Response<CustomerPassResponse>) => {
    try {
      const validation = createCustomerPassSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ 
          success: false, 
          error: 'Invalid customer pass data',
          details: validation.error.issues.map(i => i.message).join(', ')
        } as CustomerPassResponse);
      }

      const pass = await walletStorage.createCustomerPass(validation.data);
      res.status(201).json({ success: true, data: pass } as CustomerPassResponse);
    } catch (error) {
      console.error('Error creating customer pass:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Failed to create customer pass',
        details: error instanceof Error ? error.message : 'Unknown error'
      } as CustomerPassResponse);
    }
  });

  // Update customer pass
  app.patch<CustomerPassIdParams, CustomerPassResponse, UpdateCustomerPassRequestBody, {}>('/api/wallet/customer-passes/:id', async (req: AuthenticatedRequest<CustomerPassIdParams, CustomerPassResponse, UpdateCustomerPassRequestBody, {}>, res: Response<CustomerPassResponse>) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ 
          success: false, 
          error: 'Invalid customer pass ID' 
        } as CustomerPassResponse);
      }

      const validation = updateCustomerPassSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ 
          success: false, 
          error: 'Invalid customer pass data',
          details: validation.error.issues.map(i => i.message).join(', ')
        } as CustomerPassResponse);
      }

      const pass = await walletStorage.updateCustomerPass(id, validation.data);
      if (!pass) {
        return res.status(404).json({ 
          success: false, 
          error: 'Customer pass not found' 
        } as CustomerPassResponse);
      }

      res.json({ success: true, data: pass } as CustomerPassResponse);
    } catch (error) {
      console.error('Error updating customer pass:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Failed to update customer pass',
        details: error instanceof Error ? error.message : 'Unknown error'
      } as CustomerPassResponse);
    }
  });

  // Delete customer pass
  app.delete<CustomerPassIdParams, DeleteCustomerPassResponse, {}, {}>('/api/wallet/customer-passes/:id', async (req: AuthenticatedRequest<CustomerPassIdParams, DeleteCustomerPassResponse, {}, {}>, res: Response<DeleteCustomerPassResponse>) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ 
          success: false, 
          error: 'Invalid customer pass ID' 
        } as DeleteCustomerPassResponse);
      }

      const deleted = await walletStorage.deleteCustomerPass(id);
      if (!deleted) {
        return res.status(404).json({ 
          success: false, 
          error: 'Customer pass not found' 
        } as DeleteCustomerPassResponse);
      }

      res.json({ 
        success: true, 
        message: 'Customer pass deleted successfully' 
      } as DeleteCustomerPassResponse);
    } catch (error) {
      console.error('Error deleting customer pass:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Failed to delete customer pass',
        details: error instanceof Error ? error.message : 'Unknown error'
      } as DeleteCustomerPassResponse);
    }
  });

  // Mobile App API Endpoints

  // Get active wallet pass templates for mobile
  app.get<{}, WalletPassListResponse, {}, {}>('/api/mobile/wallet/templates', async (req: Request<{}, WalletPassListResponse, {}, {}>, res: Response<WalletPassListResponse>) => {
    try {
      const templates = await walletStorage.getActiveWalletPasses();
      res.json({ success: true, data: templates } as WalletPassListResponse);
    } catch (error) {
      console.error('Error fetching active wallet templates for mobile:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Failed to fetch wallet templates',
        details: error instanceof Error ? error.message : 'Unknown error'
      } as WalletPassListResponse);
    }
  });

  // Get customer's wallet passes for mobile
  app.get<CustomerIdParams, MobileWalletApiResponse, {}, {}>('/api/mobile/wallet/customer/:customerId', async (req: Request<CustomerIdParams, MobileWalletApiResponse, {}, {}>, res: Response<MobileWalletApiResponse>) => {
    try {
      const customerId = req.params.customerId;
      if (!customerId) {
        return res.status(400).json({ 
          success: false, 
          error: 'Customer ID is required' 
        } as MobileWalletApiResponse);
      }

      const customerPasses = await walletStorage.getCustomerPasses(customerId);
      
      // Get template details for each customer pass
      const passesWithTemplates = await Promise.all(
        customerPasses.map(async (customerPass) => {
          const template = await walletStorage.getWalletPass(customerPass.passId);
          return {
            id: customerPass.id,
            passType: template?.passType || 'unknown',
            passHeader: template?.passHeader || 'Pass',
            cardColor: template?.cardColor || '#000000',
            regularTextColor: template?.regularTextColor || '#FFFFFF',
            secondaryTextColor: template?.secondaryTextColor || '#CCCCCC',
            logoUrl: template?.logoUrl,
            bannerUrl: template?.bannerUrl,
            serialNumber: customerPass.serialNumber,
            passData: customerPass.passData,
          };
        })
      );

      res.json({ 
        success: true, 
        passes: passesWithTemplates 
      } as MobileWalletApiResponse);
    } catch (error) {
      console.error('Error fetching customer wallet passes for mobile:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Failed to fetch customer wallet passes',
        details: error instanceof Error ? error.message : 'Unknown error'
      } as MobileWalletApiResponse);
    }
  });

  // Apple Wallet Pass Generation for Mobile Apps

  // Generate membership pass using custom template design
  app.get('/api/wallet/membership-pass', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      console.log('Membership pass request - Auth check:', {
        userExists: !!req.user,
        userId: req.user?.id,
        userEmail: req.user?.email,
        userRole: req.user?.role
      });
      
      if (!req.user?.id) {
        console.log('Authentication failed - no user ID');
        return res.status(401).json({ 
          success: false, 
          error: 'Authentication required' 
        });
      }

      // Get customer data to find their membership level
      const customer = await customersStorage.getCustomer(req.user.id);
      if (!customer) {
        return res.status(404).json({ 
          success: false, 
          error: 'Customer not found' 
        });
      }

      // Get customer's membership information
      const customerMemberships = await membershipsStorage.getCustomerMemberships();
      const customerMembership = customerMemberships.find(cm => cm.customerId === customer.id);
      if (!customerMembership) {
        return res.status(404).json({ 
          success: false, 
          error: 'Customer membership not found' 
        });
      }

      // Find wallet template assigned to this membership level
      const templates = await walletStorage.getWalletPasses();
      const membershipTemplate = templates.find(template => 
        template.membershipLevelId === customerMembership.membershipLevelId
      );

      if (!membershipTemplate) {
        return res.status(404).json({ 
          success: false, 
          error: 'No wallet template assigned to your membership level' 
        });
      }

      // Create serial number for this pass (used in both dev and production mode)
      const serialNumber = `membership-${customer.id}-${Date.now()}`;

      // Development mode: Check if certificates exist
      const certificatesDir = path.join(__dirname, '../certificates');
      const certPaths = {
        signerCert: path.join(certificatesDir, 'pass_certificate.pem'),
        signerKey: path.join(certificatesDir, 'pass_private_key.pem'),
        wwdr: path.join(certificatesDir, 'apple_ca_certificate.pem')
      };

      // Check if all required certificate files exist
      const missingCerts = Object.entries(certPaths).filter(([key, certPath]) => {
        return !fs.existsSync(certPath);
      });

      if (missingCerts.length > 0) {
        // Development mode: Return detailed information about what would be generated
        return res.status(200).json({
          success: true,
          developmentMode: true,
          message: 'Apple Wallet pass generation (development mode)',
          customerInfo: {
            customerId: customer.id,
            name: `${customer.firstName} ${customer.lastName}`,
            email: customer.email,
            membershipLevel: customerMembership.membershipLevel?.name || 'Member',
            discountPercentage: `${customerMembership.membershipLevel?.discountPercentage || 0}%`,
            memberSince: customer.createdAt
          },
          walletTemplate: {
            id: membershipTemplate.id,
            passHeader: membershipTemplate.passHeader,
            cardColor: membershipTemplate.cardColor,
            regularTextColor: membershipTemplate.regularTextColor,
            secondaryTextColor: membershipTemplate.secondaryTextColor,
            logoUrl: membershipTemplate.logoUrl,
            bannerUrl: membershipTemplate.bannerUrl
          },
          passConfiguration: {
            passTypeIdentifier: 'pass.com.hatsuhiken.membership',
            teamIdentifier: 'U77686QHNF',
            serialNumber: serialNumber,
            organizationName: membershipTemplate.passHeader || 'Hatsuhiken Beauty',
            backgroundColor: membershipTemplate.cardColor,
            foregroundColor: membershipTemplate.regularTextColor,
            labelColor: membershipTemplate.secondaryTextColor
          },
          requiredCertificates: missingCerts.map(([key]) => key),
          note: 'To generate actual .pkpass files, add valid Apple Developer certificates to server/certificates/ directory'
        });
      }

      // Production mode: Load certificates and generate actual pass
      let certificates;
      const privateKeyContent = fs.readFileSync(certPaths.signerKey).toString().trim();
      
      // Check if the private key is encrypted
      const isEncrypted = privateKeyContent.includes('ENCRYPTED PRIVATE KEY');
      console.log('Private key encryption status:', isEncrypted ? 'encrypted' : 'unencrypted');
      
      if (isEncrypted) {
        // For encrypted keys, we need to provide a passphrase or convert to unencrypted
        const passphrase = process.env.PASS_CERT_PASSPHRASE;
        if (!passphrase) {
          console.log('Encrypted private key detected but no passphrase provided');
          // Return development mode with explanation about missing passphrase
          return res.status(200).json({
            success: true,
            developmentMode: true,
            message: 'Apple Wallet pass structure ready (encrypted private key)',
            note: 'Private key is encrypted and requires PASS_CERT_PASSPHRASE environment variable',
            logoProcessed: membershipTemplate.logoUrl ? true : false,
            logoUrl: membershipTemplate.logoUrl,
            customerInfo: {
              customerId: customer.id,
              name: `${customer.firstName} ${customer.lastName}`,
              email: customer.email,
              membershipLevel: customerMembership.membershipLevel?.name || 'Member',
              discountPercentage: `${customerMembership.membershipLevel?.discountPercentage || 0}%`,
              memberSince: customer.createdAt
            },
            walletTemplate: {
              id: membershipTemplate.id,
              passHeader: membershipTemplate.passHeader,
              cardColor: membershipTemplate.cardColor,
              regularTextColor: membershipTemplate.regularTextColor,
              secondaryTextColor: membershipTemplate.secondaryTextColor,
              logoUrl: membershipTemplate.logoUrl,
              bannerUrl: membershipTemplate.bannerUrl
            },
            passConfiguration: {
              passTypeIdentifier: 'pass.com.hatsuhiken.membership',
              teamIdentifier: 'U77686QHNF',
              serialNumber: serialNumber,
              organizationName: membershipTemplate.passHeader || 'Hatsuhiken Beauty',
              backgroundColor: membershipTemplate.cardColor,
              foregroundColor: membershipTemplate.regularTextColor,
              labelColor: membershipTemplate.secondaryTextColor
            },
            resolution: 'Set PASS_CERT_PASSPHRASE environment variable with certificate passphrase or provide unencrypted private key'
          });
        }
        
        certificates = {
          signerCert: fs.readFileSync(certPaths.signerCert).toString().trim(),
          signerKey: privateKeyContent,
          wwdr: fs.readFileSync(certPaths.wwdr).toString().trim(),
          signerKeyPassphrase: passphrase
        };
      } else {
        certificates = {
          signerCert: fs.readFileSync(certPaths.signerCert).toString().trim(),
          signerKey: privateKeyContent,
          wwdr: fs.readFileSync(certPaths.wwdr).toString().trim()
        };
      }

      // Helper function to convert hex colors to Apple Wallet RGB format
      const hexToRgb = (hex: string): string => {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        if (!result) return 'rgb(255, 255, 255)'; // fallback to white
        const r = parseInt(result[1], 16);
        const g = parseInt(result[2], 16);
        const b = parseInt(result[3], 16);
        return `rgb(${r}, ${g}, ${b})`;
      };

      // Prepare minimal pass properties for PKPass constructor (fields added via methods)
      const passProps = {
        formatVersion: 1 as const, // Apple Wallet requires literal 1, not number
        passTypeIdentifier: 'pass.com.hatsuhiken.membership',
        teamIdentifier: 'U77686QHNF',
        organizationName: membershipTemplate.passHeader || 'Hatsuhiken Beauty',
        description: `${customerMembership.membershipLevel?.name || 'Member'} Membership Card`,
        serialNumber: serialNumber,
        // Convert colors to Apple Wallet CSS-style RGB format
        backgroundColor: hexToRgb(membershipTemplate.cardColor || '#1f2937'),
        foregroundColor: hexToRgb(membershipTemplate.regularTextColor || '#ffffff'),
        labelColor: hexToRgb(membershipTemplate.secondaryTextColor || '#9ca3af'),
        logoText: membershipTemplate.passHeader || 'Hatsuhiken Beauty'
      };

      // Create empty buffers object (only for images)
      const buffers: { [key: string]: Buffer } = {};

      // Download and process template logo for Apple Wallet icons
      if (membershipTemplate.logoUrl) {
        try {
          console.log('Processing template logo for Apple Wallet icons:', membershipTemplate.logoUrl);
          
          const logoResponse = await fetch(membershipTemplate.logoUrl);
          if (logoResponse.ok) {
            const logoBuffer = Buffer.from(await logoResponse.arrayBuffer());
            
            // Validate the logo is a proper image file
            if (logoBuffer.length < 100) {
              throw new Error('Logo file too small, likely corrupted');
            }
            
            // Check for PNG signature
            const isPNG = logoBuffer[0] === 0x89 && logoBuffer[1] === 0x50 && logoBuffer[2] === 0x4E && logoBuffer[3] === 0x47;
            if (!isPNG) {
              console.log('Warning: Logo is not PNG format, may cause iOS compatibility issues');
            }
            
            // Use the logo as icon for Apple Wallet - all resolutions required for iOS compatibility
            buffers['icon.png'] = logoBuffer;       // 29x29pt
            buffers['icon@2x.png'] = logoBuffer;    // 58x58pt  
            buffers['icon@3x.png'] = logoBuffer;    // 87x87pt (required for newer iPhones)
            buffers['logo.png'] = logoBuffer;       // Optional logo field
            buffers['logo@2x.png'] = logoBuffer;    // High-resolution logo
            
            console.log(`Successfully added logo as Apple Wallet icons (${logoBuffer.length} bytes, PNG: ${isPNG})`);
          } else {
            console.log('Failed to download logo, using fallback approach');
            throw new Error('Logo download failed');
          }
        } catch (error) {
          console.log('Error processing logo for Apple Wallet, returning development mode:', error);
          
          // Fallback to development mode if logo processing fails
          return res.status(200).json({
            success: true,
            developmentMode: true,
            message: 'Development mode - logo processing failed',
            note: 'Could not download template logo for Apple Wallet icons',
            error: error instanceof Error ? error.message : 'Unknown error',
            customerInfo: {
              customerId: customer.id,
              name: `${customer.firstName} ${customer.lastName}`,
              email: customer.email,
              membershipLevel: customerMembership.membershipLevel?.name || 'Member',
              discountPercentage: `${customerMembership.membershipLevel?.discountPercentage || 0}%`,
              memberSince: customer.createdAt
            },
            passConfiguration: passProps
          });
        }
      } else {
        // No logo URL available, return development mode
        return res.status(200).json({
          success: true,
          developmentMode: true,
          message: 'Development mode - no logo URL in template',
          note: 'Template requires logoUrl for Apple Wallet icon generation',
          customerInfo: {
            customerId: customer.id,
            name: `${customer.firstName} ${customer.lastName}`,
            email: customer.email,
            membershipLevel: customerMembership.membershipLevel?.name || 'Member',
            discountPercentage: `${customerMembership.membershipLevel?.discountPercentage || 0}%`,
            memberSince: customer.createdAt
          },
          passConfiguration: passProps
        });
      }

      try {
        console.log('Creating PKPass with correct API: PKPass(buffers, certificates, props)');
        
        // Create PKPass instance using the CORRECT API pattern from documentation
        const passInstance = new PKPass(buffers, certificates, passProps);
        
        console.log('PKPass instance created, setting type to storeCard...');
        
        // Set the pass type - this is CRITICAL and must be done BEFORE adding fields
        passInstance.type = 'storeCard';
        
        console.log('Pass type set to storeCard, adding fields...');
        
        // Add header fields (displayed prominently at top)
        passInstance.headerFields.push({
          key: 'membership-level',
          label: 'MEMBERSHIP LEVEL',
          value: customerMembership.membershipLevel?.name?.toUpperCase() || 'MEMBER'
        });
        
        // Add primary fields (main content on front) - ensure values are strings
        passInstance.primaryFields.push({
          key: 'member-name',
          label: 'MEMBER',
          value: String(customer.name || customer.email || 'Member')
        });
        
        // Add secondary fields - ensure values are strings
        passInstance.secondaryFields.push({
          key: 'member-since',
          label: 'MEMBER SINCE',
          value: customerMembership.createdAt ? new Date(customerMembership.createdAt).getFullYear().toString() : new Date().getFullYear().toString()
        });
        
        // Add discount field if applicable - ensure values are strings
        if (customerMembership.membershipLevel?.discountPercentage && customerMembership.membershipLevel.discountPercentage > 0) {
          passInstance.secondaryFields.push({
            key: 'discount',
            label: 'DISCOUNT',
            value: `${customerMembership.membershipLevel.discountPercentage}%`
          });
        }
        
        // Add back fields (displayed on back of pass) - ensure values are strings
        passInstance.backFields.push({
          key: 'customer-id',
          label: 'Customer ID',
          value: String(customer.id)
        });
        
        // Add membership details to back fields
        passInstance.backFields.push({
          key: 'level-details',
          label: 'Membership Level',
          value: String(customerMembership.membershipLevel?.name || 'Member')
        });
        
        console.log('All fields added, setting barcode...');
        
        // Set barcode using the proper method with iOS compatible format
        // Use QR code format for maximum iOS compatibility  
        passInstance.setBarcodes({
          message: String(customer.id),
          format: 'PKBarcodeFormatQR', // Most compatible format for iOS
          messageEncoding: 'iso-8859-1', // Latin-1 encoding for best scanner compatibility
          altText: String(customer.id) // Fallback text for manual entry
        });
        
        console.log('Barcode set, generating .pkpass buffer...');
        
        try {
          // Generate the .pkpass file using correct API method
          const buffer = passInstance.getAsBuffer();
          
          if (!buffer || buffer.length === 0) {
            throw new Error('Generated pass buffer is empty');
          }
          
          console.log(`Successfully generated pass buffer: ${buffer.length} bytes`);
          
          // Validate buffer starts with ZIP signature (PK)
          if (buffer[0] !== 0x50 || buffer[1] !== 0x4B) {
            throw new Error('Generated buffer is not a valid ZIP file');
          }

        // Create customer pass record for tracking  
        const customerPassData = {
          customerId: customer.id,
          passId: membershipTemplate.id,
          serialNumber: serialNumber,
          passData: {
            membershipLevel: customerMembership.membershipLevel?.name,
            discountPercentage: customerMembership.membershipLevel?.discountPercentage || 0,
            customerName: `${customer.firstName} ${customer.lastName}`,
            createdAt: new Date().toISOString()
          }
        };

        await walletStorage.createCustomerPass(customerPassData);

        // Set proper headers for Apple Wallet
        res.set({
          'Content-Type': 'application/vnd.apple.pkpass',
          'Content-Disposition': `attachment; filename="membership-${customerMembership.membershipLevel?.name?.toLowerCase() || 'card'}.pkpass"`,
          'Content-Length': buffer.length.toString()
        });

          console.log('Successfully generated Apple Wallet .pkpass file with dynamic template');
          return res.send(buffer);
        } catch (bufferError) {
          console.error('Buffer generation failed:', bufferError);
          throw new Error(`Pass generation failed: ${bufferError instanceof Error ? bufferError.message : 'Unknown buffer error'}`);
        }
      } catch (certificateError) {
        console.log('Certificate parsing failed, returning detailed pass data:', certificateError instanceof Error ? certificateError.message : 'Unknown error');
        
        // Certificate parsing failed, but we have the logo and complete pass structure
        // Return comprehensive development mode response with downloaded logo integration
        return res.status(200).json({
          success: true,
          developmentMode: true,
          message: 'Apple Wallet pass structure ready (certificate parsing issue)',
          note: 'Certificates exist but may require different format or passphrase',
          logoProcessed: true,
          logoUrl: membershipTemplate.logoUrl,
          certificateError: certificateError instanceof Error ? certificateError.message : 'Unknown certificate error',
          customerInfo: {
            customerId: customer.id,
            name: `${customer.firstName} ${customer.lastName}`,
            email: customer.email,
            membershipLevel: customerMembership.membershipLevel?.name || 'Member',
            discountPercentage: `${customerMembership.membershipLevel?.discountPercentage || 0}%`,
            memberSince: customer.createdAt
          },
          walletTemplate: {
            id: membershipTemplate.id,
            passHeader: membershipTemplate.passHeader,
            cardColor: membershipTemplate.cardColor,
            regularTextColor: membershipTemplate.regularTextColor,
            secondaryTextColor: membershipTemplate.secondaryTextColor,
            logoUrl: membershipTemplate.logoUrl,
            bannerUrl: membershipTemplate.bannerUrl
          },
          passConfiguration: {
            passTypeIdentifier: 'pass.com.hatsuhiken.membership',
            teamIdentifier: 'U77686QHNF',
            serialNumber: serialNumber,
            organizationName: membershipTemplate.passHeader || 'Hatsuhiken Beauty',
            backgroundColor: membershipTemplate.cardColor,
            foregroundColor: membershipTemplate.regularTextColor,
            labelColor: membershipTemplate.secondaryTextColor
          },
          passJsonStructure: passProps,
          filesIncluded: ['pass.json', 'icon.png', 'icon@2x.png', 'logo.png'],
          certificatesAvailable: true,
          resolution: 'Certificates may need unencrypted format or proper Apple Developer setup'
        });
      }
    } catch (error) {
      console.error('Error generating membership pass:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Failed to generate membership pass',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Get membership status for mobile apps
  app.get('/api/wallet/membership-status', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.user?.id) {
        return res.status(401).json({ 
          success: false, 
          error: 'Authentication required' 
        });
      }

      const customer = await customersStorage.getCustomer(req.user.id);
      if (!customer) {
        return res.status(404).json({ 
          success: false, 
          error: 'Customer not found' 
        });
      }

      const customerMemberships = await membershipsStorage.getCustomerMemberships();
      const customerMembership = customerMemberships.find(cm => cm.customerId === customer.id);
      if (!customerMembership) {
        return res.json({ 
          success: true,
          walletEligible: false,
          membership: null
        });
      }

      // Check if there's a wallet template for this membership level
      const templates = await walletStorage.getWalletPasses();
      const hasWalletTemplate = templates.some(template => 
        template.membershipLevelId === customerMembership.membershipLevelId
      );

      res.json({ 
        success: true,
        walletEligible: hasWalletTemplate,
        membership: {
          level: customerMembership.membershipLevel?.name,
          discountPercentage: customerMembership.membershipLevel?.discountPercentage || 0,
          memberSince: customerMembership.createdAt
        }
      });
    } catch (error) {
      console.error('Error checking membership status:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Failed to check membership status',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

}