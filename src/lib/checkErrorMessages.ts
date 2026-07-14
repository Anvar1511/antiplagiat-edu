import type { Lang } from "@/i18n/translations";

// check-plagiarism edge funksiyasi qaytaradigan o'zbekcha xato xabarlarini
// ko'rsatish paytida ru/en ga o'giradi. Muhim: edge O'ZGARMAYDI (uz qaytaraveradi),
// shu bois mijozdagi status/regex tekshiruvlari (sessiya tugashi va h.k.) o'zbekcha
// matn ustida ishlayveradi; lokализация faqat toast ko'rsatishdan oldin qo'llanadi.
// Redeploy shart emas, eski/yangi mos keladi.

const MAP: Record<string, { ru: string; en: string }> = {
  "Avtorizatsiya talab qilinadi": {
    ru: "Требуется авторизация",
    en: "Authorization required",
  },
  "Foydalanuvchi aniqlanmadi": {
    ru: "Пользователь не определён",
    en: "User not identified",
  },
  "Topshiriq topilmadi. Havolani tekshiring.": {
    ru: "Задание не найдено. Проверьте ссылку.",
    en: "Assignment not found. Check the link.",
  },
  "Bu topshiriq yopilgan. Ustozingizga murojaat qiling.": {
    ru: "Это задание закрыто. Обратитесь к преподавателю.",
    en: "This assignment is closed. Contact your teacher.",
  },
  "Topshirish muddati tugagan.": {
    ru: "Срок сдачи истёк.",
    en: "The submission deadline has passed.",
  },
  "Ism-familiyangizni kiriting.": {
    ru: "Введите имя и фамилию.",
    en: "Enter your full name.",
  },
  "Matn kamida 100 belgidan iborat bo'lishi kerak": {
    ru: "Текст должен содержать не менее 100 символов",
    en: "The text must be at least 100 characters",
  },
  "Tekshirish jarayonida texnik xatolik yuz berdi. Krediting qaytarildi, qayta urinib ko'ring. Agar muammo davom etsa: @antiplagiat_supportbot": {
    ru: "Во время проверки произошла техническая ошибка. Кредит возвращён, попробуйте снова. Если проблема повторяется: @antiplagiat_supportbot",
    en: "A technical error occurred during the check. Your credit was refunded, please try again. If the problem persists: @antiplagiat_supportbot",
  },
};

// "Urinishlar soni tugagan (maksimal N ta)."
const reAttempts = /^Urinishlar soni tugagan \(maksimal (\d+) ta\)\.$/;

export const localizeCheckError = (msg: string | undefined, lang: Lang): string => {
  if (!msg) return "";
  if (lang === "uz") return msg;

  const hit = MAP[msg];
  if (hit) return hit[lang];

  const a = msg.match(reAttempts);
  if (a) {
    const n = a[1];
    return lang === "ru"
      ? `Попытки исчерпаны (максимум ${n}).`
      : `No attempts left (maximum ${n}).`;
  }

  // Noma'lum xabar — o'zbekcha holida qoldiramiz (xavfsiz zaxira)
  return msg;
};
