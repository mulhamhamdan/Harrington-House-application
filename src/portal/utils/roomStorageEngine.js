import { portalClient } from '../../lib/portalClient';

export function isPdfUrl(url) {
  if (!url) return false;
  return url.toLowerCase().includes('.pdf') || url.startsWith('data:application/pdf');
}

export function isAudioUrl(url) {
  if (!url) return false;
  return url.toLowerCase().includes('.mp3') || url.toLowerCase().includes('.wav') || url.toLowerCase().includes('.ogg') || url.toLowerCase().includes('.m4a') || url.startsWith('data:audio');
}

export function isImageUrl(url) {
  if (!url) return false;
  return /\.(jpg|jpeg|png|webp|gif|svg)($|\?)/i.test(url) || url.startsWith('data:image');
}

export async function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * Uploads a course material or virtual room post attachment to the 'room-materials' bucket.
 * 
 * @param {File} file - File object from <input type="file" />
 * @param {string} [roomId='general'] - Room ID for scoping
 * @returns {Promise<{ url: string, key: string, isBase64: boolean, fileName: string, fileType: string }>}
 */
export async function uploadRoomMaterial(file, roomId = 'general') {
  if (!file) return { url: '', key: '', isBase64: false, fileName: '', fileType: 'FILE' };

  const sanitizedRoom = String(roomId).replace(/[^a-zA-Z0-9_-]/g, '_');
  const extension = (file.name?.split('.').pop() || 'bin').toLowerCase();
  let fileType = 'FILE';
  if (['pdf'].includes(extension)) fileType = 'PDF';
  else if (['mp3', 'wav', 'ogg', 'm4a'].includes(extension)) fileType = 'AUDIO';
  else if (['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(extension)) fileType = 'IMAGE';
  else if (['doc', 'docx'].includes(extension)) fileType = 'DOC';
  else if (['xls', 'xlsx'].includes(extension)) fileType = 'XLS';

  const fileKey = `rooms/${sanitizedRoom}/${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${extension}`;

  try {
    const { data, error } = await portalClient.storage
      .from('room-materials')
      .upload(fileKey, file);

    if (error) {
      console.warn('Room material upload failed, using Base64 fallback:', error);
      const base64 = await fileToBase64(file);
      return { url: base64, key: fileKey, isBase64: true, fileName: file.name, fileType };
    }

    if (data?.url) {
      return { url: data.url, key: data.key || fileKey, isBase64: false, fileName: file.name, fileType };
    }

    const baseUrl = import.meta.env.VITE_STAGING_INSFORGE_URL || 'https://67zrw32e-hmi.eu-central.insforge.app';
    const constructedUrl = `${baseUrl}/api/storage/buckets/room-materials/objects/${encodeURIComponent(fileKey)}`;
    return { url: constructedUrl, key: fileKey, isBase64: false, fileName: file.name, fileType };
  } catch (err) {
    console.warn('Room material upload exception, using Base64 fallback:', err);
    const base64 = await fileToBase64(file);
    return { url: base64, key: fileKey, isBase64: true, fileName: file.name, fileType };
  }
}
