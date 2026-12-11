/** Языки интерфейса: русский, английский, узбекский латиница и кириллица. */
export const LANGS = [
  { id: 'ru', label: 'Русский' },
  { id: 'en', label: 'English' },
  { id: 'uz', label: 'Oʻzbekcha' },
  { id: 'uzc', label: 'Ўзбекча' },
];

export const STRINGS = {
  ru: {
    settings: 'Настройки', back: 'Назад', protection: 'Защита', changePin: 'Сменить PIN',
    fingerprint: 'Вход по отпечатку', noScreenshots: 'Запрет скриншотов',
    noScreenshotsHint: 'Документы не попадут в снимки экрана',
    backup: 'Резервная копия', exportZip: 'Экспорт всего в ZIP', importZip: 'Импорт из ZIP',
    language: 'Язык', about: 'О приложении', version: 'Версия',
    updateAvailable: 'Есть обновление', updateButton: 'Обновить', newVersion: 'Новая версия',
    upToDate: 'Установлена последняя версия', checkUpdate: 'Проверить обновления', checking: 'Проверяю…',
    pinChanged: 'PIN изменён.', hide: 'Скрыть', preparing: 'Готовлю архив…', restoring: 'Восстанавливаю…',
    diskUsed: 'Занято на диске', filesWord: '', copied: 'Скопировано ✓', checkFailed: 'Не удалось проверить. Проверьте интернет и попробуйте позже.', renameSection: 'Переименовать раздел', sectionName: 'Название раздела', sectionNameHint: 'Пустое поле вернёт прежнее название.', cancel: 'Отмена', save: 'Сохранить', sortHint: 'Удерживайте документ или заметку и перетащите, чтобы изменить порядок.', move: 'Переместить', moveTitle: 'Переместить документ', moveToPerson: 'Другому человеку', moveToSection: 'В другой раздел', movedTo: 'Документ перемещён', openFile: 'Открыть', openOther: 'Открыть другим приложением', openWithTitle: 'Чем открыть?', rememberChoice: 'Запомнить выбор', noApp: 'На телефоне нет приложения для такого файла.', openFailed: 'Не удалось открыть файл.', keyHint: 'Электронный ключ: нажмите «Отправить», чтобы передать или сохранить файл.',
  },
  en: {
    settings: 'Settings', back: 'Back', protection: 'Security', changePin: 'Change PIN',
    fingerprint: 'Fingerprint login', noScreenshots: 'Block screenshots',
    noScreenshotsHint: 'Documents will not appear in screenshots',
    backup: 'Backup', exportZip: 'Export everything to ZIP', importZip: 'Import from ZIP',
    language: 'Language', about: 'About', version: 'Version',
    updateAvailable: 'Update available', updateButton: 'Update', newVersion: 'New version',
    upToDate: 'You have the latest version', checkUpdate: 'Check for updates', checking: 'Checking…',
    pinChanged: 'PIN changed.', hide: 'Hide', preparing: 'Preparing archive…', restoring: 'Restoring…',
    diskUsed: 'Used on disk', filesWord: 'files', copied: 'Copied ✓', checkFailed: 'Could not check. Check your internet and try again later.', renameSection: 'Rename section', sectionName: 'Section name', sectionNameHint: 'Leave empty to restore the original name.', cancel: 'Cancel', save: 'Save', sortHint: 'Hold a document or a note and drag it to change the order.', move: 'Move', moveTitle: 'Move document', moveToPerson: 'To another person', moveToSection: 'To another section', movedTo: 'Document moved', openFile: 'Open', openOther: 'Open with another app', openWithTitle: 'Open with', rememberChoice: 'Remember my choice', noApp: 'No app on this phone can open this file.', openFailed: 'Could not open the file.', keyHint: 'Electronic key: tap Share to send or save the file.',
  },
  uz: {
    settings: 'Sozlamalar', back: 'Orqaga', protection: 'Himoya', changePin: 'PIN-kodni oʻzgartirish',
    fingerprint: 'Barmoq izi bilan kirish', noScreenshots: 'Skrinshotni taqiqlash',
    noScreenshotsHint: 'Hujjatlar ekran tasviriga tushmaydi',
    backup: 'Zaxira nusxa', exportZip: 'Hammasini ZIP ga eksport qilish', importZip: 'ZIP dan import qilish',
    language: 'Til', about: 'Ilova haqida', version: 'Versiya',
    updateAvailable: 'Yangilanish bor', updateButton: 'Yangilash', newVersion: 'Yangi versiya',
    upToDate: 'Oxirgi versiya oʻrnatilgan', checkUpdate: 'Yangilanishni tekshirish', checking: 'Tekshirilmoqda…',
    pinChanged: 'PIN-kod oʻzgartirildi.', hide: 'Yashirish', preparing: 'Arxiv tayyorlanmoqda…', restoring: 'Tiklanmoqda…',
    diskUsed: 'Diskda band', filesWord: 'fayl', copied: 'Nusxalandi ✓', checkFailed: 'Tekshirib boʻlmadi. Internetni tekshirib, keyinroq urinib koʻring.', renameSection: 'Boʻlim nomini oʻzgartirish', sectionName: 'Boʻlim nomi', sectionNameHint: 'Boʻsh qoldirilsa, avvalgi nom qaytadi.', cancel: 'Bekor qilish', save: 'Saqlash', sortHint: 'Tartibni oʻzgartirish uchun hujjat yoki eslatmani bosib turib suring.', move: 'Koʻchirish', moveTitle: 'Hujjatni koʻchirish', moveToPerson: 'Boshqa odamga', moveToSection: 'Boshqa boʻlimga', movedTo: 'Hujjat koʻchirildi', openFile: 'Ochish', openOther: 'Boshqa ilovada ochish', openWithTitle: 'Qaysi ilovada ochilsin?', rememberChoice: 'Tanlovni eslab qolish', noApp: 'Telefonda bunday faylni ochadigan ilova yoʻq.', openFailed: 'Faylni ochib boʻlmadi.', keyHint: 'Elektron kalit: faylni yuborish yoki saqlash uchun «Yuborish»ni bosing.',
  },
  uzc: {
    settings: 'Созламалар', back: 'Орқага', protection: 'Ҳимоя', changePin: 'PIN-кодни ўзгартириш',
    fingerprint: 'Бармоқ изи билан кириш', noScreenshots: 'Скриншотни тақиқлаш',
    noScreenshotsHint: 'Ҳужжатлар экран тасвирига тушмайди',
    backup: 'Заҳира нусха', exportZip: 'Ҳаммасини ZIP га экспорт қилиш', importZip: 'ZIP дан импорт қилиш',
    language: 'Тил', about: 'Илова ҳақида', version: 'Версия',
    updateAvailable: 'Янгиланиш бор', updateButton: 'Янгилаш', newVersion: 'Янги версия',
    upToDate: 'Охирги версия ўрнатилган', checkUpdate: 'Янгиланишни текшириш', checking: 'Текширилмоқда…',
    pinChanged: 'PIN-код ўзгартирилди.', hide: 'Яшириш', preparing: 'Архив тайёрланмоқда…', restoring: 'Тикланмоқда…',
    diskUsed: 'Дискда банд', filesWord: 'файл', copied: 'Нусхаланди ✓', checkFailed: 'Текшириб бўлмади. Интернетни текшириб, кейинроқ уриниб кўринг.', renameSection: 'Бўлим номини ўзгартириш', sectionName: 'Бўлим номи', sectionNameHint: 'Бўш қолдирилса, аввалги ном қайтади.', cancel: 'Бекор қилиш', save: 'Сақлаш', sortHint: 'Тартибни ўзгартириш учун ҳужжат ёки эслатмани босиб туриб суринг.', move: 'Кўчириш', moveTitle: 'Ҳужжатни кўчириш', moveToPerson: 'Бошқа одамга', moveToSection: 'Бошқа бўлимга', movedTo: 'Ҳужжат кўчирилди', openFile: 'Очиш', openOther: 'Бошқа иловада очиш', openWithTitle: 'Қайси иловада очилсин?', rememberChoice: 'Танловни эслаб қолиш', noApp: 'Телефонда бундай файлни очадиган илова йўқ.', openFailed: 'Файлни очиб бўлмади.', keyHint: 'Электрон калит: файлни юбориш ёки сақлаш учун «Юбориш»ни босинг.',
  },
};
