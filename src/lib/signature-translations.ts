const en = {
  "sig.title": "HTTP message signatures studio",
  "sig.description":
    "Sign and verify HTTP requests and responses with RFC 9421 HTTP Message Signatures, and protect content with RFC 9530 Content-Digest. Keys and messages stay in this tab.",
  "sig.help":
    'Covered components are derived components such as @method, @authority, @path, @query and @status, or lowercase field names, one per line. Optional parameters: sf (strict structured serialization), key="…" (dictionary member), bs (byte-sequence wrapping), req (taken from the related request) and name="…" for @query-param.',
  "sig.keysHelp":
    "Keys: PEM (SPKI, PKCS#8, PKCS#1 RSA or SEC1 EC) or JWK for asymmetric algorithms; base64 or an oct JWK for hmac-sha256. A private key also verifies through its public half.",
  "sig.example": "Load RFC 9421 example",
  "sig.exampleLoaded":
    "Loaded the RFC 9421 test request with its Ed25519 signature and the RFC test keys, which must not be used outside testing.",
  "sig.messageHeading": "HTTP message",
  "sig.message": "Target message (request or response as HTTP/1.1 text)",
  "sig.scheme": "Request scheme",
  "sig.request": "Related request (for components with req)",
  "sig.fieldTypes": "Structured field types (name: item | list | dictionary)",
  "sig.digestHeading": "Content-Digest",
  "sig.addDigest": "Add Content-Digest ({algorithm})",
  "sig.checkDigest": "Check Content-Digest",
  "sig.digest.match": "{algorithm}: matches the content.",
  "sig.digest.mismatch": "{algorithm}: does not match the content.",
  "sig.digest.deprecated": "{algorithm}: deprecated algorithm, not checked.",
  "sig.digest.unknown": "{algorithm}: unknown algorithm, not checked.",
  "sig.digest.malformed": "{algorithm}: the value is not a byte sequence.",
  "sig.digestAdded": "Content-Digest added to the message.",
  "sig.signHeading": "Create a signature",
  "sig.label": "Signature label",
  "sig.components": "Covered components (one per line)",
  "sig.created": "Include created timestamp",
  "sig.createdValue": "Created (UNIX seconds, empty for now)",
  "sig.expiresIn": "Expires after (seconds, empty for none)",
  "sig.keyid": "Key ID (keyid)",
  "sig.nonce": "Nonce",
  "sig.generateNonce": "Generate nonce",
  "sig.tag": "Application tag",
  "sig.includeAlg": "Include alg parameter",
  "sig.algorithm": "Signing algorithm",
  "sig.verifyAlgorithm": "Verification algorithm",
  "sig.signKey": "Signing key (private key or shared secret)",
  "sig.generateKey": "Generate key",
  "sig.publicKey": "Matching public key (share with verifiers)",
  "sig.sign": "Create signature",
  "sig.base": "Signature base",
  "sig.headers": "Signature headers",
  "sig.addSignature": "Add signature to message",
  "sig.copyHeaders": "Copy signature headers",
  "sig.verifyHeading": "Verify signatures",
  "sig.verifyKey": "Verification key (public key or shared secret)",
  "sig.labelChoice": "Signature to verify",
  "sig.allLabels": "All signatures",
  "sig.required": "Required components (one per line)",
  "sig.maxAge": "Maximum age (seconds, empty for no limit)",
  "sig.now": "Verification time (UNIX seconds, empty for now)",
  "sig.verify": "Verify",
  "sig.results": "Verification results",
  "sig.valid": "{label}: valid signature.",
  "sig.failed": "{label}:",
  "sig.parameters": "Parameters: {details}",
  "sig.signed": "Signature created.",
  "sig.signatureAdded": "Signature headers added to the message.",
  "sig.keyGenerated":
    "New key generated. Keep the private key secret and share only the public key.",
  "sig.copied": "Copied to the clipboard.",
  "sig.working": "Working…",
  "sig.error.crypto": "Web Crypto is not available in this browser.",
  "sig.error.message": "The message could not be parsed at this line:",
  "sig.error.limit": "The message is too large (1 MiB and 200 fields at most).",
  "sig.error.component":
    "A covered component line is not a valid component identifier. Line:",
  "sig.error.fieldTypes":
    "A structured field type line is invalid; use name: item, list or dictionary. Line:",
  "sig.error.duplicate":
    "A component is covered more than once (parameter order does not matter):",
  "sig.error.parameter":
    "A component has a parameter that is unknown or not allowed for it:",
  "sig.error.incompatible": "bs cannot be combined with sf or key:",
  "sig.error.reqOnRequest": "req can only be used when signing a response:",
  "sig.error.missingRequest":
    "A component uses req, but no related request was given:",
  "sig.error.requestOnly": "This derived component needs a request message:",
  "sig.error.responseOnly": "This derived component needs a response message:",
  "sig.error.unknownDerived": "Unknown derived component:",
  "sig.error.signatureParams":
    "@signature-params cannot be listed as a covered component.",
  "sig.error.missingField": "A covered field is not present in the message:",
  "sig.error.trailers": "Trailer fields (tr) are not supported by this studio:",
  "sig.error.uppercase": "Field names must be lowercase in covered components:",
  "sig.error.missingAuthority":
    "The request has no single Host field or absolute target, so the authority is unknown.",
  "sig.error.missingKey": "The dictionary member named by key is not present:",
  "sig.error.notStructured":
    "The field is not a valid structured field of the expected type:",
  "sig.error.unknownType":
    "sf needs the field's structured type; declare it in the structured field types:",
  "sig.error.missingName": "@query-param needs a name parameter.",
  "sig.error.missingQueryParam": "The named query parameter is not present:",
  "sig.error.duplicateQueryParam":
    "The named query parameter occurs more than once, so it cannot be signed:",
  "sig.error.nonAscii":
    "The signature base would contain non-ASCII characters or line breaks.",
  "sig.error.label":
    "The label must be a lowercase structured-field key, such as sig1.",
  "sig.error.labelExists":
    "The message already has a signature with this label:",
  "sig.error.metadata": "A signature parameter has an invalid value:",
  "sig.error.key": "The key could not be read for this algorithm.",
  "sig.error.privateKeyRequired": "Signing needs a private key.",
  "sig.error.noSignatures":
    "The message has no Signature-Input or Signature field.",
  "sig.error.signatureFields": "This field is not a valid dictionary:",
  "sig.error.duplicateLabel":
    "A signature label appears more than once; labels must be unique across all fields:",
  "sig.error.labelMismatch":
    "The label appears in only one of Signature-Input and Signature.",
  "sig.error.unknownLabel": "There is no signature with this label:",
  "sig.error.notInnerList":
    "The Signature-Input member is not an inner list of component names.",
  "sig.error.notByteSequence": "The Signature member is not a byte sequence.",
  "sig.error.algorithmMismatch":
    "The signature's alg parameter does not match the selected algorithm:",
  "sig.error.expired": "The signature has expired.",
  "sig.error.future": "The signature was created in the future.",
  "sig.error.tooOld": "The signature is older than the maximum age.",
  "sig.error.missingCreated": "A maximum age requires a created parameter.",
  "sig.error.missingRequired":
    "A required component is not covered by the signature:",
  "sig.error.invalid": "The signature does not match the message and key.",
  "sig.error.noDigest": "The message has no Content-Digest field.",
  "sig.error.digestField":
    "The Content-Digest field is not a valid dictionary.",
  "sig.error.number":
    "Timestamps and durations must be whole non-negative numbers.",
  "sig.error.copy": "Copying to the clipboard failed.",
};

