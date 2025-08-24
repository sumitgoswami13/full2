const Razorpay = require('razorpay');
const crypto = require('crypto');

// Check if Razorpay credentials are available
if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
  console.warn('Warning: Razorpay credentials not found. Payment functionality will be disabled.');
}

// Initialize Razorpay instance
const razorpay = process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET 
  ? new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    })
  : null;

// Create order
exports.createOrder = async (amount, currency = 'INR', receipt, notes = {}) => {
  try {
    if (!razorpay) {
      return {
        success: false,
        error: 'Razorpay not configured. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET environment variables.'
      };
    }

    const options = {
      amount: amount * 100, // Amount in paise
      currency,
      receipt,
      notes,
      payment_capture: 1
    };

    const order = await razorpay.orders.create(options);
    return {
      success: true,
      order
    };
  } catch (error) {
    console.error('Razorpay create order error:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Verify payment signature
exports.verifyPaymentSignature = (orderId, paymentId, signature) => {
  try {
    if (!process.env.RAZORPAY_KEY_SECRET) {
      console.error('RAZORPAY_KEY_SECRET not configured');
      return false;
    }

    const body = orderId + '|' + paymentId;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest('hex');

    return expectedSignature === signature;
  } catch (error) {
    console.error('Signature verification error:', error);
    return false;
  }
};

// Fetch payment details
exports.fetchPayment = async (paymentId) => {
  try {
    if (!razorpay) {
      return {
        success: false,
        error: 'Razorpay not configured. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET environment variables.'
      };
    }

    const payment = await razorpay.payments.fetch(paymentId);
    return {
      success: true,
      payment
    };
  } catch (error) {
    console.error('Fetch payment error:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Create refund
exports.createRefund = async (paymentId, amount, notes = {}) => {
  try {
    if (!razorpay) {
      return {
        success: false,
        error: 'Razorpay not configured. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET environment variables.'
      };
    }

    const refund = await razorpay.payments.refund(paymentId, {
      amount: amount * 100, // Amount in paise
      notes
    });
    
    return {
      success: true,
      refund
    };
  } catch (error) {
    console.error('Create refund error:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Fetch order details
exports.fetchOrder = async (orderId) => {
  try {
    if (!razorpay) {
      return {
        success: false,
        error: 'Razorpay not configured. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET environment variables.'
      };
    }

    const order = await razorpay.orders.fetch(orderId);
    return {
      success: true,
      order
    };
  } catch (error) {
    console.error('Fetch order error:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

module.exports = razorpay;