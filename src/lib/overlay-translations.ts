const en = {
  "overlay.title": "OpenAPI Overlay studio",
  "overlay.description":
    "Patch the OpenAPI description with OpenAPI Overlay documents: JSONPath-targeted updates, copies and removals that keep vendor, documentation or environment changes outside the source. Everything runs in this tab.",
  "overlay.help":
    "Actions run in order, each against the result of the previous one. Objects merge recursively, arrays are concatenated, and primitives replace primitives; other combinations are errors. A target that matches nothing is skipped. Overlay 1.0, 1.1 and 1.2 documents are accepted: 1.0 updates must target objects or arrays, copy needs 1.1, and 1.2 reusable action references are not supported.",
  "overlay.limits":
    "Limits: 2 MiB per document, 500 actions and 4,096 characters per JSONPath query. Queries follow RFC 9535, including filters and the length, count, match, search and value functions.",
  "overlay.queryHeading": "JSONPath query",
  "overlay.query": "JSONPath query against the editor document",
  "overlay.runQuery": "Run query",
  "overlay.queryKeys": "Press Enter to run or Shift+Enter for a new line.",
  "overlay.queryCount": "{count} nodes matched; showing {shown}.",
  "overlay.copy": "Copy",
  "overlay.copyPointer": "Copy JSON Pointer",
  "overlay.copyPointerLabel": "Copy JSON Pointer {pointer}",
  "overlay.copyShownPaths": "Copy displayed paths as JSON",
  "overlay.copyPath": "Copy the path {path}, usable as an action target",
  "overlay.usePath": "Use path",
  "overlay.usePathLabel": "Use path {path} as the query",
  "overlay.pathTooLong": "This path exceeds the query length limit.",
  "overlay.queryTooLong":
    "Shorten the query to {limit} characters or fewer to run it.",
  "overlay.queryError.syntax":
    "The query is not valid JSONPath (character {position}).",
  "overlay.queryError.range":
    "The number is outside the supported numeric range (character {position}).",
  "overlay.queryError.type":
    "The query is not well-typed: a function or comparison is used where its result type is not allowed (character {position}).",
  "overlay.queryError.limit":
    "The query exceeds the length, nesting or evaluation limit.",
  "overlay.queryLocation": "Line {line}, column {column}.",
  "overlay.actionQueryLocation": "JSONPath line {line}, column {column}.",
  "overlay.documentHeading": "Overlay document",
  "overlay.document": "Overlay document (YAML or JSON)",
  "overlay.example": "Load example overlay",
  "overlay.file": "Import overlay file",
  "overlay.loading": "Reading overlay file…",
  "overlay.preview": "Preview overlay",
  "overlay.copyOverlay": "Copy overlay",
  "overlay.downloadOverlay": "Download overlay",
  "overlay.result": "Overlay result",
  "overlay.summary":
    "{title} {version} · Overlay {spec} · {actions} actions · {changes} changes",
  "overlay.extends": "Declared target document: {uri}",
  "overlay.actions": "Action results",
  "overlay.action": "Action {number}",
  "overlay.kind.update": "Update",
  "overlay.kind.copy": "Copy",
  "overlay.kind.remove": "Remove",
  "overlay.kind.none": "No operation",
  "overlay.matched": "{count} matched",
  "overlay.warning.noMatch": "No nodes matched; the action changed nothing.",
  "overlay.warning.noOp":
    "The action has no update, copy or remove, so it changed nothing.",
  "overlay.warning.legacyPrimitive":
    "Overlay 1.0 targets should be objects or arrays; the primitive was removed as Overlay 1.1 allows.",
  "overlay.morePaths": "Showing {shown} of {count} matched paths.",
  "overlay.changes": "Changes",
  "overlay.noChanges": "The overlay leaves the description unchanged.",
  "overlay.truncated": "Only the first 200 changes are listed.",
  "overlay.change.added": "Added",
  "overlay.change.removed": "Removed",
  "overlay.change.changed": "Changed",
  "overlay.before": "Before",
  "overlay.after": "After",
  "overlay.format": "Result format",
  "overlay.output": "Resulting description",
  "overlay.previewLimit": "Only the first 50,000 characters are shown.",
  "overlay.copyResult": "Copy result",
  "overlay.downloadResult": "Download result",
  "overlay.apply": "Apply to editor",
  "overlay.undo": "Undo overlay application",
  "overlay.generateHeading": "Generate an overlay from edits",
  "overlay.generateHelp":
    "Capture a baseline, edit the description in the editor, then generate an Overlay 1.1 document that reproduces the edits. The generated overlay is verified by applying it to the baseline.",
  "overlay.captureBaseline": "Capture baseline",
  "overlay.baseline": "Baseline: {title}",
  "overlay.generate": "Generate overlay from changes",
  "overlay.ready":
    "Preview ready. Review the actions and changes before applying.",
  "overlay.applied": "Overlay applied to the editor.",
  "overlay.undone": "Overlay application undone.",
  "overlay.copied": "Copied to the clipboard.",
  "overlay.downloaded": "Download started.",
  "overlay.exampleLoaded": "Example overlay loaded.",
  "overlay.imported": "Overlay file loaded.",
  "overlay.baselineCaptured":
    "Baseline captured. Edit the description, then generate the overlay.",
  "overlay.generated":
    "Generated {count} actions and verified that they reproduce the edits.",
  "overlay.actionPrefix": "Action {number}:",
  "overlay.error.parse":
    "The overlay is not valid YAML or JSON (duplicate keys are not allowed).",
  "overlay.error.limit":
    "The overlay or its result exceeds the size, action or evaluation limits.",
  "overlay.error.structure": "The overlay has an invalid structure.",
  "overlay.error.version":
    "Unsupported overlay version. Use 1.0.x, 1.1.x or 1.2.x.",
  "overlay.error.info": "The info object needs a title and a version string.",
  "overlay.error.actions": "The overlay needs a non-empty actions array.",
  "overlay.error.field":
    "Unknown field. Only specification fields and x- extensions are allowed.",
  "overlay.error.target": "The target is not a valid RFC 9535 JSONPath query.",
  "overlay.error.copyQuery":
    "The copy source is not a valid RFC 9535 JSONPath query.",
  "overlay.error.both": "An action cannot have both update and copy.",
  "overlay.error.reusable":
    "Overlay 1.2 reusable action references ($ref) are not supported.",
  "overlay.error.copyVersion": "copy requires Overlay 1.1 or later.",
  "overlay.error.copySource": "copy must select exactly one node.",
  "overlay.error.mixed":
    "The target selects a mix of objects, arrays and primitives.",
  "overlay.error.updateType":
    "The update value does not fit the selected nodes: objects need an object and primitives need a primitive.",
  "overlay.error.primitiveTarget":
    "Overlay 1.0 updates must target objects or arrays.",
  "overlay.error.incompatible":
    "Cannot merge: the update and the document have different value types here.",
  "overlay.error.root": "The document root cannot be removed.",
  "overlay.error.result":
    "The result is no longer a valid OpenAPI description.",
  "overlay.error.source":
    "The editor does not contain a valid OpenAPI description.",
  "overlay.error.precision":
    "This number is too large to be kept exact (above 9,007,199,254,740,991), so overlays cannot change the document without altering it. Location:",
  "overlay.error.noChanges": "There are no changes since the baseline.",
  "overlay.error.baseline": "Capture a baseline first.",
  "overlay.error.stale":
    "The editor changed since the preview. Preview again before applying.",
  "overlay.error.undo":
    "The editor changed after applying, so the overlay cannot be undone safely.",
  "overlay.error.copy": "Copying to the clipboard failed.",
  "overlay.error.download": "The browser blocked the download.",
  "overlay.error.read": "The overlay file could not be read.",
};

