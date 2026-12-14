const en = {
  "mcp.title": "MCP Studio",
  "mcp.description":
    "Turn the API in the editor into Model Context Protocol tools, so an AI assistant can call it. Choose the operations, check what they cost in context, dry-run a call, and download a ready-to-run server. Everything is generated in this tab.",
  "mcp.analyze": "Analyze document",
  "mcp.baseUrl": "Base URL the server calls",
  "mcp.filter": "Filter tools",
  "mcp.selectReadOnly": "Select read-only",
  "mcp.selectAll": "Select all",
  "mcp.selectNone": "Select none",
  "mcp.tools": "Tools",
  "mcp.summary":
    "{selected} of {total} tools selected, about {tokens} tokens of context.",
  "mcp.manyTools":
    "More than {count} tools make it harder for a model to choose the right one. Select only what the task needs.",
  "mcp.truncated": "Only the first {count} operations were read.",
  "mcp.write": "writes",
  "mcp.read": "read-only",
  "mcp.tokens": "≈{count} tokens",
  "mcp.unusable":
    "Cannot be exported: the required request body is not supported.",
  "mcp.issue.no-description":
    "No summary or description: the model has to guess what it does.",
  "mcp.issue.no-operation-id":
    "No operationId: the tool name comes from the path.",
  "mcp.issue.external-ref":
    "An external reference was left open. Bundle the document first.",
  "mcp.issue.unsupported-body":
    "Only JSON and URL-encoded request bodies are supported.",
  "mcp.issue.unsupported-auth":
    "A security scheme cannot be sent by the server.",
  "mcp.issue.large-schema": "Large input schema: it uses a lot of context.",
  "mcp.issue.schema-limit":
    "The schema was too deep or large and was partly left open.",
  "mcp.dryRun": "Dry run",
  "mcp.dryRunTool": "Tool to try",
  "mcp.arguments": "Arguments (JSON)",
  "mcp.preview": "Show request",
  "mcp.schema": "Input schema",
  "mcp.request": "Request the server would send",
  "mcp.dryRunNote": "Nothing is sent. Credentials are shown as placeholders.",
  "mcp.invalidJson": "The arguments are not a JSON object.",
  "mcp.export": "Export",
  "mcp.downloadServer": "Download server",
  "mcp.downloadConfig": "Download client config",
  "mcp.copyConfig": "Copy client config",
  "mcp.exportNote":
    "Run with Node 20 or newer. Tools that write stay hidden until MCP_ALLOW_WRITES=true. Credentials are read from environment variables and are never stored in the file.",
  "mcp.variables": "Credential variables",
  "mcp.downloaded": "Download started.",
  "mcp.copied": "Client config copied.",
  "mcp.exportError": "Could not export. Try again.",
  "mcp.error.source":
    "The editor does not hold a readable OpenAPI or Swagger document (2 MiB at most).",
  "mcp.error.empty": "The document has no operations to turn into tools.",
  "mcp.error.baseUrl": "Enter an absolute HTTP or HTTPS base URL.",
};

const ru: Record<keyof typeof en, string> = {
  "mcp.title": "MCP-студия",
  "mcp.description":
    "Превратите API из редактора в инструменты Model Context Protocol, чтобы ИИ-ассистент мог его вызывать. Выберите операции, оцените расход контекста, выполните пробный вызов и скачайте готовый сервер. Всё генерируется в этой вкладке.",
  "mcp.analyze": "Проанализировать документ",
  "mcp.baseUrl": "Базовый URL, который вызывает сервер",
  "mcp.filter": "Фильтр инструментов",
  "mcp.selectReadOnly": "Только чтение",
  "mcp.selectAll": "Выбрать все",
  "mcp.selectNone": "Снять выбор",
  "mcp.tools": "Инструменты",
  "mcp.summary":
    "Выбрано инструментов: {selected} из {total}, примерно {tokens} токенов контекста.",
  "mcp.manyTools":
    "Когда инструментов больше {count}, модели труднее выбрать нужный. Оставьте только необходимые для задачи.",
  "mcp.truncated": "Прочитаны только первые {count} операций.",
  "mcp.write": "запись",
  "mcp.read": "чтение",
  "mcp.tokens": "≈{count} токенов",
  "mcp.unusable":
    "Нельзя экспортировать: обязательное тело запроса не поддерживается.",
  "mcp.issue.no-description":
    "Нет summary и description: модели придётся угадывать назначение.",
  "mcp.issue.no-operation-id":
    "Нет operationId: имя инструмента составлено из пути.",
  "mcp.issue.external-ref":
    "Внешняя ссылка не раскрыта. Сначала соберите документ в один.",
  "mcp.issue.unsupported-body":
    "Поддерживаются только тела JSON и URL-encoded.",
  "mcp.issue.unsupported-auth":
    "Сервер не может передать одну из схем безопасности.",
  "mcp.issue.large-schema": "Большая входная схема: расходует много контекста.",
  "mcp.issue.schema-limit":
    "Схема слишком глубокая или большая и раскрыта не полностью.",
  "mcp.dryRun": "Пробный вызов",
  "mcp.dryRunTool": "Инструмент для проверки",
  "mcp.arguments": "Аргументы (JSON)",
  "mcp.preview": "Показать запрос",
  "mcp.schema": "Входная схема",
  "mcp.request": "Запрос, который отправит сервер",
  "mcp.dryRunNote":
    "Ничего не отправляется. Вместо учётных данных показаны заглушки.",
  "mcp.invalidJson": "Аргументы не являются JSON-объектом.",
  "mcp.export": "Экспорт",
  "mcp.downloadServer": "Скачать сервер",
  "mcp.downloadConfig": "Скачать конфиг клиента",
  "mcp.copyConfig": "Копировать конфиг клиента",
  "mcp.exportNote":
    "Запускается на Node 20 или новее. Изменяющие инструменты скрыты, пока не задано MCP_ALLOW_WRITES=true. Учётные данные берутся из переменных окружения и не сохраняются в файле.",
  "mcp.variables": "Переменные с учётными данными",
  "mcp.downloaded": "Скачивание началось.",
  "mcp.copied": "Конфиг клиента скопирован.",
  "mcp.exportError": "Не удалось экспортировать. Попробуйте ещё раз.",
  "mcp.error.source":
    "В редакторе нет читаемого документа OpenAPI или Swagger (не более 2 МиБ).",
  "mcp.error.empty": "В документе нет операций для инструментов.",
  "mcp.error.baseUrl": "Введите абсолютный базовый URL с HTTP или HTTPS.",
};

export const mcpTranslations = { en, ru };
