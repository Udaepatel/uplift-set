# WordPress Credentials Encryption Setup

This document explains how to set up encryption for WordPress credentials to enhance security.

## 🔒 Security Overview

WordPress app passwords are now encrypted using AES-256-GCM encryption before being stored in the database. This ensures that even if the database is compromised, the actual passwords remain secure.

## 🚀 Setup Instructions

### 1. Generate Encryption Key

Run the key generation script to create a secure encryption key:

```bash
cd seo-be
npx tsx src/scripts/generate-encryption-key.ts
```

This will output a 64-character hex string. Copy this key.

### 2. Add Key to Environment Variables

Add the generated key to your `.env` file:

```bash
# Add this line to your .env file
ENCRYPTION_KEY=your-64-character-hex-key-here
```

### 3. Restart Application

Restart your backend application to load the new environment variable:

```bash
# Stop the current server (Ctrl+C)
# Then restart
bun run dev
```

### 4. Migrate Existing Credentials

If you have existing WordPress credentials in the database, run the migration script to encrypt them:

```bash
npx tsx src/scripts/migrate-wordpress-credentials.ts
```

This script will:

- Find all existing WordPress integrations
- Encrypt any unencrypted passwords
- Skip already encrypted passwords
- Provide a summary of the migration

### 5. Test WordPress Functionality

Test that WordPress integration still works:

- Try creating a new blog post
- Verify that existing WordPress connections still work
- Check the logs for any encryption/decryption errors

## 🔧 Technical Details

### Encryption Algorithm

- **Algorithm**: AES-256-GCM
- **Key Size**: 256 bits (32 bytes)
- **IV**: Random 16 bytes per encryption
- **Authentication**: Built-in GCM authentication tag

### Data Format

Encrypted data is stored in the format: `iv:authTag:encryptedData`

### Backward Compatibility

The system automatically detects whether a password is encrypted or not:

- If encrypted: Decrypts before use
- If plain text: Uses as-is (for existing data)

## 🛡️ Security Best Practices

### Key Management

1. **Never commit the encryption key to version control**
2. **Store the key securely** (environment variables, secret management systems)
3. **Use the same key across all environments** (dev, staging, prod)
4. **Backup the key securely** - if lost, existing credentials cannot be decrypted

### Environment Variables

```bash
# Production
ENCRYPTION_KEY=your-production-key-here

# Development
ENCRYPTION_KEY=your-development-key-here

# Staging
ENCRYPTION_KEY=your-staging-key-here
```

### Monitoring

- Monitor logs for encryption/decryption errors
- Set up alerts for failed WordPress authentication attempts
- Regularly audit WordPress credential access

## 🚨 Troubleshooting

### Common Issues

#### 1. "ENCRYPTION_KEY environment variable is required"

**Solution**: Add the `ENCRYPTION_KEY` to your `.env` file and restart the application.

#### 2. "ENCRYPTION_KEY must be 64 characters long"

**Solution**: Ensure your key is exactly 64 characters (32 bytes in hex format).

#### 3. "Failed to decrypt data"

**Solution**:

- Verify the encryption key is correct
- Check if the data was encrypted with a different key
- Run the migration script to re-encrypt with the current key

#### 4. WordPress authentication fails after encryption

**Solution**:

- Check the migration logs for any failed encryptions
- Verify the WordPress credentials are still valid
- Test with a new WordPress connection

### Debug Mode

To debug encryption issues, you can add logging to the encryption functions:

```typescript
// In src/utils/encryption.ts
console.log("Encrypting data...");
console.log("Decrypting data...");
```

## 📊 Migration Script Output

The migration script provides detailed output:

```
🔄 Starting WordPress credentials migration...
📊 Found 5 WordPress integrations to check
✅ Encrypted credentials for user1@example.com
⏭️  Skipping user2@example.com - already encrypted
✅ Encrypted credentials for user3@example.com

📈 Migration Summary:
✅ Successfully encrypted: 3
⏭️  Already encrypted (skipped): 1
❌ Errors: 0
📊 Total processed: 4

🎉 Migration completed successfully!
```

## 🔄 Key Rotation (Future Enhancement)

For enhanced security, consider implementing key rotation:

1. Generate a new encryption key
2. Decrypt all credentials with the old key
3. Re-encrypt with the new key
4. Update the environment variable
5. Restart the application

## 📞 Support

If you encounter any issues with the encryption setup:

1. Check the troubleshooting section above
2. Review the application logs
3. Verify your environment variables
4. Test with a fresh WordPress connection

## 🔐 Security Notes

- **Never log encryption keys or decrypted passwords**
- **Use HTTPS in production** to protect data in transit
- **Regularly audit WordPress credential access**
- **Monitor for unusual authentication patterns**
- **Keep the encryption key secure and backed up**
