const en = {
  "guard.title": "Contract Guard",
  "guard.description":
    "Put the contract in front of a running API. Export a reverse proxy that checks every request and response against the document, and first try the same rules on recorded traffic here to see what it would block.",
  "guard.analyze": "Build policy from document",
  "guard.summary": "{count} operations will be checked.",
  "guard.gap.external-ref":
    "External references are not checked. Bundle the document first.",
  "guard.gap.schema-limit":
    "Some schemas are too deep or large and are only partly checked.",
  "guard.gap.operation-limit":
    "Only the first {count} operations are checked; the rest are treated as undocumented.",
  "guard.replay": "Try on recorded traffic",
  "guard.har": "HAR recording (JSON)",
  "guard.file": "Import HAR file",
  "guard.host": "Only this host (empty for all)",
  "guard.run": "Check traffic",
  "guard.privacy": "The recording stays in this tab. Results name fields, never their values.",
  "guard.result":
    "{checked} requests checked, {skipped} skipped. Enforce mode would block {blocked}.",
  "guard.clean": "No violations found.",
  "guard.truncated": "Only the first {count} entries were checked.",
  "guard.findings": "Findings",
  "guard.phase.request": "request",
  "guard.phase.response": "response",
  "guard.severity.error": "blocks",
  "guard.severity.warning": "warning",
  "guard.times": "× {count}",
  "guard.unused": "Operations with no recorded traffic ({count})",
  "guard.export": "Export proxy",
  "guard.upstream": "Upstream API origin",
  "guard.download": "Download proxy",
  "guard.exportNote":
    "Run with Node 20 or newer. It starts in report mode on 127.0.0.1:8787 and changes nothing; set GUARD_MODE=enforce to block.",
  "guard.command": "Start command",
  "guard.downloaded": "Download started.",
  "guard.error.source":
    "The editor does not hold a readable OpenAPI or Swagger document (2 MiB at most).",
  "guard.error.empty": "The document has no operations to check.",
  "guard.error.format": "This is not a HAR recording.",
  "guard.error.limit": "The recording is larger than 10 MiB.",
  "guard.error.read": "Could not read the file.",
  "guard.error.upstream": "Enter an absolute HTTP or HTTPS URL.",
  "guard.error.download": "Could not download. Try again.",
};

const ru: Record<keyof typeof en, string> = {
  "guard.title": "Страж контракта",
  "guard.description":
    "Поставьте контракт перед работающим API. Экспортируйте обратный прокси, который проверяет каждый запрос и ответ по документу, а сначала испытайте те же правила здесь на записанном трафике и посмотрите, что он заблокирует.",
  "guard.analyze": "Построить политику из документа",
  "guard.summary": "Будет проверяться операций: {count}.",
  "guard.gap.external-ref":
    "Внешние ссылки не проверяются. Сначала соберите документ в один.",
  "guard.gap.schema-limit":
    "Некоторые схемы слишком глубокие или большие и проверяются не полностью.",
  "guard.gap.operation-limit":
    "Проверяются только первые {count} операций, остальные считаются не описанными.",
  "guard.replay": "Проверить на записанном трафике",
  "guard.har": "Запись HAR (JSON)",
  "guard.file": "Импортировать HAR-файл",
  "guard.host": "Только этот хост (пусто — все)",
  "guard.run": "Проверить трафик",
  "guard.privacy": "Запись остаётся в этой вкладке. В результатах названы поля, но не их значения.",
  "guard.result":
    "Проверено запросов: {checked}, пропущено: {skipped}. В режиме блокировки будет отклонено: {blocked}.",
  "guard.clean": "Нарушений не найдено.",
  "guard.truncated": "Проверены только первые {count} записей.",
  "guard.findings": "Находки",
  "guard.phase.request": "запрос",
  "guard.phase.response": "ответ",
  "guard.severity.error": "блокирует",
  "guard.severity.warning": "предупреждение",
  "guard.times": "× {count}",
  "guard.unused": "Операции без записанного трафика ({count})",
  "guard.export": "Экспорт прокси",
  "guard.upstream": "Адрес вышестоящего API",
  "guard.download": "Скачать прокси",
  "guard.exportNote":
    "Запускается на Node 20 или новее. Стартует в режиме отчёта на 127.0.0.1:8787 и ничего не меняет; для блокировки задайте GUARD_MODE=enforce.",
  "guard.command": "Команда запуска",
  "guard.downloaded": "Скачивание началось.",
  "guard.error.source":
    "В редакторе нет читаемого документа OpenAPI или Swagger (не более 2 МиБ).",
  "guard.error.empty": "В документе нет операций для проверки.",
  "guard.error.format": "Это не запись HAR.",
  "guard.error.limit": "Запись больше 10 МиБ.",
  "guard.error.read": "Не удалось прочитать файл.",
  "guard.error.upstream": "Введите абсолютный URL с HTTP или HTTPS.",
  "guard.error.download": "Не удалось скачать. Попробуйте ещё раз.",
};

export const guardTranslations = { en, ru };
