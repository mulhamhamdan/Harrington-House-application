import { portalClient } from '../../lib/portalClient';

/**
 * Converts a File or Blob into a Base64 Data URL
 * @param {File|Blob} file
 * @returns {Promise<string>}
 */
export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

/**
 * Checks whether a given URL or filename is a PDF document
 * @param {string} url
 * @returns {boolean}
 */
export function isPdfUrl(url) {
  if (!url) return false;
  return url.toLowerCase().includes('.pdf') || url.startsWith('data:application/pdf');
}

/**
 * Compresses an image file client-side via Canvas to keep ID card uploads fast and lightweight
 * while preserving sharp readability for documents. Skips PDFs and already-small images (< 180 KB).
 *
 * @param {File} file
 * @param {number} [maxDimension=1400]
 * @param {number} [quality=0.82]
 * @returns {Promise<File>}
 */
export async function compressIdCardImage(file, maxDimension = 1400, quality = 0.82) {
  if (!file || !file.type?.startsWith('image/') || isPdfUrl(file.name) || file.size < 180 * 1024) {
    return file;
  }

  return new Promise((resolve) => {
    const img = new window.Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        if (width >= height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const baseName = (file.name || 'id-card').replace(/\.[^.]+$/, '');
          const compressedFile = new File([blob], `${baseName}.jpg`, {
            type: 'image/jpeg',
            lastModified: Date.now(),
          });
          resolve(compressedFile);
        },
        'image/jpeg',
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

/**
 * Uploads a single student ID card file (image or PDF) to the 'student-documents' bucket.
 * Falls back to Base64 Data URL if storage bucket upload encounters any network issue.
 *
 * @param {File} file - File object from <input type="file" />
 * @param {string} [identifier='student'] - Student ID or phone for filename scoping
 * @param {'front'|'back'} [side='front'] - Card side prefix
 * @returns {Promise<{ url: string, key: string, isBase64: boolean }>}
 */
export async function uploadStudentIdCard(file, identifier = 'student', side = 'front') {
  if (!file) return { url: '', key: '', isBase64: false };

  const processedFile = await compressIdCardImage(file);
  const sanitizedId = String(identifier).replace(/[^a-zA-Z0-9_-]/g, '_');
  const sanitizedSide = side === 'back' ? 'back' : 'front';
  const extension = (processedFile.name?.split('.').pop() || 'jpg').toLowerCase();
  const fileKey = `id-cards/${sanitizedSide}_${sanitizedId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${extension}`;

  try {
    const { data, error } = await portalClient.storage
      .from('student-documents')
      .upload(fileKey, processedFile);

    if (error) {
      console.warn('Storage bucket upload failed, using Base64 fallback:', error);
      const base64 = await fileToBase64(processedFile);
      return { url: base64, key: fileKey, isBase64: true };
    }

    if (data?.url) {
      return { url: data.url, key: data.key || fileKey, isBase64: false };
    }

    const baseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://xwnaufaoxjfbgdxaleok.supabase.co';
    const constructedUrl = `${baseUrl}/storage/v1/object/public/student-documents/${encodeURIComponent(fileKey)}`;
    return { url: constructedUrl, key: fileKey, isBase64: false };
  } catch (err) {
    console.warn('Exception during ID card upload, using Base64 fallback:', err);
    const base64 = await fileToBase64(processedFile);
    return { url: base64, key: fileKey, isBase64: true };
  }
}

/**
 * Uploads front and/or back ID card files in parallel when provided,
 * preserving existing URLs/keys when no new file is selected for that side.
 */
export async function uploadDualStudentIdCards({
  frontFile = null,
  backFile = null,
  existingFrontUrl = '',
  existingFrontKey = '',
  existingBackUrl = '',
  existingBackKey = '',
  identifier = 'student',
}) {
  const [frontResult, backResult] = await Promise.all([
    frontFile ? uploadStudentIdCard(frontFile, identifier, 'front') : Promise.resolve(null),
    backFile ? uploadStudentIdCard(backFile, identifier, 'back') : Promise.resolve(null),
  ]);

  return {
    id_card_url: frontResult ? frontResult.url : (existingFrontUrl || ''),
    id_card_key: frontResult ? frontResult.key : (existingFrontKey || ''),
    id_card_back_url: backResult ? backResult.url : (existingBackUrl || ''),
    id_card_back_key: backResult ? backResult.key : (existingBackKey || ''),
  };
}
