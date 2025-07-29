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
      if (!req.user?.id) {
        return res.status(401).json({ 
          success: false, 
          error: 'Authentication required' 
        });
      }

      // Return simplified response for testing/debugging
      return res.json({
        success: true,
        message: 'Wallet pass generation in development',
        customerData: {
          userId: req.user.id,
          email: req.user.email
        }
      });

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

      // Load Apple Developer certificates
      const certificatesDir = path.join(__dirname, '../certificates');
      const certificates = {
        signerCert: fs.readFileSync(path.join(certificatesDir, 'pass_certificate.pem')),
        signerKey: fs.readFileSync(path.join(certificatesDir, 'pass_private_key.pem')),
        wwdr: fs.readFileSync(path.join(certificatesDir, 'apple_ca_certificate.pem')),
        signerKeyPassphrase: 'your-passphrase'
      };

      // Create PKPass instance with proper model and certificates
      const passModel = {
        passTypeIdentifier: 'pass.com.hatsuhiken.membership',
        teamIdentifier: 'U77686QHNF',
        organizationName: membershipTemplate.passHeader,
        description: `${customerMembership.membershipLevel?.name || 'Member'} Membership Card`,
        serialNumber: `membership-${customer.id}-${Date.now()}`,
        backgroundColor: membershipTemplate.cardColor,
        foregroundColor: membershipTemplate.regularTextColor,
        labelColor: membershipTemplate.secondaryTextColor,
        formatVersion: 1,
        storeCard: {
          headerFields: [
            {
              key: 'membership-level',
              label: 'MEMBERSHIP LEVEL',
              value: customerMembership.membershipLevel?.name?.toUpperCase() || 'MEMBER'
            }
          ],
          primaryFields: [
            {
              key: 'member-name',
              label: 'MEMBER',
              value: customer.name || customer.email
            }
          ],
          secondaryFields: [
            {
              key: 'member-since',
              label: 'MEMBER SINCE',
              value: customerMembership.createdAt ? new Date(customerMembership.createdAt).getFullYear().toString() : new Date().getFullYear().toString()
            }
          ],
          backFields: []
        },
        barcodes: [
          {
            message: customer.id,
            format: 'PKBarcodeFormatQR',
            messageEncoding: 'iso-8859-1'
          }
        ]
      };

      // Add discount field if applicable
      if (customerMembership.membershipLevel?.discountPercentage && customerMembership.membershipLevel.discountPercentage > 0) {
        passModel.storeCard.secondaryFields.push({
          key: 'discount',
          label: 'DISCOUNT',
          value: `${customerMembership.membershipLevel.discountPercentage}%`
        });
      }

      const pass = new PKPass(certificates, passModel);

      // Add logo if available (Note: Real logo processing requires downloading and resizing the image)
      if (membershipTemplate.logoUrl) {
        console.log('Logo URL available for pass:', membershipTemplate.logoUrl);
        // In production, download and add the logo as a buffer to the pass
      }

      // Generate the .pkpass file
      const buffer = await pass.getAsBuffer();

      // Create customer pass record for tracking  
      const serialNumber = `membership-${customer.id}-${Date.now()}`;
      const customerPassData = {
        customerId: customer.id,
        passId: membershipTemplate.id,
        serialNumber: serialNumber,
        passData: {
          membershipLevel: customerMembership.membershipLevel?.name,
          discountPercentage: customerMembership.membershipLevel?.discountPercentage || 0,
          customerName: customer.name || customer.email,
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

      res.send(buffer);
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