const ru: Record<keyof typeof en, string> = {
  "sig.title": "Студия подписей HTTP-сообщений",
  "sig.description":
    "Подписывайте и проверяйте HTTP-запросы и ответы по RFC 9421 (HTTP Message Signatures) и защищайте содержимое с помощью Content-Digest по RFC 9530. Ключи и сообщения остаются в этой вкладке.",
  "sig.help":
    'Подписываемые компоненты — производные компоненты, например @method, @authority, @path, @query и @status, или имена полей в нижнем регистре, по одному на строку. Необязательные параметры: sf (строгая структурированная сериализация), key="…" (элемент словаря), bs (обёртка в байтовую последовательность), req (из связанного запроса) и name="…" для @query-param.',
  "sig.keysHelp":
    "Ключи: PEM (SPKI, PKCS#8, PKCS#1 RSA или SEC1 EC) или JWK для асимметричных алгоритмов; base64 или JWK типа oct для hmac-sha256. Закрытый ключ тоже подходит для проверки через свою открытую часть.",
  "sig.example": "Загрузить пример RFC 9421",
  "sig.exampleLoaded":
    "Загружен тестовый запрос RFC 9421 с подписью Ed25519 и тестовые ключи RFC, которые нельзя использовать вне тестирования.",
  "sig.messageHeading": "HTTP-сообщение",
  "sig.message": "Целевое сообщение (запрос или ответ в виде текста HTTP/1.1)",
  "sig.scheme": "Схема запроса",
  "sig.request": "Связанный запрос (для компонентов с req)",
  "sig.fieldTypes":
    "Типы структурированных полей (имя: item | list | dictionary)",
  "sig.digestHeading": "Content-Digest",
  "sig.addDigest": "Добавить Content-Digest ({algorithm})",
  "sig.checkDigest": "Проверить Content-Digest",
  "sig.digest.match": "{algorithm}: совпадает с содержимым.",
  "sig.digest.mismatch": "{algorithm}: не совпадает с содержимым.",
  "sig.digest.deprecated": "{algorithm}: устаревший алгоритм, не проверяется.",
  "sig.digest.unknown": "{algorithm}: неизвестный алгоритм, не проверяется.",
  "sig.digest.malformed":
    "{algorithm}: значение не является байтовой последовательностью.",
  "sig.digestAdded": "Content-Digest добавлен в сообщение.",
  "sig.signHeading": "Создать подпись",
  "sig.label": "Метка подписи",
  "sig.components": "Подписываемые компоненты (по одному на строку)",
  "sig.created": "Добавить метку времени created",
  "sig.createdValue": "Created (UNIX-секунды, пусто — сейчас)",
  "sig.expiresIn": "Истекает через (секунды, пусто — без срока)",
  "sig.keyid": "Идентификатор ключа (keyid)",
  "sig.nonce": "Nonce",
  "sig.generateNonce": "Сгенерировать nonce",
  "sig.tag": "Тег приложения",
  "sig.includeAlg": "Добавить параметр alg",
  "sig.algorithm": "Алгоритм подписи",
  "sig.verifyAlgorithm": "Алгоритм проверки",
  "sig.signKey": "Ключ подписи (закрытый ключ или общий секрет)",
  "sig.generateKey": "Сгенерировать ключ",
  "sig.publicKey": "Соответствующий открытый ключ (для проверяющих)",
  "sig.sign": "Создать подпись",
  "sig.base": "База подписи",
  "sig.headers": "Заголовки подписи",
  "sig.addSignature": "Добавить подпись в сообщение",
  "sig.copyHeaders": "Копировать заголовки подписи",
  "sig.verifyHeading": "Проверить подписи",
  "sig.verifyKey": "Ключ проверки (открытый ключ или общий секрет)",
  "sig.labelChoice": "Проверяемая подпись",
  "sig.allLabels": "Все подписи",
  "sig.required": "Обязательные компоненты (по одному на строку)",
  "sig.maxAge": "Максимальный возраст (секунды, пусто — без ограничения)",
  "sig.now": "Время проверки (UNIX-секунды, пусто — сейчас)",
  "sig.verify": "Проверить",
  "sig.results": "Результаты проверки",
  "sig.valid": "{label}: подпись верна.",
  "sig.failed": "{label}:",
  "sig.parameters": "Параметры: {details}",
  "sig.signed": "Подпись создана.",
  "sig.signatureAdded": "Заголовки подписи добавлены в сообщение.",
  "sig.keyGenerated":
    "Создан новый ключ. Храните закрытый ключ в секрете и передавайте только открытый.",
  "sig.copied": "Скопировано в буфер обмена.",
  "sig.working": "Выполняется…",
  "sig.error.crypto": "Web Crypto недоступен в этом браузере.",
  "sig.error.message": "Не удалось разобрать сообщение в строке:",
  "sig.error.limit": "Сообщение слишком большое (не более 1 МиБ и 200 полей).",
  "sig.error.component":
    "Строка подписываемого компонента не является корректным идентификатором. Строка:",
  "sig.error.fieldTypes":
    "Некорректная строка типа поля; используйте имя: item, list или dictionary. Строка:",
  "sig.error.duplicate":
    "Компонент подписан больше одного раза (порядок параметров не важен):",
  "sig.error.parameter":
    "У компонента неизвестный или недопустимый для него параметр:",
  "sig.error.incompatible": "bs нельзя сочетать с sf или key:",
  "sig.error.reqOnRequest": "req можно использовать только при подписи ответа:",
  "sig.error.missingRequest":
    "Компонент использует req, но связанный запрос не указан:",
  "sig.error.requestOnly": "Этому производному компоненту нужен запрос:",
  "sig.error.responseOnly": "Этому производному компоненту нужен ответ:",
  "sig.error.unknownDerived": "Неизвестный производный компонент:",
  "sig.error.signatureParams":
    "@signature-params нельзя указывать среди подписываемых компонентов.",
  "sig.error.missingField": "Подписываемого поля нет в сообщении:",
  "sig.error.trailers": "Поля трейлера (tr) в этой студии не поддерживаются:",
  "sig.error.uppercase":
    "Имена полей в подписываемых компонентах должны быть в нижнем регистре:",
  "sig.error.missingAuthority":
    "У запроса нет единственного поля Host или абсолютной цели, поэтому authority неизвестен.",
  "sig.error.missingKey": "Элемента словаря, указанного в key, нет:",
  "sig.error.notStructured":
    "Поле не является корректным структурированным полем ожидаемого типа:",
  "sig.error.unknownType":
    "Для sf нужен структурированный тип поля; укажите его в типах структурированных полей:",
  "sig.error.missingName": "Для @query-param нужен параметр name.",
  "sig.error.missingQueryParam": "Указанного параметра запроса нет:",
  "sig.error.duplicateQueryParam":
    "Указанный параметр запроса встречается несколько раз, поэтому его нельзя подписать:",
  "sig.error.nonAscii":
    "База подписи содержала бы символы не из ASCII или переводы строк.",
  "sig.error.label":
    "Метка должна быть ключом структурированного поля в нижнем регистре, например sig1.",
  "sig.error.labelExists": "В сообщении уже есть подпись с этой меткой:",
  "sig.error.metadata": "У параметра подписи некорректное значение:",
  "sig.error.key": "Не удалось прочитать ключ для этого алгоритма.",
  "sig.error.privateKeyRequired": "Для подписи нужен закрытый ключ.",
  "sig.error.noSignatures":
    "В сообщении нет полей Signature-Input или Signature.",
  "sig.error.signatureFields": "Это поле не является корректным словарём:",
  "sig.error.duplicateLabel":
    "Метка подписи встречается больше одного раза; метки должны быть уникальными во всех полях:",
  "sig.error.labelMismatch":
    "Метка есть только в одном из полей Signature-Input и Signature.",
  "sig.error.unknownLabel": "Подписи с такой меткой нет:",
  "sig.error.notInnerList":
    "Элемент Signature-Input не является внутренним списком имён компонентов.",
  "sig.error.notByteSequence":
    "Элемент Signature не является байтовой последовательностью.",
  "sig.error.algorithmMismatch":
    "Параметр alg подписи не совпадает с выбранным алгоритмом:",
  "sig.error.expired": "Срок действия подписи истёк.",
  "sig.error.future": "Подпись создана в будущем.",
  "sig.error.tooOld": "Подпись старше максимального возраста.",
  "sig.error.missingCreated":
    "Для максимального возраста нужен параметр created.",
  "sig.error.missingRequired": "Обязательный компонент не покрыт подписью:",
  "sig.error.invalid": "Подпись не соответствует сообщению и ключу.",
  "sig.error.noDigest": "В сообщении нет поля Content-Digest.",
  "sig.error.digestField":
    "Поле Content-Digest не является корректным словарём.",
  "sig.error.number":
    "Метки времени и длительности должны быть целыми неотрицательными числами.",
  "sig.error.copy": "Не удалось скопировать в буфер обмена.",
};

export const signatureTranslations = { en, ru };
