import { isAllowedImageMime } from '../../supabase/functions/_shared/validation';

const rasterExtensions: Record<string, string> = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp',
  'image/avif': 'avif', 'image/gif': 'gif', 'image/bmp': 'bmp',
  'image/heic': 'heic', 'image/heif': 'heif', 'image/tiff': 'tiff',
};

export const rasterAccept = Object.keys(rasterExtensions).filter(isAllowedImageMime).join(',');

export function imageExtension(type: string) {
  return isAllowedImageMime(type) ? rasterExtensions[type] : undefined;
}
