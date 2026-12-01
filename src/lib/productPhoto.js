/** Convert a local photo to a bounded JPEG thumbnail without uploading the original. @param {File} file */
export async function makeProductPhoto(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    throw new Error('Choisissez une image JPG, PNG ou WebP.');
  if (file.size > 10 * 1024 * 1024) throw new Error('La photo doit peser au maximum 10 Mo.');
  const image = new Image();
  const url = URL.createObjectURL(file);
  try {
    image.src = url;
    try {
      await image.decode();
    } catch {
      throw new Error('Cette image est illisible. Choisissez un autre fichier.');
    }
    const canvas = document.createElement('canvas');
    for (const limit of [480, 320, 200]) {
      const ratio = Math.min(1, limit / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Impossible de préparer la photo sur cet appareil.');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      const photo = canvas.toDataURL('image/jpeg', 0.78);
      if (photo.startsWith('data:image/jpeg;base64,') && photo.length <= 98304) return photo;
    }
    throw new Error('Impossible de réduire la photo. Choisissez une image plus petite.');
  } finally {
    URL.revokeObjectURL(url);
  }
}
