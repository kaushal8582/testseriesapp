import React, { useRef } from 'react';
import { View, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import { RazorpayOrder } from '../types/subscription';
import { COLORS } from '../constants';

// Use WebView - needs to be installed: npm install react-native-webview
// For Expo, this should work with Expo SDK 49+
let WebView: any;
try {
  WebView = require('react-native-webview').WebView;
} catch (error) {
  console.warn('react-native-webview not installed. Please install it: npm install react-native-webview');
  WebView = null;
}

interface RazorpayCheckoutProps {
  razorpayOrder: RazorpayOrder;
  onSuccess: (paymentId: string, orderId: string, signature: string) => void;
  onFailure: (error: string) => void;
  onClose: () => void;
}

export const RazorpayCheckout: React.FC<RazorpayCheckoutProps> = ({
  razorpayOrder,
  onSuccess,
  onFailure,
  onClose,
}) => {
  const webViewRef = useRef<WebView>(null);

  const generateCheckoutHTML = () => {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
        </head>
        <body style="margin: 0; padding: 0; display: flex; justify-content: center; align-items: center; min-height: 100vh; background: #f5f5f5;">
          <div id="razorpay-container"></div>
          <script>
            var options = {
              key: "${razorpayOrder.key}",
              amount: ${razorpayOrder.amount},
              currency: "${razorpayOrder.currency}",
              order_id: "${razorpayOrder.id}",
              name: "ExamZen",
              description: "Subscription Payment",
              handler: function (response) {
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'success',
                  paymentId: response.razorpay_payment_id,
                  orderId: response.razorpay_order_id,
                  signature: response.razorpay_signature
                }));
              },
              prefill: {
                email: "",
                contact: ""
              },
              theme: {
                color: "#6366F1"
              },
              modal: {
                ondismiss: function() {
                  window.ReactNativeWebView.postMessage(JSON.stringify({
                    type: 'close'
                  }));
                }
              }
            };
            var rzp = new Razorpay(options);
            rzp.open();
            rzp.on('payment.failed', function (response) {
              window.ReactNativeWebView.postMessage(JSON.stringify({
                type: 'failure',
                error: response.error.description || 'Payment failed'
              }));
            });
          </script>
        </body>
      </html>
    `;
  };

  const handleMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      
      if (data.type === 'success') {
        onSuccess(data.paymentId, data.orderId, data.signature);
      } else if (data.type === 'failure') {
        onFailure(data.error || 'Payment failed');
      } else if (data.type === 'close') {
        onClose();
      }
    } catch (error) {
      console.error('Error parsing Razorpay message:', error);
    }
  };

  if (!WebView) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        source={{ html: generateCheckoutHTML() }}
        onMessage={handleMessage}
        style={styles.webview}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        startInLoadingState={true}
        renderLoading={() => (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  webview: {
    flex: 1,
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.white,
  },
});
