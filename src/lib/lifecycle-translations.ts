const en = {
  "lifecycle.title": "API Lifecycle",
  "lifecycle.description":
    "See who really uses the API and retire operations safely. Load server access logs to map traffic onto the document, find undocumented and unused endpoints, and plan a deprecation with standard headers, a spec patch and a notice to affected clients.",
  "lifecycle.privacy":
    "Logs stay in this tab. Query strings are discarded and IP addresses are masked.",
  "lifecycle.file": "Import log file",
  "lifecycle.log": "Access log (Nginx or Apache format, or JSON lines)",
  "lifecycle.analyze": "Analyze traffic",
  "lifecycle.summary":
    "{requests} requests over {days} days ({from} to {to}). {unreadable} lines were not understood.",
  "lifecycle.truncated": "Only the first {count} lines were read.",
  "lifecycle.short":
    "Under 30 days of traffic: monthly jobs may be missing from this picture.",
  "lifecycle.operations": "Operations",
  "lifecycle.row":
    "{count} requests, {clients} clients, {client} client errors, {server} server errors",
  "lifecycle.latency": "p50 {p50} ms, p95 {p95} ms",
  "lifecycle.trend": "trend {trend}%",
  "lifecycle.deprecated": "deprecated",
  "lifecycle.status.unused": "no traffic",
  "lifecycle.status.quiet": "quiet for over a week",
  "lifecycle.status.in-use": "in use",
  "lifecycle.plan": "Plan sunset for {operation}",
  "lifecycle.planAction": "Plan sunset",
  "lifecycle.shadow": "Undocumented endpoints ({count})",
  "lifecycle.noise":
    "{count} undocumented requests ended in 404 and are not listed.",
  "lifecycle.deprecationDate": "Deprecation date",
  "lifecycle.sunsetDate": "Removal date",
  "lifecycle.successor": "Replacement URL or path (optional)",
  "lifecycle.docs": "Migration guide URL (optional)",
  "lifecycle.headers": "Headers to send",
  "lifecycle.brownouts": "Suggested brownouts",
  "lifecycle.brownout": "{date} for {hours} h",
  "lifecycle.clients": "Clients to notify: {count}",
  "lifecycle.apply": "Apply to editor",
  "lifecycle.downloadOverlay": "Download overlay",
  "lifecycle.downloadNotice": "Download notice",
  "lifecycle.downloadClients": "Download clients (CSV)",
  "lifecycle.applied": "The document now marks the operation as deprecated.",
  "lifecycle.downloaded": "Download started.",
  "lifecycle.error.source":
    "The editor does not hold a readable OpenAPI or Swagger document (2 MiB at most).",
  "lifecycle.error.empty": "No log lines were understood.",
  "lifecycle.error.limit": "The log is larger than 20 MiB.",
  "lifecycle.error.read": "Could not read the file.",
  "lifecycle.error.date": "Enter both dates.",
  "lifecycle.error.order":
    "The removal date cannot be before the deprecation date.",
  "lifecycle.error.link":
    "Links must be HTTP URLs or paths starting with /, without spaces or quotes.",
  "lifecycle.error.reference":
    "The operation is not written directly under paths (it may be referenced), so it cannot be patched.",
  "lifecycle.error.apply": "Could not apply the change to this document.",
  "lifecycle.error.download": "Could not download. Try again.",
};

const ru: Record<keyof typeof en, string> = {
  "lifecycle.title": "Жизненный цикл API",
  "lifecycle.description":
    "Узнайте, кто на самом деле пользуется API, и безопасно выводите операции из эксплуатации. Загрузите логи доступа, чтобы сопоставить трафик с документом, найти неописанные и неиспользуемые эндпоинты и спланировать отключение: стандартные заголовки, патч спецификации и уведомление клиентам.",
  "lifecycle.privacy":
    "Логи остаются в этой вкладке. Строки запроса отбрасываются, IP-адреса маскируются.",
  "lifecycle.file": "Импортировать файл лога",
  "lifecycle.log": "Лог доступа (формат Nginx или Apache либо JSON-строки)",
  "lifecycle.analyze": "Проанализировать трафик",
  "lifecycle.summary":
    "Запросов: {requests}, дней: {days} ({from} — {to}). Не разобрано строк: {unreadable}.",
  "lifecycle.truncated": "Прочитаны только первые {count} строк.",
  "lifecycle.short":
    "Трафика меньше чем за 30 дней: ежемесячные задачи могут не попасть в картину.",
  "lifecycle.operations": "Операции",
  "lifecycle.row":
    "запросов: {count}, клиентов: {clients}, ошибок клиента: {client}, ошибок сервера: {server}",
  "lifecycle.latency": "p50 {p50} мс, p95 {p95} мс",
  "lifecycle.trend": "тренд {trend}%",
  "lifecycle.deprecated": "устарела",
  "lifecycle.status.unused": "нет трафика",
  "lifecycle.status.quiet": "тихо больше недели",
  "lifecycle.status.in-use": "используется",
  "lifecycle.plan": "План отключения {operation}",
  "lifecycle.planAction": "Спланировать отключение",
  "lifecycle.shadow": "Неописанные эндпоинты ({count})",
  "lifecycle.noise":
    "Неописанных запросов с ответом 404: {count}; они не перечислены.",
  "lifecycle.deprecationDate": "Дата объявления устаревшей",
  "lifecycle.sunsetDate": "Дата удаления",
  "lifecycle.successor": "URL или путь замены (необязательно)",
  "lifecycle.docs": "URL руководства по миграции (необязательно)",
  "lifecycle.headers": "Отправляемые заголовки",
  "lifecycle.brownouts": "Предлагаемые пробные отключения",
  "lifecycle.brownout": "{date} на {hours} ч",
  "lifecycle.clients": "Клиентов для уведомления: {count}",
  "lifecycle.apply": "Применить в редакторе",
  "lifecycle.downloadOverlay": "Скачать overlay",
  "lifecycle.downloadNotice": "Скачать уведомление",
  "lifecycle.downloadClients": "Скачать клиентов (CSV)",
  "lifecycle.applied": "Операция помечена в документе как устаревшая.",
  "lifecycle.downloaded": "Скачивание началось.",
  "lifecycle.error.source":
    "В редакторе нет читаемого документа OpenAPI или Swagger (не более 2 МиБ).",
  "lifecycle.error.empty": "Ни одна строка лога не разобрана.",
  "lifecycle.error.limit": "Лог больше 20 МиБ.",
  "lifecycle.error.read": "Не удалось прочитать файл.",
  "lifecycle.error.date": "Укажите обе даты.",
  "lifecycle.error.order":
    "Дата удаления не может быть раньше даты объявления.",
  "lifecycle.error.link":
    "Ссылки должны быть HTTP URL или путями с /, без пробелов и кавычек.",
  "lifecycle.error.reference":
    "Операция не описана прямо в paths (возможно, по ссылке), поэтому изменить её нельзя.",
  "lifecycle.error.apply": "Не удалось применить изменение к документу.",
  "lifecycle.error.download": "Не удалось скачать. Попробуйте ещё раз.",
};

export const lifecycleTranslations = { en, ru };