const ru: Record<keyof typeof en, string> = {
  "overlay.title": "Студия OpenAPI Overlay",
  "overlay.description":
    "Изменяйте описание OpenAPI с помощью документов OpenAPI Overlay: обновления, копирования и удаления по JSONPath, которые хранят правки для поставщиков, документации или окружений отдельно от исходника. Всё выполняется в этой вкладке.",
  "overlay.help":
    "Действия выполняются по порядку, каждое — над результатом предыдущего. Объекты сливаются рекурсивно, массивы объединяются, примитивы заменяют примитивы; другие сочетания — ошибка. Цель без совпадений пропускается. Поддерживаются документы Overlay 1.0, 1.1 и 1.2: в 1.0 обновления должны выбирать объекты или массивы, copy требует 1.1, а ссылки на переиспользуемые действия 1.2 не поддерживаются.",
  "overlay.limits":
    "Ограничения: 2 МиБ на документ, 500 действий и 4096 символов на запрос JSONPath. Запросы соответствуют RFC 9535, включая фильтры и функции length, count, match, search и value.",
  "overlay.queryHeading": "Запрос JSONPath",
  "overlay.query": "Запрос JSONPath к документу редактора",
  "overlay.runQuery": "Выполнить запрос",
  "overlay.queryKeys":
    "Enter выполняет запрос, Shift+Enter добавляет новую строку.",
  "overlay.queryCount": "Найдено узлов: {count}; показано: {shown}.",
  "overlay.copy": "Копировать",
  "overlay.copyPointer": "Копировать JSON Pointer",
  "overlay.copyPointerLabel": "Копировать JSON Pointer {pointer}",
  "overlay.copyShownPaths": "Копировать показанные пути в формате JSON",
  "overlay.copyPath":
    "Копировать путь {path} для использования в target действия",
  "overlay.usePath": "Подставить путь",
  "overlay.usePathLabel": "Подставить путь {path} в поле запроса",
  "overlay.pathTooLong": "Этот путь превышает ограничение длины запроса.",
  "overlay.queryTooLong":
    "Чтобы выполнить запрос, сократите его до {limit} символов или меньше.",
  "overlay.queryError.syntax":
    "Запрос не является корректным JSONPath (символ {position}).",
  "overlay.queryError.range":
    "Число выходит за пределы допустимого диапазона (символ {position}).",
  "overlay.queryError.type":
    "Запрос некорректно типизирован: функция или сравнение используется там, где тип результата недопустим (символ {position}).",
  "overlay.queryError.limit":
    "Запрос превышает ограничение длины, вложенности или объёма вычислений.",
  "overlay.queryLocation": "Строка {line}, столбец {column}.",
  "overlay.actionQueryLocation":
    "Строка {line}, столбец {column} в запросе JSONPath.",
  "overlay.documentHeading": "Документ Overlay",
  "overlay.document": "Документ Overlay (YAML или JSON)",
  "overlay.example": "Загрузить пример Overlay",
  "overlay.file": "Импортировать файл Overlay",
  "overlay.loading": "Чтение файла Overlay…",
  "overlay.preview": "Предпросмотр Overlay",
  "overlay.copyOverlay": "Копировать Overlay",
  "overlay.downloadOverlay": "Скачать Overlay",
  "overlay.result": "Результат Overlay",
  "overlay.summary":
    "{title} {version} · Overlay {spec} · действий: {actions} · изменений: {changes}",
  "overlay.extends": "Заявленный целевой документ: {uri}",
  "overlay.actions": "Результаты действий",
  "overlay.action": "Действие {number}",
  "overlay.kind.update": "Обновление",
  "overlay.kind.copy": "Копирование",
  "overlay.kind.remove": "Удаление",
  "overlay.kind.none": "Без операции",
  "overlay.matched": "совпадений: {count}",
  "overlay.warning.noMatch": "Совпадений нет; действие ничего не изменило.",
  "overlay.warning.noOp":
    "В действии нет update, copy или remove, поэтому оно ничего не изменило.",
  "overlay.warning.legacyPrimitive":
    "В Overlay 1.0 цели должны быть объектами или массивами; примитив удалён так, как разрешает Overlay 1.1.",
  "overlay.morePaths": "Показано {shown} из {count} найденных путей.",
  "overlay.changes": "Изменения",
  "overlay.noChanges": "Overlay не меняет описание.",
  "overlay.truncated": "Показаны только первые 200 изменений.",
  "overlay.change.added": "Добавлено",
  "overlay.change.removed": "Удалено",
  "overlay.change.changed": "Изменено",
  "overlay.before": "До",
  "overlay.after": "После",
  "overlay.format": "Формат результата",
  "overlay.output": "Итоговое описание",
  "overlay.previewLimit": "Показаны только первые 50 000 символов.",
  "overlay.copyResult": "Копировать результат",
  "overlay.downloadResult": "Скачать результат",
  "overlay.apply": "Применить в редакторе",
  "overlay.undo": "Отменить применение Overlay",
  "overlay.generateHeading": "Создать Overlay по правкам",
  "overlay.generateHelp":
    "Зафиксируйте исходную версию, отредактируйте описание в редакторе и создайте документ Overlay 1.1, воспроизводящий правки. Созданный Overlay проверяется применением к исходной версии.",
  "overlay.captureBaseline": "Зафиксировать исходную версию",
  "overlay.baseline": "Исходная версия: {title}",
  "overlay.generate": "Создать Overlay по изменениям",
  "overlay.ready":
    "Предпросмотр готов. Проверьте действия и изменения перед применением.",
  "overlay.applied": "Overlay применён в редакторе.",
  "overlay.undone": "Применение Overlay отменено.",
  "overlay.copied": "Скопировано в буфер обмена.",
  "overlay.downloaded": "Скачивание началось.",
  "overlay.exampleLoaded": "Пример Overlay загружен.",
  "overlay.imported": "Файл Overlay загружен.",
  "overlay.baselineCaptured":
    "Исходная версия зафиксирована. Отредактируйте описание и создайте Overlay.",
  "overlay.generated":
    "Создано действий: {count}; проверено, что они воспроизводят правки.",
  "overlay.actionPrefix": "Действие {number}:",
  "overlay.error.parse":
    "Overlay не является корректным YAML или JSON (повторяющиеся ключи запрещены).",
  "overlay.error.limit":
    "Overlay или его результат превышает ограничения размера, числа действий или объёма вычислений.",
  "overlay.error.structure": "У Overlay некорректная структура.",
  "overlay.error.version":
    "Неподдерживаемая версия Overlay. Используйте 1.0.x, 1.1.x или 1.2.x.",
  "overlay.error.info": "Объекту info нужны строки title и version.",
  "overlay.error.actions": "Overlay должен содержать непустой массив actions.",
  "overlay.error.field":
    "Неизвестное поле. Разрешены только поля спецификации и расширения x-.",
  "overlay.error.target":
    "Цель не является корректным запросом JSONPath по RFC 9535.",
  "overlay.error.copyQuery":
    "Источник копирования не является корректным запросом JSONPath по RFC 9535.",
  "overlay.error.both":
    "Действие не может содержать одновременно update и copy.",
  "overlay.error.reusable":
    "Ссылки на переиспользуемые действия Overlay 1.2 ($ref) не поддерживаются.",
  "overlay.error.copyVersion": "copy требует Overlay 1.1 или новее.",
  "overlay.error.copySource": "copy должен выбирать ровно один узел.",
  "overlay.error.mixed": "Цель выбирает смесь объектов, массивов и примитивов.",
  "overlay.error.updateType":
    "Значение update не подходит выбранным узлам: объектам нужен объект, примитивам — примитив.",
  "overlay.error.primitiveTarget":
    "В Overlay 1.0 обновления должны выбирать объекты или массивы.",
  "overlay.error.incompatible":
    "Слияние невозможно: здесь у update и документа разные типы значений.",
  "overlay.error.root": "Корень документа нельзя удалить.",
  "overlay.error.result":
    "Результат больше не является корректным описанием OpenAPI.",
  "overlay.error.source": "В редакторе нет корректного описания OpenAPI.",
  "overlay.error.precision":
    "Это число слишком велико для точного сохранения (больше 9 007 199 254 740 991), поэтому Overlay не может изменить документ, не исказив его. Расположение:",
  "overlay.error.noChanges":
    "С момента фиксации исходной версии изменений нет.",
  "overlay.error.baseline": "Сначала зафиксируйте исходную версию.",
  "overlay.error.stale":
    "Редактор изменился после предпросмотра. Повторите предпросмотр перед применением.",
  "overlay.error.undo":
    "Редактор изменился после применения, поэтому Overlay нельзя безопасно отменить.",
  "overlay.error.copy": "Не удалось скопировать в буфер обмена.",
  "overlay.error.download": "Браузер заблокировал скачивание.",
  "overlay.error.read": "Не удалось прочитать файл Overlay.",
};

export const overlayTranslations = { en, ru };
