/**
 * Create Test Customer with Supabase Auth
 * Creates a customer account that can actually log in
 */

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase configuration');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function createTestCustomer() {
  try {
    const customerData = {
      email: 'testcustomer@example.com',
      password: 'password123',
      firstName: 'Test',
      lastName: 'Customer',
      name: 'Test Customer',
      phone: '+1234567890',
      address: '123 Test Street',
      city: 'Test City',
      state: 'TC',
      country: 'USA',
      zipCode: '12345',
      birthMonth: 6,
      birthDay: 15,
      birthYear: 1990,
      ageGroup: '25-34',
      gender: 'prefer-not-to-say',
      languagePreference: 'en',
      referrer: 'test',
      marketingConsent: true,
      termsAccepted: true,
      privacyPolicyAccepted: true,
      dataCollectionConsent: true,
      emailNotifications: true,
      mobileAppPush: true
    };

    console.log('Creating Supabase Auth user...');
    
    // Create user in Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: customerData.email,
      password: customerData.password,
      email_confirm: true,
      user_metadata: {
        firstName: customerData.firstName,
        lastName: customerData.lastName,
        full_name: customerData.name,
        birthMonth: customerData.birthMonth,
        birthDay: customerData.birthDay,
        birthYear: customerData.birthYear,
        ageGroup: customerData.ageGroup,
        gender: customerData.gender,
        languagePreference: customerData.languagePreference,
        referrer: customerData.referrer,
        marketingConsent: customerData.marketingConsent,
        termsAccepted: customerData.termsAccepted,
        privacyPolicyAccepted: customerData.privacyPolicyAccepted,
        dataCollectionConsent: customerData.dataCollectionConsent,
        emailNotifications: customerData.emailNotifications,
        mobileAppPush: customerData.mobileAppPush,
        email_verified: true
      }
    });

    if (authError) {
      console.error('Failed to create auth user:', authError);
      return;
    }

    console.log('Auth user created:', authData.user.id);

    // Create customer record in database
    console.log('Creating customer database record...');
    
    const response = await fetch('http://localhost:5000/api/shop/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(customerData),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Failed to create customer record:', errorData);
      return;
    }

    const result = await response.json();
    console.log('✅ Test customer created successfully!');
    console.log('📧 Email: testcustomer@example.com');
    console.log('🔑 Password: password123');
    console.log('🆔 Customer ID:', result.customer?.id);
    console.log('\nYou can now test login at /shop/login');

  } catch (error) {
    console.error('Error creating test customer:', error);
  }
}

createTestCustomer();