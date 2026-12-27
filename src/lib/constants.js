/** Встроенные типы документов. Порядок здесь задаёт порядок групп на экране. */
export const DOC_TYPES = [
  { id: 'passport', label: 'Паспорт' },
  { id: 'birth', label: 'Свидетельство о рождении' },
  { id: 'marriage', label: 'Свидетельство о браке' },
  { id: 'diploma', label: 'Диплом' },
  { id: 'objectivka', label: 'Объективка' },
  { id: 'inn', label: 'ИНН' },
  { id: 'military', label: 'Военный билет' },
  { id: 'medical', label: 'Медицинская справка' },
  { id: 'ecp', label: 'Электронный ключ (ЭЦП)' },
  { id: 'card', label: 'Пластиковая карта' },
  { id: 'company', label: 'Реквизиты фирмы' },
  { id: 'other', label: 'Другое' },
];

export const FALLBACK_TYPE = 'other';

/** Виды страниц: картинка открывается с зумом, остальное — во внешнем приложении. */
export const PAGE_KINDS = { IMAGE: 'image', PDF: 'pdf', DOC: 'doc' };
