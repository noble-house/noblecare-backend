const sgMail = require('@sendgrid/mail');

// SendGrid configuration
sgMail.setApiKey(process.env.SENDGRID_API_KEY);

// Verify API key is set
if (!process.env.SENDGRID_API_KEY) {
  console.warn('SENDGRID_API_KEY is not set. Email functionality will be disabled.');
}

// Email templates
const emailTemplates = {
  welcome: (data) => ({
    subject: 'Welcome to Noble Care - Get Started with Your Profile',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Welcome to Noble Care, ${data.userName || 'User'}!</h2>
        <p>Thank you for joining our healthcare professional platform. We're excited to have you on board!</p>
        <p>To get started, please complete your profile by following these steps:</p>
        <ol>
          <li>Complete the prescreen assessment</li>
          <li>Fill in your personal information</li>
          <li>Upload identity verification documents</li>
          <li>Add your professional background</li>
          <li>Complete health assessment</li>
          <li>Provide references</li>
          <li>Upload required documents</li>
          <li>Submit your profile for review</li>
        </ol>
        <p>You can access your dashboard at any time to track your progress.</p>
        <p>Best regards,<br>The Noble Care Team</p>
      </div>
    `
  }),

  profileSubmitted: (userName) => ({
    subject: 'Profile Submitted Successfully - Noble Care',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Profile Submitted Successfully!</h2>
        <p>Dear ${userName},</p>
        <p>Your profile has been successfully submitted for review. Our team will carefully review your application and get back to you within 3-5 business days.</p>
        <p>You will receive an email notification once your profile has been reviewed.</p>
        <p>Thank you for your patience!</p>
        <p>Best regards,<br>The Noble Care Team</p>
      </div>
    `
  }),

  profileApproved: (userName) => ({
    subject: 'Congratulations! Your Profile Has Been Approved - Noble Care',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #16a34a;">🎉 Congratulations!</h2>
        <p>Dear ${userName},</p>
        <p>Great news! Your profile has been approved by our review team. You are now eligible to receive job opportunities through our platform.</p>
        <p>We will notify you when new opportunities that match your profile become available.</p>
        <p>Welcome to the Noble Care family!</p>
        <p>Best regards,<br>The Noble Care Team</p>
      </div>
    `
  }),

  profileRejected: (userName, feedback) => ({
    subject: 'Profile Review Update - Noble Care',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #dc2626;">Profile Review Update</h2>
        <p>Dear ${userName},</p>
        <p>After careful review, we found some areas in your profile that need attention before we can approve your application.</p>
        <div style="background-color: #fef2f2; border-left: 4px solid #dc2626; padding: 15px; margin: 20px 0;">
          <h3 style="color: #dc2626; margin-top: 0;">Feedback:</h3>
          <p>${feedback}</p>
        </div>
        <p>Please review and update your profile accordingly. You can resubmit your profile once you've made the necessary changes.</p>
        <p>If you have any questions, please don't hesitate to contact our support team.</p>
        <p>Best regards,<br>The Noble Care Team</p>
      </div>
    `
  }),

  reminderIncomplete: (userName, missingSteps) => ({
    subject: 'Complete Your Profile - Noble Care',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Complete Your Profile</h2>
        <p>Dear ${userName},</p>
        <p>We noticed that your profile is not yet complete. To be considered for opportunities, please complete the following sections:</p>
        <ul>
          ${missingSteps.map(step => `<li>${step}</li>`).join('')}
        </ul>
        <p>Completing your profile increases your chances of being matched with great opportunities!</p>
        <p>Best regards,<br>The Noble Care Team</p>
      </div>
    `
  }),

  profileReminder: (data) => ({
    subject: '📝 Complete Your Profile - You\'re Almost There!',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Hello ${data.userName || 'User'},</h2>
        <p>We noticed you haven't completed your profile yet. You're currently at <strong>${data.completionPercentage || 0}% completion</strong>!</p>
        
        <div style="background-color: #eff6ff; border: 1px solid #3b82f6; border-radius: 8px; padding: 20px; margin: 20px 0;">
          <h3 style="color: #1d4ed8; margin-top: 0;">📊 Your Progress:</h3>
          <div style="background-color: #e5e7eb; border-radius: 4px; height: 20px; margin: 10px 0;">
            <div style="background-color: #3b82f6; height: 100%; width: ${data.completionPercentage || 0}%; border-radius: 4px;"></div>
          </div>
          <p style="margin: 10px 0;"><strong>${data.completionPercentage || 0}% Complete</strong></p>
        </div>

        <div style="background-color: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px; padding: 20px; margin: 20px 0;">
          <h3 style="color: #d97706; margin-top: 0;">⏰ Last Activity:</h3>
          <p>It's been <strong>${data.daysSinceLastActivity || 0} days</strong> since you last updated your profile.</p>
        </div>

        <div style="background-color: #f0fdf4; border: 1px solid #22c55e; border-radius: 8px; padding: 20px; margin: 20px 0;">
          <h3 style="color: #16a34a; margin-top: 0;">✅ Remaining Steps:</h3>
          <ul style="margin: 10px 0;">
            ${Array.isArray(data.incompleteSteps) ? data.incompleteSteps.map(step => `<li>${step}</li>`).join('') : '<li>Complete your profile</li>'}
          </ul>
        </div>

        <div style="text-align: center; margin: 30px 0;">
          <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/dashboard" 
             style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
            Complete Your Profile
          </a>
        </div>

        <p>Completing your profile increases your chances of being matched with great opportunities!</p>
        <p>Best regards,<br>The Noble Care Team</p>
      </div>
    `
  }),

  completionReminder: (data) => ({
    subject: '🎯 You\'re So Close! Complete Your Profile Today',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #059669;">Hello ${data.userName || 'User'},</h2>
        <p>Amazing progress! You're at <strong>${data.completionPercentage || 0}% completion</strong> - just a few more steps to go!</p>
        
        <div style="background-color: #f0fdf4; border: 1px solid #22c55e; border-radius: 8px; padding: 20px; margin: 20px 0;">
          <h3 style="color: #16a34a; margin-top: 0;">🎉 Almost There!</h3>
          <div style="background-color: #e5e7eb; border-radius: 4px; height: 20px; margin: 10px 0;">
            <div style="background-color: #22c55e; height: 100%; width: ${data.completionPercentage || 0}%; border-radius: 4px;"></div>
          </div>
          <p style="margin: 10px 0;"><strong>${data.completionPercentage || 0}% Complete</strong></p>
        </div>

        <div style="background-color: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px; padding: 20px; margin: 20px 0;">
          <h3 style="color: #d97706; margin-top: 0;">📋 Final Steps:</h3>
          <ul style="margin: 10px 0;">
            ${Array.isArray(data.incompleteSteps) ? data.incompleteSteps.map(step => `<li>${step}</li>`).join('') : '<li>Complete your profile</li>'}
          </ul>
        </div>

        <div style="text-align: center; margin: 30px 0;">
          <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/dashboard" 
             style="background-color: #059669; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
            Finish Your Profile
          </a>
        </div>

        <p>Complete these final steps and you'll be ready to submit your profile for review!</p>
        <p>Best regards,<br>The Noble Care Team</p>
      </div>
    `
  }),

  submissionReminder: (data) => ({
    subject: '🚀 Your Profile is Ready! Submit for Review',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #7c3aed;">Hello ${data.userName || 'User'},</h2>
        <p>Fantastic! Your profile is <strong>100% complete</strong> and ready for submission!</p>
        
        <div style="background-color: #faf5ff; border: 1px solid #8b5cf6; border-radius: 8px; padding: 20px; margin: 20px 0;">
          <h3 style="color: #7c3aed; margin-top: 0;">🎯 Ready to Submit!</h3>
          <div style="background-color: #e5e7eb; border-radius: 4px; height: 20px; margin: 10px 0;">
            <div style="background-color: #8b5cf6; height: 100%; width: 100%; border-radius: 4px;"></div>
          </div>
          <p style="margin: 10px 0;"><strong>100% Complete</strong></p>
        </div>

        <div style="background-color: #f0fdf4; border: 1px solid #22c55e; border-radius: 8px; padding: 20px; margin: 20px 0;">
          <h3 style="color: #16a34a; margin-top: 0;">✅ What Happens Next:</h3>
          <ul style="margin: 10px 0;">
            <li>Submit your profile for review</li>
            <li>Our team will review your information</li>
            <li>You'll receive a decision within 3-5 business days</li>
            <li>If approved, you'll be matched with opportunities</li>
          </ul>
        </div>

        <div style="text-align: center; margin: 30px 0;">
          <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/dashboard" 
             style="background-color: #7c3aed; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
            Submit Profile for Review
          </a>
        </div>

        <p>Don't wait - submit your profile today and start your journey with Noble Care!</p>
        <p>Best regards,<br>The Noble Care Team</p>
      </div>
    `
  }),

  adminNotification: (adminName, action, profileName) => ({
    subject: `Profile ${action} - Noble Care Admin`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Admin Action Notification</h2>
        <p>Dear ${adminName},</p>
        <p>You have successfully ${action} the profile for <strong>${profileName}</strong>.</p>
        <p>This action has been logged in the system.</p>
        <p>Best regards,<br>Noble Care System</p>
      </div>
    `
  })
};

// Send email function
const sendEmail = async (to, templateName, data = {}) => {
  try {
    // Check if SendGrid API key is configured
    if (!process.env.SENDGRID_API_KEY) {
      console.warn('SendGrid API key not configured. Email not sent.');
      return { success: false, error: 'SendGrid API key not configured' };
    }

    const template = emailTemplates[templateName];
    if (!template) {
      throw new Error(`Email template '${templateName}' not found`);
    }

    const emailContent = typeof template === 'function' ? template(data) : template;

    const msg = {
      to: to,
      from: process.env.FROM_EMAIL || 'noreply@noblecare.com', // Verified sender
      subject: emailContent.subject,
      html: emailContent.html
    };

    const result = await sgMail.send(msg);
    console.log(`Email sent successfully to ${to}:`, result[0].headers['x-message-id']);
    return { success: true, messageId: result[0].headers['x-message-id'] };
  } catch (error) {
    console.error('Email sending failed:', error);
    if (error.response) {
      console.error('SendGrid error details:', error.response.body);
    }
    return { success: false, error: error.message };
  }
};

// Specific email functions
const sendWelcomeEmail = (email, userName) => {
  return sendEmail(email, 'welcome', { userName });
};

const sendProfileSubmittedEmail = (email, userName) => {
  return sendEmail(email, 'profileSubmitted', { userName });
};

const sendProfileApprovedEmail = (email, userName) => {
  return sendEmail(email, 'profileApproved', { userName });
};

const sendProfileRejectedEmail = (email, userName, feedback) => {
  return sendEmail(email, 'profileRejected', { userName, feedback });
};

const sendReminderEmail = (email, userName, missingSteps) => {
  return sendEmail(email, 'reminderIncomplete', { userName, missingSteps });
};

const sendProfileReminderEmail = (email, userName, completionPercentage, incompleteSteps, daysSinceLastActivity) => {
  return sendEmail(email, 'profileReminder', { userName, completionPercentage, incompleteSteps, daysSinceLastActivity });
};

const sendCompletionReminderEmail = (email, userName, completionPercentage, incompleteSteps) => {
  return sendEmail(email, 'completionReminder', { userName, completionPercentage, incompleteSteps });
};

const sendSubmissionReminderEmail = (email, userName) => {
  return sendEmail(email, 'submissionReminder', { userName });
};

const sendAdminNotification = (email, adminName, action, profileName) => {
  return sendEmail(email, 'adminNotification', { adminName, action, profileName });
};

module.exports = {
  sendEmail,
  sendWelcomeEmail,
  sendProfileSubmittedEmail,
  sendProfileApprovedEmail,
  sendProfileRejectedEmail,
  sendReminderEmail,
  sendProfileReminderEmail,
  sendCompletionReminderEmail,
  sendSubmissionReminderEmail,
  sendAdminNotification
};
