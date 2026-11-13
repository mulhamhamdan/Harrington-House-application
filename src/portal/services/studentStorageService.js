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
 * Uploads a student ID card file (image or PDF) to the 'student-documents' bucket.
 * Falls back to Base64 Data URL if storage bucket upload encounters any network issue.
 * 
 * @param {File} file - File object from <input type="file" />
 * @param {string} [identifier='student'] - Student ID or phone for filename scoping
 * @returns {Promise<{ url: string, key: string, isBase64: boolean }>}
 */
export async function uploadStudentIdCard(file, identifier = 'student') {
  if (!file) return { url: '', key: '', isBase64: false };

  const sanitizedId = String(identifier).replace(/[^a-zA-Z0-9_-]/g, '_');
  const extension = (file.name?.split('.').pop() || 'jpg').toLowerCase();
  const fileKey = `id-cards/id_${sanitizedId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${extension}`;

  try {
    const { data, error } = await portalClient.storage
      .from('student-documents')
      .upload(fileKey, file);

    if (error) {
      console.warn('Storage bucket upload failed, using Base64 fallback:', error);
      const base64 = await fileToBase64(file);
      return { url: base64, key: fileKey, isBase64: true };
    }

    if (data?.url) {
      return { url: data.url, key: data.key || fileKey, isBase64: false };
    }

    // If data.url is missing for any reason, construct public object URL
    const baseUrl = import.meta.env.VITE_STAGING_INSFORGE_URL || 'https://67zrw32e-hmi.eu-central.insforge.app';
    const constructedUrl = `${baseUrl}/api/storage/buckets/student-documents/objects/${encodeURIComponent(fileKey)}`;
    return { url: constructedUrl, key: fileKey, isBase64: false };
  } catch (err) {
    console.warn('Exception during ID card upload, using Base64 fallback:', err);
    const base64 = await fileToBase64(file);
    return { url: base64, key: fileKey, isBase64: true };
  }
}
