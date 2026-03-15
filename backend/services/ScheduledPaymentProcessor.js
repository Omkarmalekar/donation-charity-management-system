const cron = require('node-cron');
const Donation = require('../models/Donation');
const Donor = require('../models/Donor');
const NGO = require('../models/NGO');
const paymentGateway = require('./DummyPaymentGateway');
const { sendEmail } = require('./emailService');

class ScheduledPaymentProcessor {
  constructor() {
    this.job = null;
  }

  // Start the scheduled payment processor (runs every hour)
  start() {
    console.log('⏰ Starting Scheduled Payment Processor...');
    
    // Run every hour to check for scheduled payments
    this.job = cron.schedule('0 * * * *', async () => {
      console.log('\n🔍 Checking for scheduled payments...');
      await this.processScheduledPayments();
    });

    // Also run immediately on startup
    setTimeout(() => this.processScheduledPayments(), 5000);
    
    console.log('✅ Scheduled Payment Processor started');
  }

  stop() {
    if (this.job) {
      this.job.stop();
      console.log('⏹️  Scheduled Payment Processor stopped');
    }
  }

  async processScheduledPayments() {
    try {
      const now = new Date();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();
      console.log(`📅 Processing scheduled payments at ${now.toLocaleString()}`);

      // Find all enabled scheduled payments that are due
      const scheduledDonations = await Donation.find({
        'scheduledPayment.enabled': true,
        'scheduledPayment.status': 'scheduled',
        'scheduledPayment.scheduledDate': { $lte: now },
        'scheduledPayment.failedAttempts': { $lt: 3 }
      })
      .populate('donor')
      .populate('ngo');

      console.log(`📊 Found ${scheduledDonations.length} scheduled payments to check`);

      // Filter by scheduled time if specified
      const duePayments = scheduledDonations.filter(donation => {
        const scheduledTime = donation.scheduledPayment?.scheduledTime || donation.recurringSchedule?.scheduledTime;
        if (!scheduledTime) return true; // Process if no time specified
        
        const [hours, minutes] = scheduledTime.split(':').map(Number);
        // Check if current time matches scheduled time (within the current hour)
        return currentHour === hours;
      });

      console.log(`⏰ ${duePayments.length} payments are due at this time`);

      for (const donation of duePayments) {
        await this.processSinglePayment(donation);
      }

      console.log('✅ Scheduled payment processing completed\n');
    } catch (error) {
      console.error('❌ Error processing scheduled payments:', error);
    }
  }

  async processSinglePayment(donation) {
    try {
      console.log(`\n💳 Processing scheduled payment for donation ${donation._id}`);
      console.log(`   Amount: ₹${donation.amount}`);
      console.log(`   Donor: ${donation.donor._id}`);
      console.log(`   NGO: ${donation.ngo.organizationName}`);

      // Update status to processing
      donation.scheduledPayment.status = 'processing';
      await donation.save();

      // Get donor's saved payment method (in real app, you'd use tokenized payment info)
      const donor = await Donor.findById(donation.donor._id).populate('user');
      
      // Process payment through gateway
      const paymentResult = await paymentGateway.processPayment({
        amount: donation.amount,
        currency: donation.currency || 'INR',
        paymentMethod: donation.payment.method,
        email: donor.user.email,
        description: `Scheduled donation to ${donation.ngo.organizationName}`
      });

      if (paymentResult.success) {
        // Payment successful
        console.log(`✅ Payment successful: ${paymentResult.transactionId}`);
        
        donation.scheduledPayment.status = 'completed';
        donation.scheduledPayment.lastProcessedAt = new Date();
        donation.payment.status = 'completed';
        donation.payment.transactionId = paymentResult.transactionId;
        donation.payment.processedAt = new Date();
        donation.status = 'completed';

        // If auto-renew is enabled, schedule next payment
        if (donation.scheduledPayment.autoRenew) {
          const nextDate = this.calculateNextDate(donation.scheduledPayment.scheduledDate, donation.recurringSchedule?.frequency);
          donation.scheduledPayment.scheduledDate = nextDate;
          donation.scheduledPayment.status = 'scheduled';
          donation.scheduledPayment.reminderSent = false;
          console.log(`🔄 Auto-renew enabled, next payment scheduled for: ${nextDate}`);
        }

        await donation.save();

        // Send confirmation email to donor
        if (donor.user.email) {
          await sendEmail(donor.user.email, 'donationSuccess', {
            donorName: `${donor.user.profile?.firstName || ''} ${donor.user.profile?.lastName || ''}`.trim(),
            amount: donation.amount,
            ngoName: donation.ngo.organizationName,
            date: new Date(),
            transactionId: paymentResult.transactionId,
            paymentMethod: donation.payment.method
          });
        }

        console.log('📧 Confirmation email sent to donor');

      } else {
        // Payment failed
        console.log(`❌ Payment failed: ${paymentResult.error}`);
        
        donation.scheduledPayment.failedAttempts += 1;
        donation.payment.failureReason = paymentResult.error;

        if (donation.scheduledPayment.failedAttempts >= donation.scheduledPayment.maxRetries) {
          donation.scheduledPayment.status = 'failed';
          console.log(`⚠️  Max retries reached, marking as failed`);
        } else {
          // Retry after 1 hour
          const retryDate = new Date(Date.now() + 60 * 60 * 1000);
          donation.scheduledPayment.scheduledDate = retryDate;
          console.log(`🔄 Retry scheduled for: ${retryDate}`);
        }

        await donation.save();

        // Send failure notification
        if (donor.user.email) {
          await sendEmail(donor.user.email, 'donationSuccess', {
            donorName: `${donor.user.profile?.firstName || ''} ${donor.user.profile?.lastName || ''}`.trim(),
            amount: donation.amount,
            ngoName: donation.ngo.organizationName,
            date: new Date(),
            transactionId: 'FAILED',
            paymentMethod: donation.payment.method
          });
        }
      }

    } catch (error) {
      console.error(`❌ Error processing payment ${donation._id}:`, error);
      
      donation.scheduledPayment.failedAttempts += 1;
      donation.scheduledPayment.status = 'failed';
      donation.payment.failureReason = error.message;
      await donation.save();
    }
  }

  calculateNextDate(currentDate, frequency) {
    const next = new Date(currentDate);
    
    switch (frequency) {
      case 'weekly':
        next.setDate(next.getDate() + 7);
        break;
      case 'monthly':
        next.setMonth(next.getMonth() + 1);
        break;
      case 'quarterly':
        next.setMonth(next.getMonth() + 3);
        break;
      case 'annually':
        next.setFullYear(next.getFullYear() + 1);
        break;
      default:
        next.setMonth(next.getMonth() + 1); // Default to monthly
    }
    
    return next;
  }
}

// Export singleton instance
const scheduledPaymentProcessor = new ScheduledPaymentProcessor();
module.exports = scheduledPaymentProcessor;