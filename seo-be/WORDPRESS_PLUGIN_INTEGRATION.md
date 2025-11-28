# WordPress Plugin Backend Integration

## ✅ Implementation Complete

All backend components for WordPress plugin OAuth integration have been implemented.

## 📋 What Was Implemented

### 1. Database Schema Updates ✅
- **Added `WordPressOAuthToken` model** to `prisma/schema.prisma`
  - Stores encrypted OAuth tokens
  - Links to User and WordPress site
  - Tracks connection status and usage
- **Updated `PublishingIntegration` model**
  - Added `wordpressConnectionMethod` field ("REST_API" | "PLUGIN")
  - Added `wordpressOAuthTokenId` relation to `WordPressOAuthToken`

### 2. OAuth Controller ✅
**File**: `seo-be/src/controllers/wordpress-oauth.controller.ts`

Endpoints:
- `GET /api/v1/auth/wordpress/authorize` - Initiates OAuth flow
- `GET /api/v1/auth/wordpress/callback` - Handles OAuth callback
- `POST /api/v1/auth/wordpress/token` - Token exchange (for standard OAuth)
- `POST /api/v1/auth/wordpress/refresh` - Refresh access token
- `POST /api/v1/auth/wordpress/webhook` - Receive webhooks from plugin

### 3. Routes ✅
**File**: `seo-be/src/routes/wordpress-oauth.routes.ts`
- Registered all OAuth endpoints
- Added to main router in `seo-be/src/routes/index.ts`

### 4. WordPress Publisher Updates ✅
**File**: `seo-be/src/utils/wordpress-publisher.ts`

- Added support for plugin mode with OAuth tokens
- `publishViaPlugin()` - Publishes via plugin endpoint
- `publishViaRestApi()` - Legacy REST API publishing (unchanged)
- Automatically routes based on `connectionMethod`

### 5. Publishing Service Updates ✅
**File**: `seo-be/src/services/publishing.service.ts`

- Updated `publishToWordPress()` to support both methods
- Fetches OAuth token from database for plugin mode
- Validates token expiration
- Updated `testWordPressConnection()` to test plugin connections

### 6. Publishing Controller Updates ✅
**File**: `seo-be/src/controllers/publishing.controller.ts`

- Updated `getIntegrations()` to include `wordpressOAuthToken` relation
- Updated `publishBlog()` to include OAuth token in queries

### 7. Types Updates ✅
**File**: `seo-be/src/types/publishing.types.ts`

- Added `wordpressConnectionMethod` to `PublishingIntegrationData`
- Added `wordpressOAuthTokenId` to `PublishingIntegrationData`

### 8. Frontend Auth Page ✅
**File**: `seo-fe/src/app/auth/wordpress/page.tsx`

- Handles OAuth flow redirect
- Uses Clerk for authentication
- Redirects to backend callback after login

## 🔄 OAuth Flow

```
1. WordPress Plugin → GET /api/v1/auth/wordpress/authorize
2. Backend → Redirects to Frontend /auth/wordpress
3. Frontend → Shows Clerk login (if not logged in)
4. Frontend → Redirects to Backend /api/v1/auth/wordpress/callback?userId=...
5. Backend → Creates OAuth tokens, stores in database
6. Backend → Redirects to WordPress with tokens
7. WordPress Plugin → Stores tokens, connection established
```

## 📝 Next Steps

### 1. Run Database Migration
```bash
cd seo-be
npx prisma migrate dev --name add_wordpress_oauth
npx prisma generate
```

### 2. Update Environment Variables
Add to `.env`:
```env
FRONTEND_URL=http://localhost:3000
```

### 3. Test the Integration

1. **Install WordPress Plugin** on a test WordPress site
2. **Activate Plugin** in WordPress admin
3. **Click "Connect to SEO Tool"** in WordPress admin
4. **Complete OAuth flow** - login with Clerk credentials
5. **Test Publishing** - Create a blog in SEO Tool and publish to WordPress

### 4. Update Frontend (Optional)

If you want to show plugin connection status in the frontend, update:
- `seo-fe/src/components/publishing/wordpress-connection.tsx` - Show plugin connection option
- `seo-fe/src/actions/publishing.action.ts` - Handle plugin connection method

## 🔍 API Endpoints Reference

### OAuth Endpoints

**Authorize**
```
GET /api/v1/auth/wordpress/authorize?redirect_uri=...&state=...
```

**Callback**
```
GET /api/v1/auth/wordpress/callback?code=...&state=...&redirect_uri=...&userId=...
```

**Refresh Token**
```
POST /api/v1/auth/wordpress/refresh
Body: { refresh_token: "..." }
```

**Webhook**
```
POST /api/v1/auth/wordpress/webhook
Body: {
  event: "post.published" | "post.failed" | "post.updated",
  data: { post_id, post_url, status, ... }
}
```

## 🔐 Security Features

- ✅ OAuth tokens encrypted in database
- ✅ Token expiration tracking
- ✅ Automatic token refresh
- ✅ State parameter for CSRF protection
- ✅ User ID validation
- ✅ Secure token generation

## 📊 Database Schema

```prisma
model WordPressOAuthToken {
  id                String   @id @default(uuid())
  userId            String
  wordpressSiteUrl  String
  accessToken       String   @db.Text  // Encrypted
  refreshToken      String?  @db.Text  // Encrypted
  tokenExpiresAt    DateTime?
  isActive          Boolean  @default(true)
  connectedAt       DateTime @default(now())
  lastUsedAt        DateTime?
  pluginVersion     String?
  wordpressVersion  String?
  
  @@unique([userId, wordpressSiteUrl])
}

model PublishingIntegration {
  // ... existing fields
  wordpressConnectionMethod String? @default("REST_API")
  wordpressOAuthTokenId     String?
  wordpressOAuthToken       WordPressOAuthToken? @relation(...)
}
```

## 🧪 Testing Checklist

- [ ] Run database migration
- [ ] Test OAuth authorize endpoint
- [ ] Test OAuth callback endpoint
- [ ] Test token refresh endpoint
- [ ] Test webhook endpoint
- [ ] Test plugin publishing
- [ ] Test REST API publishing (backward compatibility)
- [ ] Test connection status
- [ ] Verify token encryption/decryption

## 📚 Related Files

- WordPress Plugin: `seo-tool-wordpress-plugin/`
- Backend OAuth: `seo-be/src/controllers/wordpress-oauth.controller.ts`
- Backend Routes: `seo-be/src/routes/wordpress-oauth.routes.ts`
- Publisher: `seo-be/src/utils/wordpress-publisher.ts`
- Service: `seo-be/src/services/publishing.service.ts`
- Frontend Auth: `seo-fe/src/app/auth/wordpress/page.tsx`

---

**Status**: ✅ Backend integration complete and ready for testing

