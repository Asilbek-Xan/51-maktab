export type FieldType = 'text' | 'textarea' | 'number' | 'checkbox' | 'select' | 'image' | 'date' | 'datetime-local' | 'email';

export interface Field {
  name: string; label: string; type: FieldType;
  options?: { value: string; label: string }[];
  required?: boolean; hint?: string;
  min?: number; max?: number; // number uchun
  /** select variantlari boshqa bo'limdan olinadi (masalan, ustozlar ro'yxati) */
  relation?: { endpoint: string; labelField: string };
  /** majburiy bo'lmagan select'dagi bo'sh variant matni */
  emptyLabel?: string;
  /** rasm: majburiy emas, lekin qo'yilmasa eslatma chiqadi (qiymat — eslatma matni) */
  recommendText?: string;
}

const opts = (list: string[]) => list.map((v) => ({ value: v, label: v }));

/** Lavozimlar (qiymatlar bazadagi mavjud yozuvlar bilan bir xil) */
const POSITION_OPTIONS = opts([
  'Maktab direktori',
  "Direktor o'rinbosari (o'quv ishlari)",
  "Direktor o'rinbosari (tarbiya)",
  "Fan o'qituvchisi",
  "Boshlang'ich sinf o'qituvchisi",
  'Maktab psixologi',
  'Logoped',
  'Kutubxonachi',
  'Pedagog-tashkilotchi',
  "Chaqiriqqacha harbiy ta'lim rahbari",
]);

const SUBJECT_OPTIONS = opts([
  'Ona tili va adabiyot', 'Matematika', 'Fizika', 'Kimyo', 'Biologiya', 'Geografiya', 'Astronomiya',
  'Tarix', 'Huquq asoslari', 'Informatika', 'Ingliz tili', 'Rus tili', 'Nemis tili',
  "Boshlang'ich ta'lim", 'Texnologiya', 'Chizmachilik', "Tasviriy san'at", 'Musiqa', 'Jismoniy tarbiya',
  "Chaqiriqqacha harbiy ta'lim", 'Psixologiya', 'Logopediya', 'Kutubxona ishi',
]);

/** Sinflar: 1-A … 11-G */
const GRADE_OPTIONS = Array.from({ length: 11 }, (_, i) => i + 1).flatMap((n) =>
  ['A', 'B', 'V', 'G', 'D'].map((l) => ({ value: `${n}-${l}`, label: `${n}-${l} sinf` })));
export interface Resource {
  key: string; title: string; single: string; endpoint: string;
  columns: { name: string; label: string; kind?: 'image' | 'bool' | 'date' }[];
  fields: Field[];
  readOnly?: boolean;       // faqat ko'rish va o'chirish (murojaatlar)
  singleton?: boolean;      // bitta yozuv (maktab ma'lumoti)
  titleField: string;
  /**
   * Django'dagi "saytda ko'rsatish" maydoni. Backend yangi yozuvni sukut bo'yicha yashirin (false) saqlaydi,
   * shuning uchun formada doim chiqadi va yangi yozuvda yoqilgan turadi. Ro'yxat bo'sh bo'lsa ham ishlaydi.
   */
  visibilityField?: string;
}

