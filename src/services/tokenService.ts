
import { Connection, PublicKey } from '@solana/web3.js';
import { TokenParams } from '@/types/token';

// Define service tiers with token creation limits
export enum ServiceTier {
  FREE = 'free',
  BASIC = 'basic',
  PRO = 'pro',
  ENTERPRISE = 'enterprise'
}

// Define the subscription plan structure
export interface SubscriptionPlan {
  id: ServiceTier;
  name: string;
  description: string;
  price: number;
  tokensPerMonth: number;
  features: string[];
  isPopular?: boolean;
}

// Define the service tier details and limits
export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: ServiceTier.FREE,
    name: 'Free',
    description: 'For hobbyists and learners',
    price: 0,
    tokensPerMonth: 2,
    features: [
      'Create up to 2 tokens per month',
      'Basic token metadata',
      'Community support'
    ]
  },
  {
    id: ServiceTier.BASIC,
    name: 'Basic',
    description: 'For creators and small projects',
    price: 9.99,
    tokensPerMonth: 10,
    features: [
      'Create up to 10 tokens per month',
      'Enhanced metadata',
      'Basic analytics',
      'Email support'
    ],
    isPopular: true
  },
  {
    id: ServiceTier.PRO,
    name: 'Professional',
    description: 'For professional projects',
    price: 29.99,
    tokensPerMonth: 50,
    features: [
      'Create up to 50 tokens per month',
      'Advanced metadata and royalties',
      'Detailed analytics',
      'Priority support',
      'Token verification'
    ]
  },
  {
    id: ServiceTier.ENTERPRISE,
    name: 'Enterprise',
    description: 'For businesses and large projects',
    price: 99.99,
    tokensPerMonth: -1, // Unlimited
    features: [
      'Unlimited token creation',
      'White-label solution',
      'Advanced security options',
      'Dedicated account manager',
      'API access',
      'Custom features'
    ]
  }
];

// Token service to handle token creation with SaaS functionality
class TokenService {
  private static instance: TokenService;
  
  // Use a singleton pattern for the service
  public static getInstance(): TokenService {
    if (!TokenService.instance) {
      TokenService.instance = new TokenService();
    }
    return TokenService.instance;
  }
  
  // Check if user can create a token based on their subscription tier
  public async canCreateToken(
    walletAddress: string, 
    tier: ServiceTier = ServiceTier.FREE
  ): Promise<{ canCreate: boolean; reason?: string }> {
    try {
      // In a real application, this would check against a database
      // For demo purposes, we'll simulate this with local storage
      const storageKey = `token_creation_count_${walletAddress}`;
      const currentMonth = new Date().getMonth();
      const storedData = localStorage.getItem(storageKey);
      
      let data = {
        count: 0,
        month: currentMonth,
        tier: tier
      };
      
      if (storedData) {
        const parsedData = JSON.parse(storedData);
        
        // Reset count if it's a new month
        if (parsedData.month !== currentMonth) {
          data.count = 0;
        } else {
          data = parsedData;
        }
      }
      
      // Get the limit for the current tier
      const tierInfo = SUBSCRIPTION_PLANS.find(plan => plan.id === tier);
      const limit = tierInfo?.tokensPerMonth || 0;
      
      // Check if user has reached their limit (unlimited if -1)
      if (limit === -1 || data.count < limit) {
        return { canCreate: true };
      }
      
      return { 
        canCreate: false, 
        reason: `You've reached your monthly limit of ${limit} tokens for your ${tierInfo?.name} plan. Consider upgrading.`
      };
    } catch (error) {
      console.error('Error checking token creation limit:', error);
      return { canCreate: true }; // Default to allowing creation if check fails
    }
  }
  
  // Record a token creation
  public recordTokenCreation(walletAddress: string, tier: ServiceTier = ServiceTier.FREE): void {
    try {
      const storageKey = `token_creation_count_${walletAddress}`;
      const currentMonth = new Date().getMonth();
      const storedData = localStorage.getItem(storageKey);
      
      let data = {
        count: 1,
        month: currentMonth,
        tier: tier
      };
      
      if (storedData) {
        const parsedData = JSON.parse(storedData);
        
        // Reset count if it's a new month
        if (parsedData.month !== currentMonth) {
          data.count = 1;
        } else {
          data.count = parsedData.count + 1;
          data.tier = tier;
        }
      }
      
      localStorage.setItem(storageKey, JSON.stringify(data));
    } catch (error) {
      console.error('Error recording token creation:', error);
    }
  }
  
  // Get user's subscription information
  public getUserSubscription(walletAddress: string): {
    tier: ServiceTier;
    tokensCreated: number;
    tokensLimit: number;
    renewalDate: Date;
  } {
    try {
      // In a real application, this would come from a database
      // For demo purposes, we'll simulate with local storage
      const storageKey = `token_creation_count_${walletAddress}`;
      const currentMonth = new Date().getMonth();
      const storedData = localStorage.getItem(storageKey);
      
      let tier = ServiceTier.FREE;
      let count = 0;
      
      if (storedData) {
        const parsedData = JSON.parse(storedData);
        
        // Only count tokens from the current month
        if (parsedData.month === currentMonth) {
          count = parsedData.count;
          tier = parsedData.tier || ServiceTier.FREE;
        }
      }
      
      // Get the plan details
      const plan = SUBSCRIPTION_PLANS.find(p => p.id === tier) || SUBSCRIPTION_PLANS[0];
      
      // Calculate renewal date (first day of next month)
      const renewalDate = new Date();
      renewalDate.setMonth(renewalDate.getMonth() + 1);
      renewalDate.setDate(1);
      renewalDate.setHours(0, 0, 0, 0);
      
      return {
        tier,
        tokensCreated: count,
        tokensLimit: plan.tokensPerMonth,
        renewalDate
      };
    } catch (error) {
      console.error('Error getting user subscription:', error);
      
      // Return default values if there's an error
      const renewalDate = new Date();
      renewalDate.setMonth(renewalDate.getMonth() + 1);
      renewalDate.setDate(1);
      
      return {
        tier: ServiceTier.FREE,
        tokensCreated: 0,
        tokensLimit: 2,
        renewalDate
      };
    }
  }
}

export default TokenService;
