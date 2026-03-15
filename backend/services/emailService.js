const nodemailer = require('nodemailer');

// Create transporter lazily
let transporter = null;

const getTransporter = () => {
  if (!transporter) {
    console.log('🔍 Creating transporter with:');
    console.log('   SMTP_USER:', process.env.SMTP_USER ? '✅ Set' : '❌ Undefined');
    console.log('   SMTP_PASS:', process.env.SMTP_PASS ? '✅ Set' : '❌ Undefined');
    console.log('   SMTP_HOST:', process.env.SMTP_HOST || 'smtp.gmail.com');
    console.log('   SMTP_PORT:', process.env.SMTP_PORT || 587);

    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: process.env.SMTP_PORT || 587,
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    // Verify transporter
    transporter.verify((error, success) => {
      if (error) {
        console.log('❌ Email service error:', error);
      } else {
        console.log('✅ Email service is ready');
      }
    });
  }
  return transporter;
};

// Email templates
const emailTemplates = {
  // Donor emails
  donationSuccess: (data) => ({
    subject: `Thank you for your donation of ₹${data.amount.toLocaleString()}!`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #4CAF50;">🎉 Donation Successful!</h2>
        <p>Dear ${data.donorName},</p>
        <p>Thank you for your generous donation of <strong>₹${data.amount.toLocaleString()}</strong> to <strong>${data.ngoName}</strong>.</p>
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0;">Donation Details</h3>
          <p><strong>Amount:</strong> ₹${data.amount.toLocaleString()}</p>
          <p><strong>NGO:</strong> ${data.ngoName}</p>
          <p><strong>Date:</strong> ${new Date(data.date).toLocaleDateString()}</p>
          <p><strong>Transaction ID:</strong> ${data.transactionId}</p>
          <p><strong>Payment Method:</strong> ${data.paymentMethod}</p>
        </div>
        <p>Your contribution will make a real difference in the lives of those we serve.</p>
        <p style="margin-top: 30px;">Best regards,<br><strong>DonorConnect Team</strong></p>
      </div>
    `,
  }),

  recurringDonationSetup: (data) => ({
    subject: `Recurring Donation Set Up Successfully - ₹${data.amount.toLocaleString()}/${data.frequency}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2196F3;">🔄 Recurring Donation Active!</h2>
        <p>Dear ${data.donorName},</p>
        <p>Your recurring donation has been set up successfully!</p>
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0;">Recurring Donation Details</h3>
          <p><strong>Amount:</strong> ₹${data.amount.toLocaleString()}</p>
          <p><strong>Frequency:</strong> ${data.frequency}</p>
          <p><strong>NGO:</strong> ${data.ngoName}</p>
          <p><strong>Next Donation:</strong> ${new Date(data.nextDonation).toLocaleDateString()}</p>
        </div>
        <p>You can manage or cancel your recurring donations anytime from your dashboard.</p>
        <p style="margin-top: 30px;">Thank you for your ongoing support!<br><strong>DonorConnect Team</strong></p>
      </div>
    `,
  }),

  reviewSubmitted: (data) => ({
    subject: `Your review for ${data.ngoName} has been published`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #FF9800;">⭐ Review Published!</h2>
        <p>Dear ${data.donorName},</p>
        <p>Thank you for sharing your feedback about <strong>${data.ngoName}</strong>.</p>
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0;">${data.reviewTitle}</h3>
          <p><strong>Rating:</strong> ${data.rating}/5 ⭐</p>
          <p style="color: #666;">${data.reviewContent}</p>
        </div>
        <p>Your review helps other donors make informed decisions about where to contribute.</p>
        <p style="margin-top: 30px;">Best regards,<br><strong>DonorConnect Team</strong></p>
      </div>
    `,
  }),

  // NGO emails
  newDonationReceived: (data) => ({
    subject: `🎁 New Donation Received - ₹${data.amount.toLocaleString()}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #4CAF50;">💰 New Donation Received!</h2>
        <p>Dear ${data.ngoName},</p>
        <p>Great news! You've received a new donation.</p>
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0;">Donation Details</h3>
          <p><strong>Amount:</strong> ₹${data.amount.toLocaleString()}</p>
          <p><strong>Donor:</strong> ${data.isAnonymous ? 'Anonymous' : data.donorName}</p>
          <p><strong>Type:</strong> ${data.donationType}</p>
          <p><strong>Date:</strong> ${new Date(data.date).toLocaleDateString()}</p>
          ${data.message ? `<p><strong>Message:</strong> "${data.message}"</p>` : ''}
        </div>
        <p>Log in to your dashboard to view more details and thank your donor.</p>
        <p style="margin-top: 30px;">Keep up the great work!<br><strong>DonorConnect Team</strong></p>
      </div>
    `,
  }),

  newReviewReceived: (data) => ({
    subject: `New Review: ${data.rating}/5 stars from ${data.donorName}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #FF9800;">⭐ New Review Received!</h2>
        <p>Dear ${data.ngoName},</p>
        <p>You have received a new review from a donor.</p>
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0;">${data.reviewTitle}</h3>
          <p><strong>Rating:</strong> ${'⭐'.repeat(data.rating)}</p>
          <p><strong>From:</strong> ${data.donorName}</p>
          <p style="color: #666; margin-top: 15px;">${data.reviewContent}</p>
        </div>
        <p>You can respond to this review from your dashboard.</p>
        <p style="margin-top: 30px;">Best regards,<br><strong>DonorConnect Team</strong></p>
      </div>
    `,
  }),

  verificationStatusUpdate: (data) => ({
    subject: `Verification Status Update: ${data.status}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: ${data.status === 'verified' ? '#4CAF50' : '#FF5722'};">
          ${data.status === 'verified' ? '✅ Verification Approved!' : '❌ Verification Update'}
        </h2>
        <p>Dear ${data.ngoName},</p>
        <p>Your organization's verification status has been updated to: <strong>${data.status}</strong></p>
        ${data.status === 'verified' ? `
          <div style="background: #e8f5e9; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #4CAF50;">
            <p><strong>Congratulations!</strong> Your organization is now verified.</p>
            <p>Your profile will now display a verification badge, helping you gain more trust from donors.</p>
          </div>
        ` : `
          <div style="background: #fff3e0; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #FF9800;">
            <p><strong>Status:</strong> ${data.status}</p>
            ${data.notes ? `<p><strong>Notes:</strong> ${data.notes}</p>` : ''}
            <p>If you have questions, please contact our support team.</p>
          </div>
        `}
        <p style="margin-top: 30px;">Best regards,<br><strong>DonorConnect Team</strong></p>
      </div>
    `,
  }),

  messageReceived: (data) => ({
    subject: `New message from ${data.senderName}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2196F3;">💬 New Message Received!</h2>
        <p>Dear ${data.recipientName},</p>
        <p>You have received a new message from <strong>${data.senderName}</strong>.</p>
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p style="color: #666;">${data.messageContent}</p>
        </div>
        <p>Log in to your dashboard to reply.</p>
        <p style="margin-top: 30px;">Best regards,<br><strong>DonorConnect Team</strong></p>
      </div>
    `,
  }),

  donationMilestone: (data) => ({
    subject: `🎖️ Milestone Achieved: ${data.milestoneName}!`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; text-align: center; border: 2px solid #667eea; padding: 30px; border-radius: 20px; background: linear-gradient(to bottom, #ffffff, #f9f9ff);">
        <h1 style="color: #764ba2; font-size: 28px; margin-bottom: 20px;">Achievement Unlocked! 🌟</h1>
        <p style="font-size: 18px; color: #444;">Congratulations <strong>${data.donorName}</strong>!</p>
        <p style="font-size: 16px; color: #666;">You've completed <strong>3 donations</strong> and have been awarded the</p>
        <div style="margin: 30px 0; padding: 20px; background: #fff; box-shadow: 0 4px 15px rgba(0,0,0,0.1); border-radius: 12px; display: inline-block;">
          <h2 style="color: #667eea; margin: 0; font-size: 24px;">🎖️ ${data.milestoneName}</h2>
        </div>
        <p style="font-size: 16px; color: #666; margin-top: 20px;">
          Your consistent contribution is helping us change lives. As a token of our appreciation, we have attached your official <strong>Certificate of Excellence</strong> to this email.
        </p>
        <p style="font-size: 14px; margin-top: 25px; font-style: italic;">
          "Every act of kindness creates a ripple that has no end."
        </p>
        <hr style="border: 0; border-top: 1px solid #eee; margin: 30px 0;">
        <p style="font-size: 14px; color: #888;">Visit your dashboard to view and download all your earned rewards.</p>
        <div style="margin-top: 20px;">
          <a href="${process.env.FRONTEND_URL}/donor/dashboard" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 12px 25px; text-decoration: none; border-radius: 30px; font-weight: bold; display: inline-block;">View Dashboard</a>
        </div>
        <p style="margin-top: 40px; color: #444; font-weight: bold;">DonorConnect Team</p>
      </div>
    `,
  }),

  marketingEmail: (data) => ({
    subject: data.subject || "🌟 Special Update from DonorConnect",
    html: `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 15px; overflow: hidden; background-color: #ffffff;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; color: white;">
          <h1 style="margin: 0; font-size: 28px;">DonorConnect</h1>
          <p style="margin: 10px 0 0; opacity: 0.9;">Making a Difference Together</p>
        </div>
        <div style="padding: 40px; color: #333; line-height: 1.6;">
          <h2 style="color: #4a148c; margin-top: 0;">${data.title || 'Hello there!'}</h2>
          <div style="font-size: 16px;">
            ${data.content}
          </div>
          ${data.callToAction ? `
            <div style="text-align: center; margin: 40px 0;">
              <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}${data.ctaLink || '/'}" 
                 style="background: #764ba2; color: white; padding: 15px 30px; text-decoration: none; border-radius: 30px; font-weight: bold; display: inline-block;">
                ${data.ctaText || 'Visit Platform'}
              </a>
            </div>
          ` : ''}
          <p style="margin-top: 30px; font-size: 14px; color: #666;">
            Thank you for being part of our community. Your presence helps us bridge the gap between kindness and impact.
          </p>
        </div>
        <div style="background-color: #f9f9f9; padding: 20px; text-align: center; font-size: 12px; color: #999; border-top: 1px solid #eee;">
          <p>© ${new Date().getFullYear()} DonorConnect. All rights reserved.</p>
          <p>You received this because you are a registered donor on our platform.</p>
        </div>
      </div>
    `,
  }),
};

// Send email function
const sendEmail = async (to, templateName, data) => {
  try {
    const template = emailTemplates[templateName];
    if (!template) {
      throw new Error(`Email template '${templateName}' not found`);
    }

    const { subject, html } = template(data);
    const attachments = data.attachments || [];

    const mailOptions = {
      from: `"DonorConnect" <${process.env.SMTP_USER}>`,
      to,
      subject,
      html,
      attachments,
    };

    const transporter = getTransporter();
    const info = await transporter.sendMail(mailOptions);
    console.log(`✅ Email sent to ${to}: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Email send error:', error.message);
    return { success: false, error: error.message };
  }
};

module.exports = {
  sendEmail,
  emailTemplates,
};
