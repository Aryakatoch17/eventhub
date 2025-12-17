# Deployment Guide

## Backend (Render)

1. Push code to GitHub
2. Go to [Render Dashboard](https://dashboard.render.com/)
3. New Web Service → Connect repository
4. Configuration:
   - Build: `cd server && npm install`
   - Start: `cd server && npm start`
5. Environment Variables:
   ```
   PORT=5000
   NODE_ENV=production
   MONGODB_URI=<your_mongodb_uri>
   JWT_SECRET=<your_jwt_secret>
   CLOUDINARY_CLOUD_NAME=<your_cloud_name>
   CLOUDINARY_API_KEY=<your_api_key>
   CLOUDINARY_API_SECRET=<your_api_secret>
   GEMINI_API_KEY=<your_gemini_key>
   CLIENT_URL=<your_frontend_url>
   ```
6. Deploy and copy the URL

## Frontend (Vercel)

1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. New Project → Import repository
3. Configuration:
   - Framework: Create React App
   - Root Directory: `client`
   - Build Command: `npm run build`
   - Output Directory: `build`
4. Environment Variables:
   ```
   REACT_APP_API_URL=<your_backend_url>/api
   ```
5. Deploy
8. Your app is live! 🎉

### 3. Update CORS

After deploying frontend, update your backend environment variable:
- In Render dashboard, go to your web service
- Environment → Edit
- Update `CLIENT_URL` to your Vercel URL
- Save changes (will auto-redeploy)

### 4. Test Your Deployment


## MongoDB Atlas

1. Create cluster at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Get connection string
3. Whitelist all IPs: Network Access → Add IP → 0.0.0.0/0

## Troubleshooting

**Backend Issues**
- Check environment variables
- Review Render logs
- Verify MongoDB connection

**Frontend Issues**
- Confirm REACT_APP_API_URL is correct
- Check browser console for errors
- Verify backend is running

**Image Uploads**
- Verify Cloudinary credentials
- Check file size limits

## Free Tier Limits

- **Render**: 750 hours/month (sleeps after 15 min inactive)
- **Vercel**: Unlimited deployments, 100GB bandwidth/month
- **MongoDB Atlas**: 512MB storage
- **Cloudinary**: 25GB storage, 25GB bandwidth/month
