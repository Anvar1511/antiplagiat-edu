import { supabase } from "@/integrations/supabase/client";

// certificates bucket yopiq (XAV-04). Endi fayl havolasi ikki yo'l bilan olinadi:
//
//  • EGASI (tizimga kirgan) — mijozdan to'g'ridan-to'g'ri createSignedUrl().
//    RLS siyosati faqat o'z papkasiga ruxsat beradi, shuning uchun bu xavfsiz.
//
//  • ANONIM (QR-tasdiqlash sahifasi) — 'sign-document' edge funksiyasi orqali.
//    U faqat check_history da haqiqatan mavjud ID uchun havola qaytaradi.
//
// Avvalgi getPublicUrl() ishlatilmaydi: u bucket ochiq bo'lganida ishlagan va
// aynan shu ochiqlik barcha foydalanuvchilar hisobotini oshkor qilgan edi.

const BUCKET = "certificates";
const TTL_SECONDS = 60 * 10; // 10 daqiqa

/** Saqlangan qiymatni storage yo'liga keltiradi (eski qatorlarda to'liq URL bo'lishi mumkin). */
export const toStoragePath = (value: string): string => {
  if (!value.startsWith("http")) return value;
  const marker = `/${BUCKET}/`;
  const i = value.indexOf(marker);
  return i >= 0 ? value.slice(i + marker.length) : value;
};

/**
 * Egasi uchun imzolangan havola. Faqat tizimga kirgan foydalanuvchi
 * O'Z papkasidagi faylga havola ola oladi (RLS shuni ta'minlaydi).
 * Fayl yo'q bo'lsa yoki ruxsat bo'lmasa — null.
 */
export const signOwnDocument = async (pathOrUrl: string): Promise<string | null> => {
  if (!pathOrUrl) return null;
  const path = toStoragePath(pathOrUrl);
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(path, TTL_SECONDS);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
};

/**
 * Anonim (QR) tasdiqlash uchun havola — edge funksiya orqali.
 * kind: "certificate" — sertifikat PDF, "report" — batafsil hisobot PDF.
 */
export const signPublicDocument = async (
  id: string,
  kind: "certificate" | "report",
): Promise<string | null> => {
  const { data, error } = await supabase.functions.invoke("sign-document", {
    body: { id, kind },
  });
  if (error) return null;
  const url = (data as { url?: string } | null)?.url;
  return url || null;
};
