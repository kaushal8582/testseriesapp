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
import { RootStackParamList } from '../types';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../components/Button';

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

  useEffect(() => {
    loadPlan();
  }, [planId]);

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

    setProcessing(true);
    try {
      // Track payment click
      const orderResult = await paymentApi.createPaymentOrder({
        planId: plan._id,
        promoCode: appliedPromoCode || undefined,
        referralCode: referralCode.trim() || undefined,
      });

      // Track payment click
      await paymentApi.trackPaymentClick(orderResult.payment._id);

      // Open Razorpay checkout
      // TODO: Integrate Razorpay React Native SDK
      // For now, show success message
      Alert.alert(
        'Payment Initiated',
        'Redirecting to payment gateway...',
        [
          {
            text: 'OK',
            onPress: () => {
              // Navigate to payment success/failure screen
              navigation.navigate('Profile');
            },
          },
        ]
      );
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to initiate payment');
    } finally {
      setProcessing(false);
    }
  };

  if (loading || !plan) {
    return <Loading message="Loading payment details..." />;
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
            <Text style={styles.summaryLabel}>Discount</Text>
            <Text style={[styles.summaryValue, styles.discountText]}>
              -₹{discount.toLocaleString('en-IN')}
            </Text>
          </View>
        )}
        <View style={[styles.summaryRow, styles.totalRow]}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>₹{finalAmount.toLocaleString('en-IN')}</Text>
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
});

