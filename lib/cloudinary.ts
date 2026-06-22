import { v2 as cloudinary } from "cloudinary";

const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "";
const apiKey = process.env.CLOUDINARY_API_KEY || "";
const apiSecret = process.env.CLOUDINARY_API_SECRET || "";

export const isCloudinaryMockMode = !cloudName || !apiKey || !apiSecret;

if (!isCloudinaryMockMode) {
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });
}

/**
 * Uploads a base64 image string to Cloudinary.
 * If Cloudinary is not configured, it returns the base64 string directly as a data URI or a placeholder.
 */
export async function uploadImage(base64Data: string, mediaType = "image/jpeg"): Promise<string> {
  if (isCloudinaryMockMode) {
    // In mock mode, we just return the base64 data URI so the browser can render it directly
    if (base64Data.startsWith("data:")) {
      return base64Data;
    }
    return `data:${mediaType};base64,${base64Data}`;
  }

  try {
    const uploadStr = base64Data.startsWith("data:") ? base64Data : `data:${mediaType};base64,${base64Data}`;
    const result = await cloudinary.uploader.upload(uploadStr, {
      folder: "agriconnect_bd",
    });
    return result.secure_url;
  } catch (error) {
    console.error("Cloudinary upload failed, falling back to base64 DataURI:", error);
    return base64Data.startsWith("data:") ? base64Data : `data:${mediaType};base64,${base64Data}`;
  }
}
