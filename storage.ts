// Local-disk document storage.
//
// المشروع أصلاً كان يرفع المستندات عبر بروكسي تخزين خاص بمنصة "Manus"
// (BUILT_IN_FORGE_API_URL / BUILT_IN_FORGE_API_KEY) وهو غير متاح خارج تلك
// المنصة. تم استبداله بتخزين محلي على القرص حتى يعمل رفع المستندات بشكل
// مستقل عند الاستضافة على أي خدمة أخرى (مثل Railway). على Railway يجب ربط
// Volume بالمسار المحدد في UPLOADS_DIR حتى لا تُفقد الملفات عند إعادة النشر.
//
// ملاحظة أمنية: الملفات تُخدَّم عبر مسار /uploads بدون تحقق دخول (نفس مستوى
// الحماية تقريباً الذي كان متوفراً أصلاً عبر رابط تخزين عام)، وتعتمد فقط على
// صعوبة تخمين مفتاح الملف العشوائي (nanoid). لتقييد الوصول أكثر مستقبلاً
// يمكن تحويل هذا المسار إلى راوت Express محمي بجلسة تسجيل الدخول.

import fs from "node:fs";
import path from "node:path";

export const UPLOADS_DIR = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : path.resolve(process.cwd(), "uploads");

function normalizeKey(relKey: string): string {
  return relKey.replace(/^\/+/, "");
}

function toBuffer(data: Buffer | Uint8Array | string): Buffer {
  if (typeof data === "string") return Buffer.from(data);
  return Buffer.from(data);
}

export async function storagePut(
  relKey: string,
  data: Buffer | Uint8Array | string,
  _contentType = "application/octet-stream"
): Promise<{ key: string; url: string }> {
  const key = normalizeKey(relKey);
  const filePath = path.join(UPLOADS_DIR, key);

  await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
  await fs.promises.writeFile(filePath, toBuffer(data));

  return { key, url: `/uploads/${key}` };
}

export async function storageGet(
  relKey: string
): Promise<{ key: string; url: string }> {
  const key = normalizeKey(relKey);
  return { key, url: `/uploads/${key}` };
}
