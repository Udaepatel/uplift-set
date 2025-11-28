import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME!,
  api_key: process.env.CLOUDINARY_API_KEY!,
  api_secret: process.env.CLOUDINARY_API_SECRET!,
});

export async function uploadBase64Image(
  base64Data: string,
  folder = "ai-images"
) {
  const result = await cloudinary.uploader.upload(base64Data, {
    folder,
    resource_type: "image",
  });
  return result.secure_url;
}

export async function uploadImageBuffer(
  buffer: Buffer,
  mimeType: string,
  folder = "blog-images"
) {
  return new Promise<string>((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
      },
      (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result!.secure_url);
        }
      }
    );

    uploadStream.end(buffer);
  });
}
