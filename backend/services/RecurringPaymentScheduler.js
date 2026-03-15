const Donation = require('../models/Donation');
const Donor = require('../models/Donor');
const NGO = require('../models/NGO');
const paymentGateway = require('./DummyPaymentGateway');

/**
 * Recurring Payment Scheduler Service
 * Handles automatic processing of recurring donations
 */
class RecurringPaymentScheduler {
  constructor() {
    this.schedulerInterval = null;
    this.checkInterval = 60000; // Check every 1 minute
    this.isRunning = false;
  }

  /**
   * Start the scheduler
   */
  start() {
    if (this.isRunning) {
      console.log('Recurring payment scheduler is already running');
      return;
    }

    console.log('Starting recurring payment scheduler...');
    this.isRunning = true;

    // Check immediately on start
    this.processScheduledPayments();

    // Then check at intervals
    this.schedulerInterval = setInterval(() => {
      this.processScheduledPayments();
    }, this.checkInterval);

    console.log('Recurring payment scheduler started successfully');
  }

  /**
   * Stop the scheduler
   */
  stop() {
    if (!this.isRunning) {
      return;
    }

    console.log('Stopping recurring payment scheduler...');
    
    if (this.schedulerInterval) {
      clearInterval(this.schedulerInterval);
      this.schedulerInterval = null;
    }

    this.isRunning = false;
    console.log('Recurring payment scheduler stopped');
  }

  /**
   * Process all scheduled payments that are due
   */
  async processScheduledPayments() {
    try {
      const now = new Date();
      
      // Find all recurring donations where the next donation date has passed
      const dueDonations = await Donation.find({
        type: 'recurring',
        'payment.status': 'completed', // Original payment was successful
        'recurringSchedule.nextDonation': { $lte: now },
        status: 'completed'
      })
      .populate('donor')
      .populate('ngo');

      console.log(`Found ${dueDonations.length} donations due for processing`);

      for (const donation of dueDonations) {
        await this.processRecurringDonation(donation);
      }
    } catch (error) {
      console.error('Error processing scheduled payments:', error);
    }
  }

  /**
   * Process a single recurring donation
   * @param {Object} donation - Original donation object
   */
  async processRecurringDonation(donation) {
    try {
      // Check if we've reached the end date
      if (donation.recurringSchedule.endDate && 
          new Date() > new Date(donation.recurringSchedule.endDate)) {
        console.log(`Recurring donation ${donation._id} has reached end date`);
        donation.type = 'one-time'; // Convert to one-time
        await donation.save();
        return;
      }

      // Check if we've completed all installments
      if (donation.recurringSchedule.totalInstallments && 
          donation.recurringSchedule.completedInstallments >= donation.recurringSchedule.totalInstallments) {
        console.log(`Recurring donation ${donation._id} has completed all installments`);
        donation.type = 'one-time'; // Convert to one-time
        await donation.save();
        return;
      }

      console.log(`Processing recurring donation ${donation._id} for amount ${donation.amount}`);

      // Process payment through gateway
      const paymentResult = await paymentGateway.processRecurringPayment(
        donation.payment.subscriptionId
      );

      if (paymentResult.success) {
        // Create a new donation record for this recurring payment
        const newDonation = new Donation({
          donor: donation.donor._id,
          ngo: donation.ngo._id,
          project: donation.project,
          campaign: donation.campaign,
          amount: donation.amount,
          currency: donation.currency,
          type: 'recurring',
          payment: {
            method: donation.payment.method,
            processor: donation.payment.processor,
            transactionId: paymentResult.transactionId,
            processorFee: paymentResult.processorFee,
            netAmount: paymentResult.netAmount,
            status: 'completed',
            processedAt: new Date()
          },
          status: 'completed',
          purpose: donation.purpose,
          anonymous: donation.anonymous,
          recurringSchedule: {
            frequency: donation.recurringSchedule.frequency,
            parentDonation: donation._id
          },
          metadata: {
            ...donation.metadata,
            source: 'recurring_payment',
            parentDonation: donation._id
          },
          timestamps: {
            initiated: new Date(),
            processed: new Date(),
            completed: new Date()
          }
        });

        await newDonation.save();

        // Update original donation's recurring schedule
        donation.recurringSchedule.completedInstallments += 1;
        donation.recurringSchedule.nextDonation = this.calculateNextDonation(
          donation.recurringSchedule.frequency,
          donation.recurringSchedule.nextDonation
        );
        
        await donation.save();

        // Update donor statistics
        if (donation.donor) {
          const donor = await Donor.findById(donation.donor._id);
          if (donor) {
            donor.donationHistory.totalDonated += donation.amount;
            donor.donationHistory.totalDonations += 1;
            donor.donationHistory.lastDonation = new Date();
            await donor.save();
          }
        }

        // Update NGO statistics
        if (donation.ngo) {
          const ngo = await NGO.findById(donation.ngo._id);
          if (ngo) {
            ngo.financials.totalReceived += donation.amount;
            await ngo.save();
          }
        }

        console.log(`Successfully processed recurring donation ${donation._id}`);
        console.log(`Next donation scheduled for: ${donation.recurringSchedule.nextDonation}`);
      } else {
        console.error(`Failed to process recurring donation ${donation._id}:`, paymentResult.error);
        
        // Add note about failed payment
        donation.notes.push({
          content: `Recurring payment failed: ${paymentResult.error}`,
          type: 'system'
        });
        
        await donation.save();
      }
    } catch (error) {
      console.error(`Error processing recurring donation ${donation._id}:`, error);
    }
  }

