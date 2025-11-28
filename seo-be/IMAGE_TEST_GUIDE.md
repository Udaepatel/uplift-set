# 🎨 DALL-E 3 Image Generation Test Endpoints

## 📍 Base URL
```
http://localhost:3001
```

---

## 🔹 Endpoint 1: Get Example Prompts

**GET** `/api/v1/test/image/examples`

### Description
Returns 4 pre-written example prompts to test different image types.

### Request
```bash
curl http://localhost:3001/api/v1/test/image/examples
```

### Response
```json
{
  "success": true,
  "message": "Use these example prompts to test DALL-E 3 image generation...",
  "examples": [
    {
      "name": "Technical Illustration",
      "prompt": "A clean, modern vector illustration..."
    },
    {
      "name": "Professional Photo",
      "prompt": "Professional photograph of a diverse team..."
    },
    {
      "name": "Data Visualization",
      "prompt": "A vertical infographic showing..."
    },
    {
      "name": "Abstract Concept",
      "prompt": "An abstract illustration representing..."
    }
  ],
  "usage": {
    "endpoint": "POST /api/v1/test/image/generate",
    "body": {
      "prompt": "Your detailed image description here..."
    }
  }
}
```

---

## 🔹 Endpoint 2: Generate Image

**POST** `/api/v1/test/image/generate`

### Description
Generates a high-quality HD image using DALL-E 3 from your custom prompt.

### Request Body
```json
{
  "prompt": "A clean, modern vector illustration of cloud computing architecture with three distinct layers arranged vertically. The top layer shows frontend components with user interface icons, the middle layer displays API connections with flowing data streams, and the bottom layer shows database cylinders. Use professional blue tones throughout with subtle gradients. Connecting arrows flow smoothly between layers. Geometric shapes with soft shadows. White background. High-quality, corporate tech aesthetic."
}
```

### cURL Example
```bash
curl -X POST http://localhost:3001/api/v1/test/image/generate \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "A clean, modern vector illustration of cloud computing architecture with three layers, using professional blue tones with gradients, geometric shapes, white background"
  }'
```

### Success Response (200)
```json
{
  "success": true,
  "message": "Image generated successfully",
  "data": {
    "image": {
      "imageUrl": "https://res.cloudinary.com/...",
      "altText": "A clean, modern vector illustration...",
      "source": "dalle",
      "width": 1792,
      "height": 1024
    },
    "metadata": {
      "model": "dall-e-3",
      "quality": "hd",
      "size": "1792x1024",
      "duration": "12.34s",
      "generatedAt": "2025-01-29T10:30:00.000Z"
    },
    "prompt": "A clean, modern vector illustration..."
  }
}
```

### Error Response (400) - Missing Prompt
```json
{
  "success": false,
  "error": "Prompt is required",
  "example": {
    "prompt": "A clean, modern vector illustration..."
  }
}
```

### Error Response (500) - Generation Failed
```json
{
  "success": false,
  "error": "DALL-E 3 did not return an image URL",
  "details": "Error stack trace..."
}
```

---

## 🧪 Testing Steps

### 1️⃣ Start Backend Server
```bash
bun run start
# Server should start on http://localhost:3001
```

### 2️⃣ Get Example Prompts
```bash
curl http://localhost:3001/api/v1/test/image/examples
```

### 3️⃣ Test with Example Prompt
```bash
curl -X POST http://localhost:3001/api/v1/test/image/generate \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "A clean, modern vector illustration of cloud computing architecture with three distinct layers arranged vertically. The top layer shows frontend components with user interface icons, the middle layer displays API connections with flowing data streams, and the bottom layer shows database cylinders. Use professional blue tones throughout with subtle gradients. Connecting arrows flow smoothly between layers. Geometric shapes with soft shadows. White background. High-quality, corporate tech aesthetic."
  }'
```

### 4️⃣ Test with Custom Prompt
```bash
curl -X POST http://localhost:3001/api/v1/test/image/generate \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "Your custom detailed description here..."
  }'
```

---

## 📊 What to Check

### ✅ Quality Indicators
- **Resolution:** Should be 1792x1024 (HD landscape)
- **Sharpness:** No blur, crisp details
- **Style:** Professional, polished
- **Colors:** Natural, well-balanced
- **Composition:** Well-organized, clear

### ⏱️ Performance
- **Generation Time:** ~8-15 seconds per image
- **Upload to Cloudinary:** ~2-3 seconds
- **Total Duration:** ~10-18 seconds

### 🔍 Console Logs
```bash
🧪 TEST: Generating image with DALL-E 3 HD
📝 Prompt: A clean, modern vector illustration...
⏰ Started at: 2025-01-29T10:30:00.000Z

🎨 Generating HD image with DALL-E 3...
📝 Prompt: A clean, modern vector illustration...
   ✅ DALL-E 3 generated image
   - Downloading and uploading to Cloudinary...
   - Image uploaded: https://res.cloudinary.com/...

✅ TEST: Image generated successfully
⏱️  Duration: 12.34s
📸 Image URL: https://res.cloudinary.com/...
```

---

## 💡 Tips for Best Results

### 🎯 Good Prompts Include:
1. **Subject:** What the image shows
2. **Composition:** Layout and arrangement
3. **Style:** Art style, medium, technique
4. **Colors:** Natural descriptions (not hex codes)
5. **Lighting:** Light source, mood, shadows
6. **Details:** Specific elements, textures
7. **Quality:** Professional, high-res, sharp
8. **Format:** Landscape orientation

### ✅ Example Good Prompt:
```
"A modern minimalist office workspace with a laptop, notebook, and coffee cup
on a clean white desk. Soft natural lighting from a window on the left creating
gentle shadows. Scandinavian design aesthetic with light wood tones and subtle
green plant accents. Shot from a 45-degree angle. Professional product photography
style. High resolution, sharp focus, clean composition."
```

### ❌ Example Bad Prompt:
```
"office desk"  ← Too vague, lacks details
```

---

## 🔧 Troubleshooting

### Issue: "Prompt is required" error
**Solution:** Make sure you're sending JSON with a `prompt` field

### Issue: DALL-E quota exceeded
**Solution:** Check your OpenAI API credits

### Issue: Cloudinary upload fails
**Solution:** Verify CLOUDINARY_URL environment variable is set

### Issue: Images still blurry
**Solution:** This shouldn't happen with DALL-E 3 HD. Check the response metadata to confirm it's using `dall-e-3` model and `hd` quality.

---

## 📝 Environment Variables Required

```bash
OPENAI_API_KEY=sk-...           # OpenAI API key
CLOUDINARY_URL=cloudinary://... # Cloudinary credentials
```

---

## 🎉 Success Criteria

✅ Image generated in 10-18 seconds
✅ Image is 1792x1024 resolution
✅ Image is sharp and high quality (no blur)
✅ Image uploaded to Cloudinary successfully
✅ Console shows "DALL-E 3 HD" logs
✅ Response includes metadata with model info

---

## 📞 Need Help?

Check the console logs for detailed error messages. The test endpoint provides verbose logging to help debug issues.
