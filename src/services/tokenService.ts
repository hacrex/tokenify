
import { TokenParams, SubscriptionPlan } from '@/types/token';
import { useToast } from '@/hooks/use-toast';
import { Connection, PublicKey } from '@solana/web3.js';
import { createSolanaToken, setupTokenMetadata } from '@/utils/tokenCreation';

// Track token creation limits and usage
interface TokenCreationLimit {
  plan: SubscriptionPlan;
  monthlyLimit: number;
  used: number;
}

// Define pricing tiers and limits
const subscriptionLimits: Record<SubscriptionPlan, TokenCreationLimit> = {
  [SubscriptionPlan.FREE]: {
    plan: SubscriptionPlan.FREE,
    monthlyLimit: 2,
    used: 0
  },
  [SubscriptionPlan.BASIC]: {
    plan: SubscriptionPlan.BASIC,
    monthlyLimit: 10,
    used: 0
  },
  [SubscriptionPlan.PRO]: {
    plan: SubscriptionPlan.PRO,
    monthlyLimit: 50,
    used: 0
  },
  [SubscriptionPlan.ENTERPRISE]: {
    plan: SubscriptionPlan.ENTERPRISE,
    monthlyLimit: 1000,
    used: 0
  }
};

// User data store - in a real app, this would be in a database
let currentUserPlan: SubscriptionPlan = SubscriptionPlan.FREE;
let userTokensCreated = 0;

// Functions to manage subscription and token creation
export const getUserSubscriptionPlan = (): SubscriptionPlan => {
  // In a real implementation, this would fetch from a user database
  return currentUserPlan;
};

export const setUserSubscriptionPlan = (plan: SubscriptionPlan): void => {
  currentUserPlan = plan;
};

export const getRemainingTokenCreations = (): number => {
  const plan = getUserSubscriptionPlan();
  const limit = subscriptionLimits[plan].monthlyLimit;
  return Math.max(0, limit - userTokensCreated);
};

export const canCreateToken = (): boolean => {
  return getRemainingTokenCreations() > 0;
};

export const trackTokenCreation = (): void => {
  userTokensCreated += 1;
};

// The main token creation service
export const createToken = async (
  connection: Connection,
  publicKey: PublicKey,
  sendTransaction: any,
  tokenParams: TokenParams
): Promise<{ success: boolean; mintAddress?: string; txHash?: string; error?: string }> => {
  try {
    // Check if user can create token based on their plan
    if (!canCreateToken()) {
      return {
        success: false,
        error: `You've reached your monthly token creation limit. Upgrade your plan to create more tokens.`
      };
    }

    // Create the token on Solana
    console.log('Creating token with params:', tokenParams);
    const { mintAddress, txHash } = await createSolanaToken(
      connection,
      publicKey,
      sendTransaction,
      tokenParams
    );

    // Set up token metadata
    await setupTokenMetadata(
      connection,
      { publicKey },
      tokenParams,
      mintAddress
    );

    // Track this token creation for the user's quota
    trackTokenCreation();

    return {
      success: true,
      mintAddress,
      txHash
    };
  } catch (error) {
    console.error('Token creation service error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error creating token'
    };
  }
};

// Get subscription plan details for display
export const getSubscriptionPlans = (): Record<SubscriptionPlan, any> => {
  return {
    [SubscriptionPlan.FREE]: {
      id: SubscriptionPlan.FREE,
      name: 'Free Tier',
      price: 0,
      period: 'month',
      description: 'Get started with basic token creation',
      tokenAllowance: 2,
      features: [
        { name: 'Basic token creation', included: true },
        { name: 'Standard metadata', included: true },
        { name: 'Community support', included: true },
        { name: 'Advanced token features', included: false },
        { name: 'Priority support', included: false }
      ]
    },
    [SubscriptionPlan.BASIC]: {
      id: SubscriptionPlan.BASIC,
      name: 'Basic',
      price: 19.99,
      period: 'month',
      description: 'Perfect for creators just getting started',
      tokenAllowance: 10,
      features: [
        { name: 'Basic token creation', included: true },
        { name: 'Standard metadata', included: true },
        { name: 'Community support', included: true },
        { name: 'Social links', included: true },
        { name: 'Advanced token features', included: false },
        { name: 'Priority support', included: false }
      ]
    },
    [SubscriptionPlan.PRO]: {
      id: SubscriptionPlan.PRO,
      name: 'Professional',
      price: 49.99,
      period: 'month',
      description: 'For serious creators and businesses',
      tokenAllowance: 50,
      highlighted: true,
      features: [
        { name: 'Basic token creation', included: true },
        { name: 'Standard metadata', included: true },
        { name: 'Advanced token features', included: true },
        { name: 'Social links', included: true },
        { name: 'Priority support', included: true },
        { name: 'Custom token analytics', included: true }
      ]
    },
    [SubscriptionPlan.ENTERPRISE]: {
      id: SubscriptionPlan.ENTERPRISE,
      name: 'Enterprise',
      price: 199.99,
      period: 'month',
      description: 'Custom solutions for large organizations',
      tokenAllowance: 1000,
      features: [
        { name: 'Unlimited token creation', included: true },
        { name: 'Advanced token features', included: true },
        { name: 'Dedicated support', included: true },
        { name: 'Custom development', included: true },
        { name: 'White-label solution', included: true }
      ]
    }
  };
};
