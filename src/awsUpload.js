// PIXORA Week 2: browser-to-S3 upload using a Lambda-generated presigned URL.
// Never put AWS access keys or secret keys in frontend code.
const UPLOAD_API_URL = "https://gci3t7rpwc.execute-api.ap-south-1.amazonaws.com/upload-url";
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export async function uploadImageToS3(file, onProgress = () => {}) {
  if (!file || !ALLOWED_TYPES.has(file.type)) {
    throw new Error("Choose a JPG, PNG, WEBP, or GIF image.");
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new Error("Each image must be 10 MB or smaller.");
  }

  const response = await fetch(UPLOAD_API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fileName: file.name, contentType: file.type }),
  });

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("The upload API returned an unreadable response.");
  }
  if (!response.ok) {
    throw new Error(result?.error || `Upload API request failed (${response.status}).`);
  }
  if (!result?.uploadUrl || !result?.key) {
    throw new Error("The API response is missing the upload URL or object key.");
  }

  await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", result.uploadUrl, true);
    xhr.setRequestHeader("Content-Type", file.type);
    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    });
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve();
      } else {
        reject(new Error(`S3 upload failed (${xhr.status}). Check S3 CORS and the presigned URL.`));
      }
    };
    xhr.onerror = () => reject(new Error("Network or CORS error while uploading to S3."));
    xhr.onabort = () => reject(new Error("The upload was cancelled."));
    xhr.send(file);
  });

  return { key: result.key, fileName: file.name };
}
