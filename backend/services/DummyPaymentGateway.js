/**
 * Dummy Payment Gateway Service
 * Simulates a payment processing gateway for testing purposes
 * Mimics real payment gateways like Stripe, PayPal, etc.
 */

class DummyPaymentGateway {
  constructor() {
    this.transactions = new Map();
    this.recurringPayments = new Map();
    this.processingDelay = 1000; // 1 second delay to simulate processing
  }

  /**
   * Process a one-time payment
   * @param {Object} paymentData - Payment information
   * @returns {Promise<Object>} Payment result
   */
  async processPayment(paymentData) {
    const {
      amount,
      currency = 'INR',
      paymentMethod,
      cardNumber,
      cardHolder,
      expiryMonth,
      expiryYear,
      cvv,
      email,
      description
    } = paymentData;

    // Simulate processing delay
    await this.delay(this.processingDelay);

    // Validate payment data
    const validation = this.validatePaymentData(paymentData);
    if (!validation.valid) {
      return {
        success: false,
        error: validation.error,
        errorCode: validation.errorCode
      };
    }

    // Simulate different scenarios based on card number
    const lastDigit = cardNumber ? parseInt(cardNumber.slice(-1)) : 0;
    
    // Card ending in 0-7: Success
    // Card ending in 8: Insufficient funds
    // Card ending in 9: Card declined
    
    if (lastDigit === 8) {
      return {
        success: false,
        error: 'Insufficient funds',
        errorCode: 'INSUFFICIENT_FUNDS'
      };
    }
    
    if (lastDigit === 9) {
      return {
        success: false,
        error: 'Card declined',
        errorCode: 'CARD_DECLINED'
      };
    }

    // Generate transaction ID
    const transactionId = this.generateTransactionId();
    
    // Calculate fees (2.9% + ₹25 for card payments)
    const processorFee = paymentMethod === 'credit_card' || paymentMethod === 'debit_card'
      ? amount * 0.029 + 25
      : amount * 0.02; // 2% for other methods
    
    const netAmount = amount - processorFee;

    // Store transaction
    const transaction = {
      transactionId,
      amount,
      currency,
      paymentMethod,
      processorFee,
      netAmount,
      status: 'completed',
      processedAt: new Date(),
      cardLastFour: cardNumber ? cardNumber.slice(-4) : 'N/A',
      email,
      description
    };

    this.transactions.set(transactionId, transaction);

    return {
      success: true,
      transactionId,
      amount,
      currency,
      processorFee,
      netAmount,
      status: 'completed',
      processedAt: transaction.processedAt,
      message: 'Payment processed successfully'
    };
  }

  /**
   * Setup recurring payment
   * @param {Object} recurringData - Recurring payment information
   * @returns {Promise<Object>} Setup result
   */
  async setupRecurringPayment(recurringData) {
    const {
      amount,
      currency = 'INR',
      paymentMethod,
      cardNumber,
      cardHolder,
      expiryMonth,
      expiryYear,
      cvv,
      email,
      frequency, // 'daily', 'weekly', 'monthly', 'yearly'
      dayOfWeek, // 0-6 (Sunday-Saturday) for weekly
      dayOfMonth, // 1-31 for monthly
      startDate,
      endDate,
      description
    } = recurringData;

    // Simulate processing delay
    await this.delay(this.processingDelay);

    // Validate payment data
    const validation = this.validatePaymentData(recurringData);
    if (!validation.valid) {
      return {
        success: false,
        error: validation.error,
        errorCode: validation.errorCode
      };
    }

    // Generate subscription ID
    const subscriptionId = this.generateSubscriptionId();
    
    // Calculate next payment date
    const nextPaymentDate = this.calculateNextPaymentDate(
      frequency,
      dayOfWeek,
      dayOfMonth,
      startDate
    );

    // Store recurring payment
    const subscription = {
      subscriptionId,
      amount,
      currency,
      paymentMethod,
      frequency,
      dayOfWeek,
      dayOfMonth,
      startDate: startDate || new Date(),
      endDate,
      nextPaymentDate,
      status: 'active',
      cardLastFour: cardNumber ? cardNumber.slice(-4) : 'N/A',
      email,
      description,
      createdAt: new Date(),
      totalPayments: 0,
      successfulPayments: 0,
      failedPayments: 0,
      paymentHistory: []
    };

    this.recurringPayments.set(subscriptionId, subscription);

    return {
      success: true,
      subscriptionId,
      amount,
      currency,
      frequency,
      nextPaymentDate,
      status: 'active',
      message: 'Recurring payment setup successfully'
    };
  }

