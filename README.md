# Noble Care Backend API

A comprehensive healthcare professional onboarding platform built with Node.js, Express, and MongoDB.

## 🚀 Features

- **User Authentication & Authorization** - JWT-based authentication system
- **Profile Management** - Complete user profile management
- **Requirements Matrix** - Healthcare professional requirements tracking
- **Admin Dashboard** - Comprehensive admin interface
- **Reminder System** - Automated email reminders
- **Contact Form** - Customer support integration
- **Activity Logging** - Admin activity tracking
- **Email Integration** - SendGrid email service

## 🛠️ Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (JSON Web Tokens)
- **Email Service**: SendGrid
- **File Upload**: Cloudinary with Multer
- **Security**: bcryptjs for password hashing

## 📋 Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or cloud instance)
- SendGrid account (for email functionality)

## 🔧 Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd noblecare-backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   ```bash
   cp env.example .env
   ```
   
   Edit `.env` file with your configuration:
   ```env
   PORT=5000
   MONGODB_URI=your_mongodb_connection_string
   JWT_SECRET=your_jwt_secret
   SENDGRID_API_KEY=your_sendgrid_api_key
   FROM_EMAIL=your_verified_sender_email
   ```

4. **Create Admin User**
   ```bash
   npm run create-admin
   ```

5. **Start the server**
   ```bash
   # Development
   npm run dev
   
   # Production
   npm start
   ```

## 📚 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout

### Profile Management
- `GET /api/profile` - Get user profile
- `PUT /api/profile` - Update user profile

### File Upload (Cloudinary)
- `POST /api/upload/single` - Upload single file
- `POST /api/upload/multiple` - Upload multiple files
- `DELETE /api/upload/:cloudinaryId` - Delete file
- `GET /api/upload/files` - Get user's uploaded files
- `GET /api/upload/url/:cloudinaryId` - Get file URL

### Requirements
- `GET /api/requirements` - Get requirements matrix
- `POST /api/requirements` - Add new requirement
- `PUT /api/requirements/:id` - Update requirement

### Admin
- `GET /api/admin/dashboard` - Admin dashboard data
- `POST /api/admin/users` - Create admin user
- `GET /api/admin-activity` - Get admin activity logs

### Reminders
- `GET /api/reminders` - Get user reminders
- `POST /api/reminders` - Create reminder
- `PUT /api/reminders/:id` - Update reminder

### Contact Form
- `POST /api/contact-form` - Submit contact form

## 🔒 Security Features

- JWT-based authentication
- Password hashing with bcrypt
- CORS protection
- Input validation and sanitization
- Rate limiting (recommended for production)

## 📧 Email Integration

The application uses SendGrid for email functionality:
- Welcome emails
- Password reset emails
- Reminder notifications
- Contact form notifications

## 🚀 Deployment

### Environment Variables for Production
```env
NODE_ENV=production
PORT=5000
MONGODB_URI=your_production_mongodb_uri
JWT_SECRET=your_strong_jwt_secret
SENDGRID_API_KEY=your_sendgrid_api_key
FROM_EMAIL=your_verified_sender_email
```

### Recommended Cloud Platforms
- **Heroku** - Easy deployment with MongoDB Atlas
- **Railway** - Simple deployment with built-in MongoDB
- **Render** - Free tier available with MongoDB integration
- **DigitalOcean App Platform** - Scalable deployment
- **AWS Elastic Beanstalk** - Enterprise-grade deployment

## 📝 Scripts

- `npm start` - Start production server
- `npm run dev` - Start development server with nodemon
- `npm run create-admin` - Create admin user
- `npm run reset-admin` - Reset admin password
- `npm run test-email` - Test SendGrid email functionality

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the ISC License.

## 🆘 Support

For support, email support@noblecare.com or create an issue in this repository.

## 🔄 Version History

- **v1.0.0** - Initial release with core functionality
