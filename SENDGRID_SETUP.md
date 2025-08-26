# SendGrid Email Setup Guide

## Overview

This application uses SendGrid for sending email notifications. SendGrid is a cloud-based email service that provides reliable email delivery and analytics.

## Setup Instructions

### 1. Create a SendGrid Account

1. Go to [SendGrid.com](https://sendgrid.com)
2. Sign up for a free account (allows 100 emails/day)
3. Verify your email address

### 2. Generate API Key

1. Log in to your SendGrid dashboard
2. Navigate to **Settings** → **API Keys**
3. Click **Create API Key**
4. Choose **Full Access** or **Restricted Access** with **Mail Send** permissions
5. Copy the generated API key (you won't see it again)

### 3. Verify Sender Email

1. Go to **Settings** → **Sender Authentication**
2. Choose **Single Sender Verification** or **Domain Authentication**
3. For Single Sender:
   - Click **Verify a Single Sender**
   - Fill in the form with your sender details
   - Click **Create**
   - Check your email and click the verification link
4. For Domain Authentication (recommended for production):
   - Click **Authenticate Your Domain**
   - Follow the DNS setup instructions

### 4. Environment Variables

Add these to your `.env` file:

```env
# SendGrid Configuration
SENDGRID_API_KEY=your_sendgrid_api_key_here
FROM_EMAIL=your_verified_sender@yourdomain.com

# Optional: Admin notification email
ADMIN_EMAIL=admin@yourdomain.com
```

### 5. Test Email Configuration

The system will automatically send emails for:
- Welcome emails (new user registration)
- Profile submission confirmations
- Profile approval notifications
- Profile rejection notifications with feedback
- Admin action notifications

## Email Templates

All email templates are customizable in `utils/emailService.js`:

### Available Templates:
- **welcome**: New user registration
- **profileSubmitted**: Profile submission confirmation
- **profileApproved**: Profile approval notification
- **profileRejected**: Profile rejection with feedback
- **reminderIncomplete**: Reminder for incomplete profiles
- **adminNotification**: Admin action notifications

### Template Customization:

```javascript
const emailTemplates = {
  welcome: (data) => ({
    subject: 'Welcome to Noble Care',
    html: `
      <div style="font-family: Arial, sans-serif;">
        <h2>Welcome, ${data.userName}!</h2>
        <p>Thank you for joining our platform.</p>
      </div>
    `
  })
};
```

## Troubleshooting

### Common Issues:

1. **"API key not configured"**
   - Ensure `SENDGRID_API_KEY` is set in your `.env` file
   - Restart the server after adding the environment variable

2. **"Sender not verified"**
   - Verify your sender email in SendGrid dashboard
   - Use a verified sender email in `FROM_EMAIL`

3. **"Email not sending"**
   - Check SendGrid dashboard for delivery status
   - Verify API key has "Mail Send" permissions
   - Check server logs for detailed error messages

4. **"Rate limit exceeded"**
   - Free tier allows 100 emails/day
   - Upgrade to paid plan for higher limits

### Debug Mode:

Enable detailed logging by adding to your `.env`:

```env
DEBUG_EMAILS=true
```

## Production Considerations

### 1. Domain Authentication
For production, use domain authentication instead of single sender verification:
- Provides better deliverability
- Allows sending from any email on your domain
- More professional appearance

### 2. Email Templates
- Use responsive HTML templates
- Include plain text alternatives
- Test across different email clients

### 3. Monitoring
- Set up SendGrid webhooks for delivery tracking
- Monitor bounce and spam reports
- Use SendGrid analytics for insights

### 4. Rate Limits
- Free tier: 100 emails/day
- Essentials: 50,000 emails/month
- Pro: 100,000 emails/month
- Premier: Custom limits

## Security Best Practices

1. **API Key Security**
   - Never commit API keys to version control
   - Use environment variables
   - Rotate keys regularly

2. **Sender Verification**
   - Always verify sender emails
   - Use domain authentication for production

3. **Template Security**
   - Sanitize user input in templates
   - Use proper HTML escaping
   - Avoid inline JavaScript

## Support

- [SendGrid Documentation](https://docs.sendgrid.com/)
- [SendGrid Support](https://support.sendgrid.com/)
- [API Reference](https://docs.sendgrid.com/api-reference/)

## Migration from Nodemailer

If migrating from Nodemailer:
1. Install SendGrid: `npm install @sendgrid/mail`
2. Update environment variables
3. Verify sender email
4. Test email functionality
5. Remove Nodemailer dependency: `npm uninstall nodemailer`
