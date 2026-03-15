const nodemailer = require('nodemailer');

// Create transporter
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: process.env.EMAIL_PORT || 587,
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
};

// Send email function
const sendEmail = async (options) => {
  try {
    const transporter = createTransporter();

    const mailOptions = {
      from: `"Donor NGO Platform" <${process.env.EMAIL_USER}>`,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('✅ Email sent successfully:', result.messageId);
    return result;
  } catch (error) {
    console.error('❌ Email sending failed:', error);
    throw error;
  }
};

// Email templates
const emailTemplates = {
  welcome: (name, verificationUrl) => ({
    subject: 'Welcome to Donor NGO Platform!',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Welcome ${name}!</h2>
        <p>Thank you for joining our platform. We're excited to help you make a difference!</p>
        <p>Please verify your email address by clicking the button below:</p>
        <a href="${verificationUrl}" style="background: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block; margin: 20px 0;">Verify Email</a>
        <p>If the button doesn't work, copy and paste this link into your browser:</p>
        <p style="word-break: break-all; color: #666;">${verificationUrl}</p>
        <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
        <p style="color: #666; font-size: 14px;">If you didn't create this account, please ignore this email.</p>
      </div>
    `
  }),

  donationConfirmation: (donorName, amount, ngoName, receiptUrl) => ({
    subject: 'Donation Confirmation - Thank You!',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #28a745;">Thank You for Your Donation!</h2>
        <p>Dear ${donorName},</p>
        <p>We've received your generous donation of <strong>$${amount}</strong> to <strong>${ngoName}</strong>.</p>
        <div style="background: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
          <h3 style="margin-top: 0;">Donation Details</h3>
          <p><strong>Amount:</strong> $${amount}</p>
          <p><strong>Recipient:</strong> ${ngoName}</p>
          <p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
        </div>
        ${receiptUrl ? `<a href="${receiptUrl}" style="background: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block; margin: 20px 0;">Download Receipt</a>` : ''}
        <p>Your donation will make a real difference. We'll keep you updated on the impact of your contribution.</p>
        <p>With gratitude,<br>The Donor NGO Platform Team</p>
      </div>
    `
  }),

  impactUpdate: (donorName, ngoName, updateTitle, updateContent, photos) => ({
    subject: `Impact Update: ${updateTitle}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Impact Update from ${ngoName}</h2>
        <p>Dear ${donorName},</p>
        <p>We have an exciting update about the impact of your donation:</p>
        <div style="background: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #007bff;">${updateTitle}</h3>
          <p>${updateContent}</p>
          ${photos && photos.length > 0 ? `
            <div style="margin-top: 15px;">
              ${photos.map(photo => `<img src="${photo}" style="max-width: 100%; height: auto; margin: 5px 0; border-radius: 5px;" alt="Impact photo">`).join('')}
            </div>
          ` : ''}
        </div>
        <p>Thank you for making this possible!</p>
        <p>Best regards,<br>${ngoName}</p>
      </div>
    `
  })
};

module.exports = {
  sendEmail,
  emailTemplates
};