export const RESOURCES: Resource[] = [
  {
    key: 'news', visibilityField: 'is_published', title: 'Yangiliklar va e’lonlar', single: 'yangilik', endpoint: 'news', titleField: 'title',
    columns: [{ name: 'image', label: 'Rasm', kind: 'image' }, { name: 'title', label: 'Sarlavha' }, { name: 'kind_label', label: 'Turi' }, { name: 'is_pinned', label: 'Muhim', kind: 'bool' }, { name: 'published_at', label: 'Sana', kind: 'date' }],
    fields: [
      { name: 'title', label: 'Sarlavha', type: 'text', required: true },
      { name: 'kind', label: 'Turi', type: 'select', required: true, options: [{ value: 'yangilik', label: 'Yangilik' }, { value: 'elon', label: 'E’lon' }] },
      { name: 'summary', label: 'Qisqa mazmuni', type: 'textarea' },
      { name: 'content', label: 'To‘liq matn', type: 'textarea', required: true },
      { name: 'image', label: 'Rasm', type: 'image' },
      { name: 'is_pinned', label: 'Muhim (tepada turadi)', type: 'checkbox' },
    ],
  },
  {
    key: 'teachers', visibilityField: 'is_active', title: 'Rahbariyat va xodimlar', single: 'xodim', endpoint: 'teachers', titleField: 'full_name',
    columns: [{ name: 'photo', label: 'Rasm', kind: 'image' }, { name: 'full_name', label: 'F.I.Sh.' }, { name: 'position', label: 'Lavozim' }, { name: 'subject', label: 'Fan' }, { name: 'category_label', label: 'Toifa' }],
    fields: [
      { name: 'full_name', label: 'F.I.Sh.', type: 'text', required: true },
      { name: 'position', label: 'Lavozimi', type: 'select', required: true, options: POSITION_OPTIONS },
      // Django "fan"ni bo'sh qabul qilmaydi, shuning uchun "Dars bermaydi" alohida qiymat sifatida saqlanadi
      { name: 'subject', label: 'Fani', type: 'select', required: true, options: [{ value: 'Dars bermaydi', label: 'Dars bermaydi' }, ...SUBJECT_OPTIONS], hint: 'Direktor yoki boshqa xodim dars bermasa, “Dars bermaydi”ni tanlang' },
      { name: 'category', label: 'Toifa', type: 'select', required: true, hint: '“Rahbariyat” sahifasida xodimlar shu toifa bo‘yicha guruhlanadi', options: [
        { value: 'oliy', label: 'Oliy toifa' },
        { value: 'birinchi', label: 'Birinchi toifa' },
        { value: 'ikkinchi', label: 'Ikkinchi toifa' },
        { value: 'mutaxassis', label: 'Mutaxassis' },
      ] },
      { name: 'experience_years', label: 'Tajriba (yil)', type: 'number', min: 0, max: 70 },
      { name: 'photo', label: 'Rasm', type: 'image', hint: 'Ixtiyoriy. Qo‘yilmasa saytda ism-familiyaning bosh harflari ko‘rinadi', recommendText: 'Rasm qo‘yilmagan — saytda bosh harflar ko‘rinadi. Keyin tahrirlab qo‘shishingiz mumkin.' },
      { name: 'bio', label: 'Qisqacha ma’lumot', type: 'textarea', hint: '“Rahbariyat” sahifasida xodim kartochkasida ko‘rinadi' },
    ],
  },
  {
    key: 'achievements', visibilityField: 'is_published', title: 'Yutuqlar', single: 'yutuq', endpoint: 'achievements', titleField: 'title',
    columns: [{ name: 'image', label: 'Rasm', kind: 'image' }, { name: 'title', label: 'Yutuq' }, { name: 'student_name', label: 'O‘quvchi' }, { name: 'grade', label: 'Sinf' }, { name: 'level_label', label: 'Daraja' }, { name: 'place', label: 'O‘rin' }, { name: 'date', label: 'Sana', kind: 'date' }],
    fields: [
      { name: 'title', label: 'Yutuq nomi', type: 'text', required: true },
      { name: 'student_name', label: 'O‘quvchi', type: 'text', required: true },
      { name: 'grade', label: 'Sinf', type: 'select', options: GRADE_OPTIONS },
      { name: 'teacher', label: 'Ustoz (rahbar)', type: 'select', relation: { endpoint: 'teachers', labelField: 'full_name' }, hint: 'Ro‘yxat “Xodimlar” bo‘limidan olinadi' },
      { name: 'level', label: 'Daraja', type: 'select', required: true, options: [
        { value: 'maktab', label: 'Maktab' },
        { value: 'tuman', label: 'Tuman' },
        { value: 'viloyat', label: 'Viloyat' },
        { value: 'respublika', label: 'Respublika' },
        { value: 'xalqaro', label: 'Xalqaro' },
      ] },
      { name: 'place', label: 'O‘rin', type: 'number', min: 1, max: 100 },
      { name: 'date', label: 'Sana', type: 'date', required: true },
      { name: 'image', label: 'Rasm', type: 'image', hint: 'Saytdagi “Yutuqlar” sahifasida kartochka rasmi bo‘ladi' },
      { name: 'description', label: 'Izoh', type: 'textarea' },
    ],
  },
  {
    key: 'banners', visibilityField: 'is_active', title: 'Bosh sahifa bannerlari', single: 'banner', endpoint: 'banners', titleField: 'title',
    columns: [{ name: 'image', label: 'Rasm', kind: 'image' }, { name: 'title', label: 'Sarlavha' }, { name: 'subtitle', label: 'Matn' }],
    fields: [
      { name: 'title', label: 'Sarlavha', type: 'text', required: true },
      { name: 'subtitle', label: 'Matn', type: 'textarea' },
      { name: 'image', label: 'Rasm', type: 'image', required: true },
      { name: 'button_text', label: 'Tugma matni', type: 'text' },
      { name: 'link_url', label: 'Tugma havolasi', type: 'text', hint: 'Sayt ichidagi sahifa: /aloqa, /yangiliklar, /yutuqlar … yoki to‘liq manzil https://…' },
    ],
  },
  {
    key: 'messages', title: 'Murojaatlar', single: 'murojaat', endpoint: 'messages', titleField: 'name', readOnly: true,
    columns: [{ name: 'name', label: 'Kimdan' }, { name: 'phone', label: 'Telefon' }, { name: 'message', label: 'Matn' }, { name: 'created_at', label: 'Sana', kind: 'date' }],
    fields: [
      { name: 'name', label: 'Ism', type: 'text' }, { name: 'phone', label: 'Telefon', type: 'text' },
      { name: 'email', label: 'Email', type: 'email' }, { name: 'message', label: 'Matn', type: 'textarea' },
    ],
  },
  {
    key: 'school', title: 'Maktab ma’lumotlari', single: 'ma’lumot', endpoint: 'school', titleField: 'name', singleton: true,
    columns: [],
    fields: [
      { name: 'name', label: 'To‘liq nomi', type: 'text', required: true },
      { name: 'short_name', label: 'Qisqa nomi', type: 'text' },
      { name: 'district', label: 'Tuman / viloyat', type: 'text' },
      { name: 'logo', label: 'Logotip', type: 'image', hint: 'Saytning yuqori chap qismida ko‘rinadi' },
      { name: 'tagline', label: 'Shior', type: 'text' },
      { name: 'welcome_text', label: 'Bosh sahifa sarlavhasi', type: 'text', hint: 'Bosh sahifada maktab nomi ustida kichik qator bo‘lib chiqadi (masalan, “Xush kelibsiz!”)' },
      { name: 'intro_text', label: 'Bosh sahifa qisqa matni', type: 'textarea' },
      { name: 'description', label: 'Maktab haqida', type: 'textarea' },
      { name: 'history', label: 'Tarix', type: 'textarea' },
      { name: 'director_name', label: 'Direktor F.I.Sh.', type: 'text' },
      { name: 'director_photo', label: 'Direktor rasmi', type: 'image' },
      { name: 'director_message', label: 'Direktor murojaati', type: 'textarea' },
      { name: 'address', label: 'Manzil', type: 'text' },
      { name: 'phone', label: 'Telefon', type: 'text' },
      { name: 'email', label: 'Email', type: 'email' },
      { name: 'working_hours', label: 'Qabul vaqti', type: 'text' },
      { name: 'telegram', label: 'Telegram havolasi', type: 'text' },
      { name: 'instagram', label: 'Instagram havolasi', type: 'text' },
      { name: 'facebook', label: 'Facebook havolasi', type: 'text' },
      { name: 'youtube', label: 'YouTube havolasi', type: 'text' },
    ],
  },
];

export const getResource = (key: string) => RESOURCES.find((r) => r.key === key);
export const COOKIE = 'panel_token';
