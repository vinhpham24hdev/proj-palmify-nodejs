const { PKPass } = require("passkit-generator");
const fs = require('fs');
const path = require('path');

console.log("🍎 Creating properly structured Apple Wallet pass...");

try {
  // Load certificate files with proper trimming
  const wwdrContent = fs.readFileSync('./server/certificates/apple_ca_certificate.pem', 'utf8').trim();
  const signerCertContent = fs.readFileSync('./server/certificates/pass_certificate.pem', 'utf8').trim();
  const signerKeyContent = fs.readFileSync('./server/certificates/pass_private_key.pem', 'utf8').trim();

  // Load icon files as buffers (correct approach per documentation)
  const buffers = {};
  
  const iconFiles = [
    'icon.png',
    'icon@2x.png', 
    'icon@3x.png'
  ];

  for (const iconFile of iconFiles) {
    const iconPath = path.join('./server/wallet_icons', iconFile);
    if (fs.existsSync(iconPath)) {
      buffers[iconFile] = fs.readFileSync(iconPath);
      console.log(`✅ Loaded icon: ${iconFile}`);
    } else {
      console.warn(`⚠️  Icon not found: ${iconPath}`);
    }
  }

  // Create pass.json content with proper structure
  const passJsonContent = {
    formatVersion: 1,
    passTypeIdentifier: "pass.com.hatsuhiken",
    teamIdentifier: "U77686QHNF",
    organizationName: "Your Store",
    serialNumber: "SAMPLE-MEMBERSHIP-PASS-" + Date.now(),
    description: "VIP Membership Card",
    
    // Pass type specific object (storeCard in this case)
    storeCard: {
      headerFields: [
        {
          key: "membership-level",
          label: "MEMBERSHIP LEVEL", 
          value: "VIP MEMBER"
        }
      ],
      primaryFields: [
        {
          key: "member-name",
          label: "MEMBER",
          value: "John Doe"
        }
      ],
      secondaryFields: [
        {
          key: "member-since",
          label: "MEMBER SINCE",
          value: "2025"
        },
        {
          key: "discount", 
          label: "DISCOUNT",
          value: "15%"
        }
      ],
      auxiliaryFields: [
        {
          key: "reward-points",
          label: "REWARD POINTS",
          value: "1250"
        },
        {
          key: "total-spent",
          label: "TOTAL SPENT",
          value: "$1,455.00"
        }
      ],
      backFields: [
        {
          key: "benefits",
          label: "MEMBERSHIP BENEFITS",
          value: "• Exclusive member discounts\n• Free shipping on all orders\n• Early access to new products\n• Birthday special offers"
        },
        {
          key: "customer-id",
          label: "CUSTOMER ID",
          value: "CUST-12345"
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
        message: "CUST-12345",
        format: "PKBarcodeFormatQR",
        messageEncoding: "iso-8859-1",
        altText: "Member ID: CUST-12345"
      }
    ],
    
    // Visual styling - use hex colors for iOS compatibility
    backgroundColor: "rgb(79, 70, 229)", // #4F46E5
    foregroundColor: "rgb(255, 255, 255)", // #FFFFFF
    labelColor: "rgb(229, 231, 235)", // #E5E7EB
    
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

  // Add pass.json to buffers
  buffers['pass.json'] = Buffer.from(JSON.stringify(passJsonContent, null, 2));

  console.log("🔍 pass.json content:");
  console.log(JSON.stringify(passJsonContent, null, 2));

  // Create pass using correct PKPass constructor with buffers and certificates
  const pass = new PKPass(
    buffers,
    {
      wwdr: wwdrContent,
      signerCert: signerCertContent,
      signerKey: signerKeyContent,
      signerKeyPassphrase: process.env.PASS_CERT_PASSPHRASE
    }
  );

  console.log("🔍 PKPass instance created with proper structure");

  // Generate the pass buffer
  const passBuffer = pass.getAsBuffer();
  
  // Save the pass
  const fileName = `CORRECT_STRUCTURE_PASS_${new Date().toISOString().replace(/[:.]/g, '-')}.pkpass`;
  fs.writeFileSync(fileName, passBuffer);
  
  console.log(`✅ Properly structured pass created: ${fileName}`);
  console.log(`📱 File size: ${passBuffer.length} bytes`);
  console.log(`🔗 Icons included: ${iconFiles.length}`);
  console.log("🍎 Ready for iOS Wallet app installation");
  console.log(`🎉 Success! Created ${fileName} (${passBuffer.length} bytes)`);
  console.log("📲 This pass should open in iOS Wallet app when dropped on iPhone simulator");

} catch (error) {
  console.error("❌ Error creating pass:", error.message);
  console.error("Stack:", error.stack);
}