import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  SafeAreaView,
} from 'react-native';
import { Card } from '../components/Card';
import { Loading } from '../components/Loading';
import { COLORS, FONT_SIZES, SPACING } from '../constants';
import { Payment, SubscriptionPlan } from '../types/subscription';
import * as paymentApi from '../api/payment';
import * as subscriptionApi from '../api/subscription';
import { RootStackParamList } from '../types';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../components/Button';

type PaymentSuccessScreenNavigationProp = StackNavigationProp<RootStackParamList, 'PaymentSuccess'>;
type PaymentSuccessScreenRouteProp = RouteProp<RootStackParamList, 'PaymentSuccess'>;

interface Props {
  navigation: PaymentSuccessScreenNavigationProp;
  route: PaymentSuccessScreenRouteProp;
}

export const PaymentSuccessScreen: React.FC<Props> = ({ navigation, route }) => {
  const { paymentId } = route.params;
  const [payment, setPayment] = useState<Payment | null>(null);
  const [subscription, setSubscription] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [paymentId]);

  const loadData = async () => {
    try {
      const [paymentData, subscriptionData] = await Promise.all([
        paymentApi.getPaymentById(paymentId).catch(() => null),
        subscriptionApi.getCurrentSubscription().catch(() => null),
      ]);

      setPayment(paymentData);
      setSubscription(subscriptionData);
    } catch (error: any) {
      console.error('Failed to load payment data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGoToProfile = () => {
    navigation.reset({
      index: 0,
      routes: [
        { name: 'Main', params: { screen: 'Profile' } },
      ],
    });
  };

  const handleGoToHome = () => {
    navigation.reset({
      index: 0,
      routes: [{ name: 'Main' }],
    });
  };

  if (loading) {
    return <Loading message="Loading payment details..." />;
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Success Icon */}
        <View style={styles.iconContainer}>
          <View style={styles.successIcon}>
            <Ionicons name="checkmark-circle" size={80} color={COLORS.success} />
          </View>
        </View>

        {/* Success Message */}
        <Text style={styles.title}>Payment Successful!</Text>
        <Text style={styles.subtitle}>
          Your subscription has been activated successfully
        </Text>

        {/* Payment Details */}
        {payment && (
          <Card style={styles.detailsCard}>
            <View style={styles.detailsHeader}>
              <Ionicons name="receipt" size={24} color={COLORS.primary} />
              <Text style={styles.detailsTitle}>Payment Details</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Payment ID</Text>
              <Text style={styles.detailValue}>{payment._id.slice(-8)}</Text>
            </View>

            {payment.razorpayPaymentId && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Transaction ID</Text>
                <Text style={styles.detailValue}>{payment.razorpayPaymentId.slice(-12)}</Text>
              </View>
            )}

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Amount Paid</Text>
              <Text style={styles.detailValue}>
                ₹{payment.finalAmount.toLocaleString('en-IN', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </Text>
            </View>

            {payment.discountAmount > 0 && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Discount</Text>
                <Text style={[styles.detailValue, styles.discountText]}>
                  -₹{payment.discountAmount.toLocaleString('en-IN', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </Text>
              </View>
            )}

            {payment.paymentCompletedAt && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Date</Text>
                <Text style={styles.detailValue}>
                  {new Date(payment.paymentCompletedAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </Text>
              </View>
            )}
          </Card>
        )}

        {/* Subscription Details */}
        {subscription && (
          <Card style={styles.subscriptionCard}>
            <View style={styles.detailsHeader}>
              <Ionicons name="star" size={24} color={COLORS.accent} />
              <Text style={styles.detailsTitle}>Subscription Active</Text>
            </View>

            {subscription.plan && (
              <>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Plan</Text>
                  <Text style={styles.detailValue}>{subscription.plan.name}</Text>
                </View>

                {subscription.endDate && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Valid Until</Text>
                    <Text style={styles.detailValue}>
                      {new Date(subscription.endDate).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </Text>
                  </View>
                )}
              </>
            )}
          </Card>
        )}

        {/* Action Buttons */}
        <View style={styles.actions}>
          <Button
            title="Go to Profile"
            onPress={handleGoToProfile}
            variant="primary"
            style={styles.button}
          />
          <Button
            title="Continue to Home"
            onPress={handleGoToHome}
            variant="outline"
            style={styles.button}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flex: 1,
  },
  content: {
    padding: SPACING.lg,
    alignItems: 'center',
  },
  iconContainer: {
    marginTop: SPACING.xl,
    marginBottom: SPACING.lg,
  },
  successIcon: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.successLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.xl,
  },
  detailsCard: {
    width: '100%',
    marginBottom: SPACING.lg,
    padding: SPACING.lg,
  },
  subscriptionCard: {
    width: '100%',
    marginBottom: SPACING.lg,
    padding: SPACING.lg,
  },
  detailsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  detailsTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  detailLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  detailValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  discountText: {
    color: COLORS.success,
  },
  actions: {
    width: '100%',
    gap: SPACING.md,
    marginTop: SPACING.md,
  },
  button: {
    width: '100%',
  },
});
