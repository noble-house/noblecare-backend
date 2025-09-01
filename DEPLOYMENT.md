# 🚀 Deployment Guide

This guide will help you deploy your Noble Care Backend API to various cloud platforms.

## 📋 Prerequisites

1. **GitHub Repository**: Your code should be pushed to GitHub
2. **MongoDB Atlas**: Set up a cloud MongoDB database
3. **SendGrid Account**: For email functionality
4. **Environment Variables**: Prepare your production environment variables

## 🔧 Environment Variables Setup

Create a `.env` file for production with these variables:

```env
NODE_ENV=production
PORT=5000
MONGODB_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_very_strong_jwt_secret_key
SENDGRID_API_KEY=your_sendgrid_api_key
FROM_EMAIL=your_verified_sender_email@domain.com
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

## 🌐 Cloud Platform Options

### 1. Railway (Recommended for Beginners)

**Pros**: Free tier, built-in MongoDB, simple deployment
**Cons**: Limited free tier resources

#### Steps:
1. Go to [Railway.app](https://railway.app)
2. Sign up with GitHub
3. Click "New Project" → "Deploy from GitHub repo"
4. Select your repository
5. Add environment variables in the Railway dashboard
6. Deploy!

#### Environment Variables in Railway:
- `MONGODB_URI`: Your MongoDB Atlas connection string
- `JWT_SECRET`: Strong secret key
- `SENDGRID_API_KEY`: Your SendGrid API key
- `FROM_EMAIL`: Verified sender email
- `CLOUDINARY_CLOUD_NAME`: Your Cloudinary cloud name
- `CLOUDINARY_API_KEY`: Your Cloudinary API key
- `CLOUDINARY_API_SECRET`: Your Cloudinary API secret

### 2. Render

**Pros**: Free tier, easy MongoDB integration, automatic deployments
**Cons**: Free tier has limitations

#### Steps:
1. Go to [Render.com](https://render.com)
2. Sign up with GitHub
3. Click "New" → "Web Service"
4. Connect your GitHub repository
5. Configure:
   - **Name**: `noblecare-backend`
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
6. Add environment variables
7. Deploy!

### 3. Heroku

**Pros**: Industry standard, excellent add-ons, reliable
**Cons**: No free tier anymore, paid plans only

#### Steps:
1. Install Heroku CLI: `npm install -g heroku`
2. Login: `heroku login`
3. Create app: `heroku create noblecare-backend`
4. Add MongoDB: `heroku addons:create mongolab:sandbox`
5. Set environment variables:
   ```bash
   heroku config:set JWT_SECRET=your_secret
   heroku config:set SENDGRID_API_KEY=your_key
   heroku config:set FROM_EMAIL=your_email
   ```
6. Deploy: `git push heroku main`

### 4. DigitalOcean App Platform

**Pros**: Cost-effective, good performance, easy scaling
**Cons**: Requires more configuration

#### Steps:
1. Go to [DigitalOcean App Platform](https://cloud.digitalocean.com/apps)
2. Create new app
3. Connect GitHub repository
4. Configure build settings
5. Add environment variables
6. Deploy!

## 🗄️ MongoDB Atlas Setup

1. Go to [MongoDB Atlas](https://www.mongodb.com/atlas)
2. Create free account
3. Create new cluster (M0 Free tier)
4. Set up database access (username/password)
5. Set up network access (allow all IPs: 0.0.0.0/0)
6. Get connection string
7. Replace `<password>` with your actual password

## 📧 SendGrid Setup

1. Go to [SendGrid](https://sendgrid.com)
2. Create free account
3. Verify your sender email
4. Generate API key
5. Add to environment variables

## ☁️ Cloudinary Setup

1. Go to [Cloudinary](https://cloudinary.com)
2. Create free account
3. Get your credentials from Dashboard:
   - Cloud Name
   - API Key
   - API Secret
4. Add to environment variables

## 🔒 Security Checklist

- [ ] Use strong JWT secret (32+ characters)
- [ ] Set up MongoDB Atlas with proper authentication
- [ ] Configure CORS for your frontend domain
- [ ] Use HTTPS (automatic on most platforms)
- [ ] Set up proper environment variables
- [ ] Enable rate limiting (recommended)

## 🧪 Testing Your Deployment

After deployment, test these endpoints:

1. **Health Check**: `GET https://your-app-url.com/api/health`
2. **Create Admin**: Use your create admin script
3. **Test Email**: Use your test email script

## 📊 Monitoring

### Railway
- Built-in logs and metrics
- Automatic restarts on failure

### Render
- Built-in logging
- Performance monitoring

### Heroku
- Heroku logs: `heroku logs --tail`
- Add-ons for monitoring

### DigitalOcean
- Built-in monitoring
- Log aggregation

## 🔄 Continuous Deployment

All platforms support automatic deployments:
- Push to `main` branch
- Automatic deployment triggers
- Environment variables persist

## 🆘 Troubleshooting

### Common Issues:

1. **Port Issues**: Make sure to use `process.env.PORT`
2. **MongoDB Connection**: Check connection string format
3. **Environment Variables**: Verify all required vars are set
4. **Build Failures**: Check `package.json` scripts
5. **CORS Issues**: Configure CORS for your frontend domain

### Debug Commands:

```bash
# Check logs
heroku logs --tail  # Heroku
railway logs        # Railway
render logs         # Render

# Check environment variables
heroku config       # Heroku
railway variables   # Railway
```

## 📈 Scaling

### Railway
- Upgrade to paid plan for more resources
- Multiple replicas support

### Render
- Upgrade to paid plan
- Auto-scaling available

### Heroku
- Multiple dynos
- Add-ons for scaling

### DigitalOcean
- Multiple containers
- Load balancing

## 💰 Cost Comparison

| Platform | Free Tier | Paid Plans |
|----------|-----------|------------|
| Railway  | ✅ Yes    | $5/month+  |
| Render   | ✅ Yes    | $7/month+  |
| Heroku   | ❌ No     | $7/month+  |
| DigitalOcean | ❌ No | $5/month+  |

## 🎯 Recommendation

**For beginners**: Start with **Railway** - it's free, simple, and has built-in MongoDB support.

**For production**: Consider **Render** or **DigitalOcean** for better performance and features.

**For enterprise**: **Heroku** or **AWS** for maximum reliability and features.