  /**
   * Process scheduled recurring payment
   * @param {String} subscriptionId - Subscription ID
   * @returns {Promise<Object>} Payment result
   */
  async processRecurringPayment(subscriptionId) {
    const subscription = this.recurringPayments.get(subscriptionId);
    
    if (!subscription) {
      return {
        success: false,
        error: 'Subscription not found',
        errorCode: 'SUBSCRIPTION_NOT_FOUND'
      };
    }

    if (subscription.status !== 'active') {
      return {
        success: false,
        error: 'Subscription is not active',
        errorCode: 'SUBSCRIPTION_INACTIVE'
      };
    }

    // Check if end date has passed
    if (subscription.endDate && new Date() > new Date(subscription.endDate)) {
      subscription.status = 'expired';
      return {
        success: false,
        error: 'Subscription has expired',
        errorCode: 'SUBSCRIPTION_EXPIRED'
      };
    }

    // Simulate payment processing
    const paymentResult = await this.processPayment({
      amount: subscription.amount,
      currency: subscription.currency,
      paymentMethod: subscription.paymentMethod,
      cardNumber: `************${subscription.cardLastFour}`,
      email: subscription.email,
      description: `Recurring payment - ${subscription.description}`
    });

    // Update subscription
    subscription.totalPayments++;
    if (paymentResult.success) {
      subscription.successfulPayments++;
    } else {
      subscription.failedPayments++;
      
      // Cancel subscription after 3 failed payments
      if (subscription.failedPayments >= 3) {
        subscription.status = 'cancelled';
        subscription.cancellationReason = 'Multiple failed payments';
      }
    }

    // Add to payment history
    subscription.paymentHistory.push({
      transactionId: paymentResult.transactionId,
      amount: subscription.amount,
      status: paymentResult.success ? 'completed' : 'failed',
      processedAt: new Date(),
      error: paymentResult.error
    });

    // Calculate next payment date
    if (subscription.status === 'active') {
      subscription.nextPaymentDate = this.calculateNextPaymentDate(
        subscription.frequency,
        subscription.dayOfWeek,
        subscription.dayOfMonth,
        new Date()
      );
    }

    return {
      ...paymentResult,
      subscriptionId,
      nextPaymentDate: subscription.nextPaymentDate,
      totalPayments: subscription.totalPayments,
      subscriptionStatus: subscription.status
    };
  }

  /**
   * Cancel recurring payment
   * @param {String} subscriptionId - Subscription ID
   * @returns {Object} Cancellation result
   */
  cancelRecurringPayment(subscriptionId) {
    const subscription = this.recurringPayments.get(subscriptionId);
    
    if (!subscription) {
      return {
        success: false,
        error: 'Subscription not found',
        errorCode: 'SUBSCRIPTION_NOT_FOUND'
      };
    }

    subscription.status = 'cancelled';
    subscription.cancelledAt = new Date();

    return {
      success: true,
      subscriptionId,
      message: 'Recurring payment cancelled successfully'
    };
  }

  /**
   * Get subscription details
   * @param {String} subscriptionId - Subscription ID
   * @returns {Object} Subscription details
   */
  getSubscription(subscriptionId) {
    return this.recurringPayments.get(subscriptionId) || null;
  }

