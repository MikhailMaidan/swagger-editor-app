const en = {
  "console.title": "Admin Console Builder",
  "console.description":
    "Turn the API into a ready-to-use back office for people who do not write requests: record tables, detail views and forms generated from the schemas, in one downloadable page.",
  "console.build": "Read document",
  "console.invalid":
    "The document could not be read. Fix the syntax and retry.",
  "console.empty": "The document has no operations the console can use.",
  "console.resources": "Resources",
  "console.actions": "{count} other operations become action forms.",
  "console.skipped": "Not included (unsupported request body): {operations}",
  "console.baseUrl": "API base URL",
  "console.badUrl": "Enter an absolute http or https URL.",
  "console.readOnly": "Read only (leave out creating, editing and deleting)",
  "console.download": "Download console (HTML)",
  "console.downloadServer": "Download with local proxy (Node)",
  "console.help":
    "The HTML file calls the API straight from the browser, so the API must allow it with CORS. If it does not, run the proxy version: node admin-console.mjs. Credentials are typed into the console and are never saved.",
} as const;

const ru: Record<keyof typeof en, string> = {
  "console.title": "Конструктор админ-панели",
  "console.description":
    "Превращает API в готовую панель управления для тех, кто не пишет запросы: таблицы записей, карточки и формы по схемам — в одной скачиваемой странице.",
  "console.build": "Прочитать документ",
  "console.invalid":
    "Не удалось прочитать документ. Исправьте синтаксис и повторите.",
  "console.empty": "В документе нет операций, пригодных для панели.",
  "console.resources": "Ресурсы",
  "console.actions": "Прочих операций в виде форм действий: {count}.",
  "console.skipped":
    "Не включены (неподдерживаемое тело запроса): {operations}",
  "console.baseUrl": "Базовый URL API",
  "console.badUrl": "Укажите абсолютный http- или https-адрес.",
  "console.readOnly":
    "Только чтение (без создания, изменения и удаления записей)",
  "console.download": "Скачать панель (HTML)",
  "console.downloadServer": "Скачать с локальным прокси (Node)",
  "console.help":
    "HTML-файл обращается к API прямо из браузера, поэтому API должен разрешать это через CORS. Если нет — запустите версию с прокси: node admin-console.mjs. Учётные данные вводятся в панели и нигде не сохраняются.",
};

export const consoleTranslations = { en, ru };
