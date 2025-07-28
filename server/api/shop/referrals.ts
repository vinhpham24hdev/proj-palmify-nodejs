import type { Express, Request, Response } from "express";
import { shopStorage } from '../../storage/shop';
import { referralsStorage } from '../../storage/referrals';
import { 
  customerAuth,
  AuthenticatedRequest 
} from '../../middleware/auth';
import {
  // Used Types Only
  GetReferralCodeParams, GetReferralCodeResponse, GetReferralCodeRequestBody, GetReferralCodeQuery,
  GetReferralsParams, GetReferralsResponse, GetReferralsRequestBody, GetReferralsQuery
} from '../../../types/shopReferrals';

export function registerReferralRoutes(app: Express): void {
  
  // Get Customer Referral Code (authenticated)
  app.get<GetReferralCodeParams, GetReferralCodeResponse, GetReferralCodeRequestBody, GetReferralCodeQuery>('/api/shop/referral-code', customerAuth, async (req: AuthenticatedRequest<GetReferralCodeParams, GetReferralCodeResponse, GetReferralCodeRequestBody, GetReferralCodeQuery>, res: Response<GetReferralCodeResponse>) => {
    try {
      const customerId = req.user!.id;
      console.log('Getting referral code for customer:', customerId);
      
      let referralCode = await shopStorage.getCustomerReferralCode(customerId);
      console.log('Initial referral code lookup result:', referralCode ? referralCode.code : 'null');
      
      // If no referral code exists, generate one automatically
      if (!referralCode) {
        console.log('No referral code found, generating new one...');
        try {
          const generatedCode = await referralsStorage.generateReferralCode(customerId);
          console.log('Generated code:', generatedCode);
          referralCode = await shopStorage.getCustomerReferralCode(customerId);
          console.log('Retrieved generated code:', referralCode ? referralCode.code : 'still null');
        } catch (genError) {
          console.error('Error generating referral code:', genError);
          return res.status(500).json({ message: 'Failed to generate referral code' });
        }
      }
      
      if (!referralCode) {
        console.error('Still no referral code after generation attempt');
        return res.status(500).json({ message: 'Unable to get or generate referral code' });
      }
      
      console.log('Returning referral code:', referralCode.code);
      res.json({ referralCode });
    } catch (error) {
      console.error('Error fetching referral code:', error);
      res.status(500).json({ message: 'Failed to fetch referral code' });
    }
  });

  // Get Customer Referrals (authenticated)
  app.get<GetReferralsParams, GetReferralsResponse, GetReferralsRequestBody, GetReferralsQuery>('/api/shop/referrals', customerAuth, async (req: AuthenticatedRequest<GetReferralsParams, GetReferralsResponse, GetReferralsRequestBody, GetReferralsQuery>, res: Response<GetReferralsResponse>) => {
    try {
      const customerId = req.user!.id;
      const referrals = await shopStorage.getCustomerReferrals(customerId);
      res.json({
        referrals,
        totalCount: referrals.length
      });
    } catch (error) {
      console.error('Error fetching referrals:', error);
      res.status(500).json({ message: 'Failed to fetch referrals' });
    }
  });
}