  /**
   * Calculate next donation date based on frequency
   * @param {String} frequency - Donation frequency
   * @param {Date} currentDate - Current donation date
   * @returns {Date} Next donation date
   */
  calculateNextDonation(frequency, currentDate) {
    const nextDate = new Date(currentDate);

    switch (frequency) {
      case 'weekly':
        nextDate.setDate(nextDate.getDate() + 7);
        break;
      
      case 'monthly':
        nextDate.setMonth(nextDate.getMonth() + 1);
        break;
      
      case 'quarterly':
        nextDate.setMonth(nextDate.getMonth() + 3);
        break;
      
      case 'annually':
        nextDate.setFullYear(nextDate.getFullYear() + 1);
        break;
      
      default:
        nextDate.setMonth(nextDate.getMonth() + 1);
    }

    return nextDate;
  }

  /**
   * Setup recurring payment for a donation
   * @param {Object} donation - Donation object
   * @param {Object} paymentDetails - Payment card details
   * @returns {Promise<Object>} Setup result
   */
  async setupRecurringPayment(donation, paymentDetails) {
    try {
      const { cardNumber, cardHolder, expiryMonth, expiryYear, cvv, email } = paymentDetails;
      
      // Calculate next donation date
      const nextDonationDate = this.calculateNextDonation(
        donation.recurringSchedule.frequency,
        new Date()
      );

      // Setup recurring payment in payment gateway
      const setupResult = await paymentGateway.setupRecurringPayment({
        amount: donation.amount,
        currency: donation.currency,
        paymentMethod: donation.payment.method,
        cardNumber,
        cardHolder,
        expiryMonth,
        expiryYear,
        cvv,
        email,
        frequency: donation.recurringSchedule.frequency,
        dayOfWeek: nextDonationDate.getDay(),
        dayOfMonth: nextDonationDate.getDate(),
        startDate: new Date(),
        endDate: donation.recurringSchedule.endDate,
        description: `Recurring donation to ${donation.ngo ? donation.ngo.organizationName : 'NGO'}`
      });

      if (setupResult.success) {
        // Store subscription ID in donation
        donation.payment.subscriptionId = setupResult.subscriptionId;
        donation.recurringSchedule.nextDonation = setupResult.nextPaymentDate;
        await donation.save();

        return {
          success: true,
          subscriptionId: setupResult.subscriptionId,
          nextDonationDate: setupResult.nextPaymentDate
        };
      } else {
        return {
          success: false,
          error: setupResult.error
        };
      }
    } catch (error) {
      console.error('Error setting up recurring payment:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Cancel recurring payment
   * @param {String} donationId - Donation ID
   * @returns {Promise<Object>} Cancellation result
   */
  async cancelRecurringPayment(donationId) {
    try {
      const donation = await Donation.findById(donationId);
      
      if (!donation) {
        return {
          success: false,
          error: 'Donation not found'
        };
      }

      if (donation.type !== 'recurring') {
        return {
          success: false,
          error: 'Donation is not a recurring donation'
        };
      }

      // Cancel in payment gateway
      if (donation.payment.subscriptionId) {
        const cancelResult = paymentGateway.cancelRecurringPayment(
          donation.payment.subscriptionId
        );

        if (!cancelResult.success) {
          return {
            success: false,
            error: cancelResult.error
          };
        }
      }

      // Convert to one-time donation
      donation.type = 'one-time';
      donation.notes.push({
        content: 'Recurring payment cancelled by user',
        type: 'system'
      });
      
      await donation.save();

      return {
        success: true,
        message: 'Recurring payment cancelled successfully'
      };
    } catch (error) {
      console.error('Error cancelling recurring payment:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

// Singleton instance
const recurringScheduler = new RecurringPaymentScheduler();

module.exports = recurringScheduler;