  /**
   * Get transaction details
   * @param {String} transactionId - Transaction ID
   * @returns {Object} Transaction details
   */
  getTransaction(transactionId) {
    return this.transactions.get(transactionId) || null;
  }

  /**
   * Validate payment data
   * @param {Object} data - Payment data
   * @returns {Object} Validation result
   */
  validatePaymentData(data) {
    const { amount, paymentMethod, cardNumber, expiryMonth, expiryYear, cvv } = data;

    if (!amount || amount <= 0) {
      return {
        valid: false,
        error: 'Invalid amount',
        errorCode: 'INVALID_AMOUNT'
      };
    }

    if (!paymentMethod) {
      return {
        valid: false,
        error: 'Payment method required',
        errorCode: 'PAYMENT_METHOD_REQUIRED'
      };
    }

    // Validate card details for card payments
    if (paymentMethod === 'credit_card' || paymentMethod === 'debit_card') {
      if (!cardNumber || cardNumber.length < 13 || cardNumber.length > 19) {
        return {
          valid: false,
          error: 'Invalid card number',
          errorCode: 'INVALID_CARD_NUMBER'
        };
      }

      const currentYear = new Date().getFullYear() % 100;
      const currentMonth = new Date().getMonth() + 1;

      if (!expiryYear || expiryYear < currentYear || 
          (expiryYear === currentYear && expiryMonth < currentMonth)) {
        return {
          valid: false,
          error: 'Card expired',
          errorCode: 'CARD_EXPIRED'
        };
      }

      if (!cvv || cvv.length < 3 || cvv.length > 4) {
        return {
          valid: false,
          error: 'Invalid CVV',
          errorCode: 'INVALID_CVV'
        };
      }
    }

    return { valid: true };
  }

  /**
   * Calculate next payment date
   * @param {String} frequency - Payment frequency
   * @param {Number} dayOfWeek - Day of week (0-6)
   * @param {Number} dayOfMonth - Day of month (1-31)
   * @param {Date} fromDate - Starting date
   * @returns {Date} Next payment date
   */
  calculateNextPaymentDate(frequency, dayOfWeek, dayOfMonth, fromDate) {
    const date = new Date(fromDate || new Date());

    switch (frequency) {
      case 'daily':
        date.setDate(date.getDate() + 1);
        break;

      case 'weekly':
        const currentDay = date.getDay();
        const daysUntilNext = (dayOfWeek - currentDay + 7) % 7;
        date.setDate(date.getDate() + (daysUntilNext || 7));
        break;

      case 'monthly':
        date.setMonth(date.getMonth() + 1);
        if (dayOfMonth) {
          date.setDate(Math.min(dayOfMonth, this.getDaysInMonth(date)));
        }
        break;

      case 'yearly':
        date.setFullYear(date.getFullYear() + 1);
        break;

      default:
        date.setMonth(date.getMonth() + 1);
    }

    return date;
  }

  /**
   * Get number of days in a month
   * @param {Date} date - Date
   * @returns {Number} Number of days
   */
  getDaysInMonth(date) {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  }

  /**
   * Generate unique transaction ID
   * @returns {String} Transaction ID
   */
  generateTransactionId() {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 10).toUpperCase();
    return `TXN_${timestamp}_${random}`;
  }

  /**
   * Generate unique subscription ID
   * @returns {String} Subscription ID
   */
  generateSubscriptionId() {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 10).toUpperCase();
    return `SUB_${timestamp}_${random}`;
  }

  /**
   * Simulate delay
   * @param {Number} ms - Milliseconds
   * @returns {Promise}
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Get all active subscriptions
   * @returns {Array} Active subscriptions
   */
  getActiveSubscriptions() {
    return Array.from(this.recurringPayments.values())
      .filter(sub => sub.status === 'active');
  }
}

// Singleton instance
const paymentGateway = new DummyPaymentGateway();

module.exports = paymentGateway;
