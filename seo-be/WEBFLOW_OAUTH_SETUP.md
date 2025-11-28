# Webflow OAuth Setup Guide

## Required Environment Variables

Add these to your `seo-be/.env` file:

```env
# Webflow OAuth Configuration (REQUIRED)
WEBFLOW_CLIENT_ID=your_webflow_client_id
WEBFLOW_CLIENT_SECRET=your_webflow_client_secret

# Webflow Configuration (Optional - has defaults)
WEBFLOW_SCOPES=sites:read sites:write collections:read collections:write

# Backend/Frontend URLs (REQUIRED for OAuth redirects)
BACKEND_URL=http://localhost:3000
FRONTEND_URL=http://localhost:3000
```

## How to Get Webflow Credentials

1. **Go to Webflow Dashboard**
   - Visit: https://webflow.com/dashboard
   - Log in to your account

2. **Create a New App**
   - Go to Account Settings → API Access
   - Or visit: https://webflow.com/dashboard/apps
   - Click "Create App" or "New App"
   - Name your app (e.g., "SEO Tool Integration")

3. **Configure App Settings**
   - Set the **Redirect URI**: `http://localhost:3000/api/v1/auth/webflow/callback`
   - For production, use your actual backend URL

4. **Get Credentials**
   - After creating the app, you'll see:
     - **Client ID** → Use for `WEBFLOW_CLIENT_ID`
     - **Client Secret** → Use for `WEBFLOW_CLIENT_SECRET`

5. **Configure Scopes**
   - Enable these scopes:
     - `sites:read` - Read site information
     - `sites:write` - Write to sites
     - `collections:read` - Read CMS collections
     - `collections:write` - Write to CMS collections

## Quick Setup Steps

1. Add the environment variables above to `seo-be/.env`
2. Replace `your_webflow_client_id` and `your_webflow_client_secret` with actual values
3. Run database migration: `npx prisma migrate dev`
4. Generate Prisma client: `npx prisma generate`
5. Restart your backend server

## Testing

After configuration:
1. Go to Publish Console → Webflow tab
2. Select "OAuth (Recommended)"
3. Enter your Webflow site ID
4. Click "Connect via Webflow OAuth"
5. You should be redirected to Webflow for authorization

## Troubleshooting

- **"Webflow client ID not configured"** → Check `WEBFLOW_CLIENT_ID` in `.env`
- **"Invalid redirect URI"** → Ensure `BACKEND_URL` matches your Webflow app settings
- **"Token not found"** → Check that the OAuth flow completed successfully
