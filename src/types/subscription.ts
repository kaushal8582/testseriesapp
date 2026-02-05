// Subscription Types
export interface SubscriptionPlan {
  _id: string;
  name: string;
  description?: string;
  planType: 'free' | 'basic' | 'premium' | 'lifetime';
  duration: number | null; // null for lifetime
  durationLabel: string; // e.g., "1 Month", "1 Year"
  price: number;
  currency: string;
  trialPeriod: number;
  features: string[];
  order: number;
  isPopular: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserSubscription {
  _id: string;
  userId: string;
  planId: string;
  plan?: SubscriptionPlan;
  status: 'active' | 'expired' | 'cancelled';
  startDate: string;
  endDate: string | null;
  isTrial: boolean;
  trialStartDate?: string | null;
  trialEndDate?: string | null;
  paymentId?: string;
  amountPaid: number;
  promoCodeId?: string;
  referralCode?: string;
  cancelledAt?: string | null;
  cancellationReason?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  _id: string;
  userId: string;
  subscriptionPlanId: string;
  subscriptionPlan?: SubscriptionPlan;
  subscriptionId?: string;
  amount: number;
  currency: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  paymentStatus: 'initiated' | 'clicked' | 'processing' | 'success' | 'failed' | 'cancelled' | 'refunded';
  paymentMethod: string;
  promoCodeId?: string;
  discountAmount: number;
  finalAmount: number;
  referralCode?: string;
  referralDiscount: number;
  paymentInitiatedAt: string;
  paymentClickedAt?: string | null;
  paymentCompletedAt?: string | null;
  paymentFailedAt?: string | null;
  failureReason?: string | null;
  attemptNumber: number;
  createdAt: string;
  updatedAt: string;
}

export interface PromoCode {
  _id: string;
  code: string;
  name: string;
  description?: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  maxDiscountAmount?: number;
  minOrderAmount: number;
  validFrom: string;
  validUntil: string;
  maxUsage?: number;
  usedCount: number;
  maxUsagePerUser: number;
  applicablePlans?: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ReferralStats {
  referralCode: string;
  totalReferrals: number;
  completedReferrals: number;
  pendingReferrals: number;
  referrals: Referral[];
}

export interface Referral {
  _id: string;
  referrerId: string;
  refereeId: string;
  referralCode: string;
  status: 'pending' | 'completed' | 'cancelled';
  referrerReward: {
    type: 'discount' | 'cashback' | 'free_plan';
    value: number;
    applied: boolean;
    appliedAt?: string | null;
  };
  refereeReward: {
    type: 'discount' | 'cashback' | 'free_plan';
    value: number;
    applied: boolean;
    appliedAt?: string | null;
  };
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  key: string;
}

export interface CreatePaymentOrderData {
  planId: string;
  promoCode?: string;
  referralCode?: string;
  coinsToRedeem?: number;
}

