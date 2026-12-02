export type CompressOptions = {
  /** Cạnh dài tối đa (px). Ảnh nhỏ hơn không bị phóng to. */
  maxEdge: number;
  /** Chất lượng WebP 0–1. Mặc định 0.82. */
  quality?: number;
};

export const IMAGE_PRESETS = {
  cover: { maxEdge: 1600 }, // ảnh bìa tin, banner hoạt động, ảnh hoạt động
  card: { maxEdge: 1200 }, // ảnh giảng viên, thumbnail khóa học/lớp
  logo: { maxEdge: 600 }, // logo đối tác, logo quyền lợi
} as const;

/** Kích thước đích: giữ tỉ lệ, cạnh dài không quá maxEdge, không phóng to. */
export function fitWithin(
  w: number,
  h: number,
  maxEdge: number,
): { width: number; height: number } {
  if (w <= 0 || h <= 0 || maxEdge <= 0) return { width: 1, height: 1 };
  const longEdge = Math.max(w, h);
  if (longEdge <= maxEdge) {
    return { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) };
  }
  const scale = maxEdge / longEdge;
  return {
    width: Math.max(1, Math.round(w * scale)),
    height: Math.max(1, Math.round(h * scale)),
  };
}

/**
 * Nén ảnh ở trình duyệt thành WebP. Trả về File mới (tên đổi đuôi .webp, type "image/webp").
 * Trả lại file gốc khi không chạy trong trình duyệt, file là SVG/GIF, không giải mã được,
 * hoặc kết quả không nhỏ hơn file gốc.
 */
export async function compressImage(file: File, opts: CompressOptions): Promise<File> {
  if (typeof document === "undefined" || typeof createImageBitmap === "undefined") {
    return file;
  }
  if (file.type === "image/svg+xml" || file.type === "image/gif") {
    return file;
  }

  let bitmap: ImageBitmap | null = null;
  try {
    try {
      bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
      bitmap = await createImageBitmap(file);
    }
    const { width, height } = fitWithin(bitmap.width, bitmap.height, opts.maxEdge);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", opts.quality ?? 0.82),
    );
    if (!blob || blob.size >= file.size) return file;

    const name = `${file.name.replace(/\.[^.]+$/, "")}.webp`;
    return new File([blob], name, { type: "image/webp", lastModified: file.lastModified });
  } catch {
    return file;
  } finally {
    bitmap?.close();
  }
}
