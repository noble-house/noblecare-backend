# Admin User Management

This document explains how to create and manage admin users for the Noble Care application.

## Default Admin Credentials

After running the setup script, you can login with:

- **Email**: `admin@noblecare.com`
- **Password**: `admin123456`
- **Role**: `admin`

## Creating Admin User

### Method 1: Using npm script (Recommended)
```bash
npm run create-admin
```

### Method 2: Direct script execution
```bash
node createAdmin.js
```

## Resetting Admin Password

If you need to reset the admin password back to the default:

### Method 1: Using npm script
```bash
npm run reset-admin
```

### Method 2: Direct script execution
```bash
node resetAdminPassword.js
```

## Admin Dashboard Features

Once logged in as admin, you'll have access to:

1. **Profile Management**
   - View all healthcare professional profiles
   - Search and filter profiles
   - Update profile status (draft, submitted, under review, approved, rejected)
   - View detailed profile information

2. **Dashboard Statistics**
   - Total profiles count
   - Approved profiles count
   - Pending review count
   - Completion rate percentage

3. **Analytics & Insights**
   - Registration trends
   - Job title distribution
   - Location distribution
   - Application status distribution

## Security Notes

⚠️ **IMPORTANT**: 
- Change the default password after first login
- The default password is for development/testing only
- In production, use strong, unique passwords
- Consider implementing password change functionality in the admin dashboard

## Login URL

- **Development**: http://localhost:5173/auth
- **Production**: [Your production URL]/auth

## Troubleshooting

### Admin user already exists
If you get an error saying admin user already exists:
1. Use the reset password script: `npm run reset-admin`
2. Or manually delete the user from MongoDB and recreate

### Can't login
1. Verify the backend server is running
2. Check if the admin user exists in the database
3. Ensure the email and password are correct
4. Check browser console for any errors

### Permission denied
1. Ensure the user has `role: 'admin'` in the database
2. Check if the user account is active (`active: true`)
3. Verify email verification status (`emailVerified: true`)
