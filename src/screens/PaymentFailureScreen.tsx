import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  SafeAreaView,
} from 'react-native';
import { Card } from '../components/Card';
import { Loading } from '../components/Loading';
import { COLORS, FONT_SIZES, SPACING } from '../constants';
import { Payment } from '../types/subscription';
import * as paymentApi from '../api/payment';
import { RootStackParamList } from '../types';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../components/Button';

type PaymentFailureScreenNavigationProp = StackNavigationProp<RootStackParamList, 'PaymentFailure'>;
type PaymentFailureScreenRouteProp = RouteProp<RootStackParamList, 'PaymentFailure'>;

interface Props {
  navigation: PaymentFailureScreenNavigationProp;
  route: PaymentFailureScreenRouteProp;
}

export const PaymentFailureScreen: React.FC<Props> = ({ navigation, route }) => {
  const { paymentId, errorMessage } = route.params;
  const [payment, setPayment] = useState<Payment | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (paymentId) {
      loadPayment();
    } else {
      setLoading(false);
    }
  }, [paymentId]);

  const loadPayment = async () => {
    try {
      const paymentData = await paymentApi.getPaymentById(paymentId);
      setPayment(paymentData);
    } catch (error: any) {
      console.error('Failed to load payment data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRetryPayment = () => {
    if (payment) {
      navigation.navigate('Payment', { planId: payment.subscriptionPlanId });
    } else {
      navigation.goBack();
    }
  };

  const handleGoBack = () => {
    navigation.goBack();
  };

  if (loading) {
    return <Loading message="Loading payment details..." />;
  }

  const failureReason = payment?.failureReason || errorMessage || 'Payment was cancelled or failed';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Failure Icon */}
        <View style={styles.iconContainer}>
          <View style={styles.failureIcon}>
            <Ionicons name="close-circle" size={80} color={COLORS.error} />
          </View>
        </View>

        {/* Failure Message */}
        <Text style={styles.title}>Payment Failed</Text>
        <Text style={styles.subtitle}>
          {failureReason}
        </Text>

        {/* Payment Details */}
        {payment && (
          <Card style={styles.detailsCard}>
            <View style={styles.detailsHeader}>
              <Ionicons name="information-circle" size={24} color={COLORS.error} />
              <Text style={styles.detailsTitle}>Payment Details</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Payment ID</Text>
              <Text style={styles.detailValue}>{payment._id.slice(-8)}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Amount</Text>
              <Text style={styles.detailValue}>
                ₹{payment.finalAmount.toLocaleString('en-IN', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </Text>
            </View>

            {payment.paymentFailedAt && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Date</Text>
                <Text style={styles.detailValue}>
                  {new Date(payment.paymentFailedAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </Text>
              </View>
            )}
          </Card>
        )}

        {/* Help Text */}
        <Card style={styles.helpCard}>
          <View style={styles.helpHeader}>
            <Ionicons name="help-circle" size={20} color={COLORS.textSecondary} />
            <Text style={styles.helpTitle}>What to do next?</Text>
          </View>
          <Text style={styles.helpText}>
            • Check your internet connection{'\n'}
            • Verify your payment method{'\n'}
            • Ensure sufficient balance in your account{'\n'}
            • Try again or use a different payment method
          </Text>
        </Card>

        {/* Action Buttons */}
        <View style={styles.actions}>
          <Button
            title="Retry Payment"
            onPress={handleRetryPayment}
            variant="primary"
            style={styles.button}
          />
          <Button
            title="Go Back"
            onPress={handleGoBack}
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
  failureIcon: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.errorLight,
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
  helpCard: {
    width: '100%',
    marginBottom: SPACING.lg,
    padding: SPACING.lg,
    backgroundColor: COLORS.background,
  },
  helpHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  helpTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  helpText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    lineHeight: 20,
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
