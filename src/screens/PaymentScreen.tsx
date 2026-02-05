import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Card } from '../components/Card';
import { Loading } from '../components/Loading';
import { COLORS, FONT_SIZES, SPACING } from '../constants';
import { SubscriptionPlan, Payment } from '../types/subscription';
import * as subscriptionApi from '../api/subscription';
import * as paymentApi from '../api/payment';
import * as promoCodeApi from '../api/promoCode';
import * as userApi from '../api/user';
import { RootStackParamList } from '../types';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../components/Button';
import { RazorpayCheckout } from '../components/RazorpayCheckout';

type PaymentScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Payment'>;
type PaymentScreenRouteProp = RouteProp<RootStackParamList, 'Payment'>;

interface Props {
  navigation: PaymentScreenNavigationProp;
  route: PaymentScreenRouteProp;
}

export const PaymentScreen: React.FC<Props> = ({ navigation, route }) => {
  const { planId } = route.params;
  const [plan, setPlan] = useState<SubscriptionPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const [finalAmount, setFinalAmount] = useState(0);
  const [appliedPromoCode, setAppliedPromoCode] = useState<string | null>(null);
  const [coinsToRedeem, setCoinsToRedeem] = useState('');
  const [userCoins, setUserCoins] = useState(0);
  const [coinsDiscount, setCoinsDiscount] = useState(0);
  const [showRazorpay, setShowRazorpay] = useState(false);
  const [currentPayment, setCurrentPayment] = useState<Payment | null>(null);
  const [razorpayOrder, setRazorpayOrder] = useState<any>(null);

  useEffect(() => {
    loadPlan();
    loadUserCoins();
  }, [planId]);

  useEffect(() => {
    calculateFinalAmount();
  }, [plan, discount, coinsDiscount]);

  const loadPlan = async () => {
    try {
      const plans = await subscriptionApi.getPlans();
      const selectedPlan = plans.find((p) => p._id === planId);
      if (selectedPlan) {
        setPlan(selectedPlan);
        setFinalAmount(selectedPlan.price);
      }
    } catch (error: any) {
      Alert.alert('Error', 'Failed to load plan details');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const loadUserCoins = async () => {
    try {
      const userProfile = await userApi.getUserProfile();
      const coins = (userProfile as any).gamification?.coins || 0;
      setUserCoins(coins);
    } catch (error: any) {
      console.error('Failed to load user coins:', error);
      setUserCoins(0);
    }
  };

  const calculateFinalAmount = () => {
    if (!plan) return;
    
    let amount = plan.price;
    amount -= discount;
    amount -= coinsDiscount;
    setFinalAmount(Math.max(0, amount));
  };

  const handleCoinsChange = (value: string) => {
    setCoinsToRedeem(value);
    
    if (!value || !plan) {
      setCoinsDiscount(0);
      return;
    }

    const coins = parseInt(value, 10);
    if (isNaN(coins) || coins <= 0) {
      setCoinsDiscount(0);
      return;
    }

    // Validate coins
    if (coins > userCoins) {
      setCoinsDiscount(0);
      return;
    }

    // Calculate discount: 1000 coins = 1 rupee
    const discountInRupees = coins / 1000;
    
    // Max 30% of subscription amount
    const maxDiscount = (plan.price * 30) / 100;
    const finalDiscount = Math.min(discountInRupees, maxDiscount);
    
    setCoinsDiscount(finalDiscount);
  };

  const getMaxCoinsAllowed = () => {
    if (!plan) return 0;
    const maxDiscount = (plan.price * 30) / 100;
    return Math.floor(maxDiscount * 1000); // Convert to coins
  };

  const handleApplyPromoCode = async () => {
    if (!promoCode.trim() || !plan) return;

    try {
      const result = await promoCodeApi.validatePromoCode(promoCode.trim(), plan._id, plan.price);
      setDiscount(result.discount);
      setFinalAmount(result.finalAmount);
      setAppliedPromoCode(promoCode.trim().toUpperCase());
      Alert.alert('Success', 'Promo code applied successfully!');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Invalid promo code');
    }
  };

  const handleProceedToPayment = async () => {
    if (!plan) return;

    // Validate coins
    const coins = coinsToRedeem ? parseInt(coinsToRedeem, 10) : 0;
    if (coins > 0) {
      if (coins > userCoins) {
        Alert.alert('Error', `You have only ${userCoins} coins. Cannot redeem ${coins} coins.`);
        return;
      }
      const maxCoins = getMaxCoinsAllowed();
      if (coins > maxCoins) {
        Alert.alert('Error', `Maximum ${maxCoins.toLocaleString('en-IN')} coins can be redeemed (30% of subscription amount).`);
        return;
      }
    }

    setProcessing(true);
    try {
      // Track payment click
      const orderResult = await paymentApi.createPaymentOrder({
        planId: plan._id,
        promoCode: appliedPromoCode || undefined,
        referralCode: referralCode.trim() || undefined,
        coinsToRedeem: coins > 0 ? coins : undefined,
      });

      // Track payment click
      await paymentApi.trackPaymentClick(orderResult.payment._id);

      // Store payment and order details
      setCurrentPayment(orderResult.payment);
      setRazorpayOrder(orderResult.razorpayOrder);
      
      // Open Razorpay checkout
      setShowRazorpay(true);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to initiate payment');
      setProcessing(false);
    }
  };

  const handlePaymentSuccess = async (paymentId: string, orderId: string, signature: string) => {
    if (!currentPayment) return;

    setShowRazorpay(false);
    setProcessing(true);

    try {
      // Wait for webhook to process payment (webhook handles verification)
      // Poll payment status a few times to check if webhook has processed it
      let paymentStatus = null;
      let attempts = 0;
      const maxAttempts = 10;

      while (attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second between checks
        
        try {
          paymentStatus = await paymentApi.checkPaymentStatus(currentPayment._id);
          
          // If payment is successful, break
          if (paymentStatus.paymentStatus === 'success') {
            break;
          }
          
          // If payment failed, break
          if (paymentStatus.paymentStatus === 'failed') {
            break;
          }
        } catch (error) {
          console.error('Error checking payment status:', error);
        }
        
        attempts++;
      }

      // Navigate based on payment status
      if (paymentStatus && paymentStatus.paymentStatus === 'success') {
        navigation.replace('PaymentSuccess', { paymentId: currentPayment._id });
      } else if (paymentStatus && paymentStatus.paymentStatus === 'failed') {
        navigation.replace('PaymentFailure', {
          paymentId: currentPayment._id,
          errorMessage: paymentStatus.failureReason || 'Payment failed',
        });
      } else {
        // Payment still processing, navigate to success (webhook will complete it)
        // User can check status later
        navigation.replace('PaymentSuccess', { paymentId: currentPayment._id });
      }
    } catch (error: any) {
      console.error('Payment processing error:', error);
      // Navigate to success screen - webhook will handle verification
      navigation.replace('PaymentSuccess', { paymentId: currentPayment._id });
    } finally {
      setProcessing(false);
    }
  };

  const handlePaymentFailure = (error: string) => {
    setShowRazorpay(false);
    if (currentPayment) {
      navigation.replace('PaymentFailure', {
        paymentId: currentPayment._id,
        errorMessage: error,
      });
    } else {
      Alert.alert('Payment Failed', error);
      setProcessing(false);
    }
  };

  const handlePaymentClose = () => {
    setShowRazorpay(false);
    setProcessing(false);
    // Optionally navigate back or show cancel message
    Alert.alert('Payment Cancelled', 'You cancelled the payment process.');
  };

  if (loading || !plan) {
    return <Loading message="Loading payment details..." />;
  }

  // Show Razorpay checkout
  if (showRazorpay && razorpayOrder) {
    return (
      <RazorpayCheckout
        razorpayOrder={razorpayOrder}
        onSuccess={handlePaymentSuccess}
        onFailure={handlePaymentFailure}
        onClose={handlePaymentClose}
      />
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Complete Payment</Text>
        <Text style={styles.subtitle}>{plan.name} - {plan.durationLabel}</Text>
      </View>

      <Card style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Plan</Text>
          <Text style={styles.summaryValue}>{plan.name}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Duration</Text>
          <Text style={styles.summaryValue}>{plan.durationLabel}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Amount</Text>
          <Text style={styles.summaryValue}>₹{plan.price.toLocaleString('en-IN')}</Text>
        </View>
        {discount > 0 && (
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Promo Discount</Text>
            <Text style={[styles.summaryValue, styles.discountText]}>
              -₹{discount.toLocaleString('en-IN')}
            </Text>
          </View>
        )}
        {coinsDiscount > 0 && (
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Coins Discount</Text>
            <Text style={[styles.summaryValue, styles.discountText]}>
              -₹{coinsDiscount.toFixed(2)}
            </Text>
          </View>
        )}
        <View style={[styles.summaryRow, styles.totalRow]}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>₹{finalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
        </View>
      </Card>

      <Card style={styles.promoCard}>
        <Text style={styles.promoTitle}>Promo Code</Text>
        <View style={styles.promoInputContainer}>
          <TextInput
            style={styles.promoInput}
            placeholder="Enter promo code"
            value={promoCode}
            onChangeText={setPromoCode}
            editable={!appliedPromoCode}
            placeholderTextColor={COLORS.textSecondary}
          />
          {!appliedPromoCode ? (
            <TouchableOpacity
              style={styles.applyButton}
              onPress={handleApplyPromoCode}
              disabled={!promoCode.trim()}
            >
              <Text style={styles.applyButtonText}>Apply</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.appliedBadge}>
              <Ionicons name="checkmark-circle" size={20} color={COLORS.success} />
              <Text style={styles.appliedText}>{appliedPromoCode}</Text>
            </View>
          )}
        </View>
      </Card>

      <Card style={styles.referralCard}>
        <Text style={styles.referralTitle}>Referral Code (Optional)</Text>
        <TextInput
          style={styles.referralInput}
          placeholder="Enter referral code"
          value={referralCode}
          onChangeText={setReferralCode}
          placeholderTextColor={COLORS.textSecondary}
        />
      </Card>

      <Card style={styles.coinsCard}>
        <View style={styles.coinsHeader}>
          <View style={styles.coinsHeaderLeft}>
            <Ionicons name="star" size={20} color={COLORS.accent} />
            <Text style={styles.coinsTitle}>Redeem Coins</Text>
          </View>
          <Text style={styles.coinsBalance}>
            Balance: {userCoins.toLocaleString('en-IN')}
          </Text>
        </View>
        <Text style={styles.coinsSubtitle}>
          1000 coins = ₹1 (Max 30% of subscription amount)
        </Text>
        <TextInput
          style={[
            styles.coinsInput,
            coinsToRedeem && parseInt(coinsToRedeem, 10) > userCoins && styles.coinsInputError,
            coinsToRedeem && parseInt(coinsToRedeem, 10) > getMaxCoinsAllowed() && styles.coinsInputError,
          ]}
          placeholder="Enter coins to redeem"
          value={coinsToRedeem}
          onChangeText={handleCoinsChange}
          keyboardType="number-pad"
          placeholderTextColor={COLORS.textSecondary}
        />
        {coinsToRedeem && !isNaN(parseInt(coinsToRedeem, 10)) && parseInt(coinsToRedeem, 10) > 0 && (
          <View style={styles.coinsInfo}>
            {parseInt(coinsToRedeem, 10) > userCoins ? (
              <Text style={styles.coinsError}>
                Insufficient coins. You have {userCoins.toLocaleString('en-IN')} coins.
              </Text>
            ) : parseInt(coinsToRedeem, 10) > getMaxCoinsAllowed() ? (
              <Text style={styles.coinsError}>
                Maximum {getMaxCoinsAllowed().toLocaleString('en-IN')} coins allowed (30% limit).
              </Text>
            ) : (
              <>
                <Text style={styles.coinsDiscount}>
                  Discount: ₹{coinsDiscount.toFixed(2)}
                </Text>
                <Text style={styles.coinsRemaining}>
                  Remaining coins: {(userCoins - parseInt(coinsToRedeem, 10)).toLocaleString('en-IN')}
                </Text>
              </>
            )}
          </View>
        )}
      </Card>

      <Button
        title={processing ? 'Processing...' : 'Proceed to Payment'}
        onPress={handleProceedToPayment}
        disabled={processing}
        style={styles.payButton}
      />

      <View style={styles.securityNote}>
        <Ionicons name="lock-closed" size={16} color={COLORS.textSecondary} />
        <Text style={styles.securityText}>Your payment is secure and encrypted</Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: SPACING.lg,
  },
  header: {
    marginBottom: SPACING.lg,
  },
  title: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  subtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  summaryCard: {
    marginBottom: SPACING.lg,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  summaryLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  summaryValue: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    fontWeight: '500',
  },
  discountText: {
    color: COLORS.success,
  },
  totalRow: {
    borderBottomWidth: 0,
    marginTop: SPACING.xs,
    paddingTop: SPACING.md,
    borderTopWidth: 2,
    borderTopColor: COLORS.border,
  },
  totalLabel: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  totalValue: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  promoCard: {
    marginBottom: SPACING.lg,
  },
  promoTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  promoInputContainer: {
    flexDirection: 'row',
    gap: SPACING.sm,
    alignItems: 'center',
  },
  promoInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: SPACING.sm,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
  },
  applyButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 8,
  },
  applyButtonText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  appliedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    backgroundColor: COLORS.successLight,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 8,
  },
  appliedText: {
    color: COLORS.success,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  referralCard: {
    marginBottom: SPACING.lg,
  },
  referralTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  referralInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: SPACING.sm,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
  },
  payButton: {
    marginBottom: SPACING.md,
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
    marginTop: SPACING.md,
  },
  securityText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  coinsCard: {
    marginBottom: SPACING.lg,
  },
  coinsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  coinsHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  coinsTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  coinsBalance: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  coinsSubtitle: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  coinsInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: SPACING.sm,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
  },
  coinsInputError: {
    borderColor: COLORS.error,
  },
  coinsInfo: {
    marginTop: SPACING.sm,
    gap: SPACING.xs / 2,
  },
  coinsDiscount: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.success,
    fontWeight: '600',
  },
  coinsRemaining: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  coinsError: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.error,
  },
});

