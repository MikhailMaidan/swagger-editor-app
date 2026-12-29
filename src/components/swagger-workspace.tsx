"use client";

import type {
  ChangeEvent,
  DragEvent as ReactDragEvent,
  FormEvent,
  KeyboardEvent as ReactKeyboardEvent,
  SyntheticEvent,
} from "react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ApiEventExplorer } from "@/components/api-event-explorer";
import { ApiWorkflowExplorer } from "@/components/api-workflow-explorer";
import { ComponentRegistryPanel } from "@/components/component-registry-panel";
import { DataModelExplorer } from "@/components/data-model-explorer";
import { EndpointCard } from "@/components/endpoint-card";
import { ExampleValidationPanel } from "@/components/example-validation-panel";
import { HtmlDocumentationPanel } from "@/components/html-documentation-panel";
import { useI18n } from "@/components/i18n-provider";
import { MockContractSuitePanel } from "@/components/mock-contract-suite-panel";
import { OpenApiUpgradePanel } from "@/components/openapi-upgrade-panel";
import { OpenApiBundlePanel } from "@/components/openapi-bundle-panel";
import { TrafficDiscoveryPanel } from "@/components/traffic-discovery-panel";
import { PostmanMigrationPanel } from "@/components/postman-migration-panel";
import { ApiComposerPanel } from "@/components/api-composer-panel";
import { ApiSandboxPanel } from "@/components/api-sandbox-panel";
import { ConsumerContractPanel } from "@/components/consumer-contract-panel";
import { DataRedactionPanel } from "@/components/data-redaction-panel";
import { ApiTestMatrixPanel } from "@/components/api-test-matrix-panel";
import { AsyncApiStudioPanel } from "@/components/asyncapi-studio-panel";
import { OpenApiMergePanel } from "@/components/openapi-merge-panel";
import { DocumentationLocalizationPanel } from "@/components/documentation-localization-panel";
import { GraphqlStudioPanel } from "@/components/graphql-studio-panel";
import { ProtobufStudioPanel } from "@/components/protobuf-studio-panel";
import { PayloadMappingPanel } from "@/components/payload-mapping-panel";
import { ApiDesignerPanel } from "@/components/api-designer-panel";
import { WebSocketStudioPanel } from "@/components/websocket-studio-panel";
import { JwtStudioPanel } from "@/components/jwt-studio-panel";
import { HttpSignaturePanel } from "@/components/http-signature-panel";
import { ApiResiliencePanel } from "@/components/api-resilience-panel";
import { StreamingHttpPanel } from "@/components/streaming-http-panel";
import { ApiCollectionPanel } from "@/components/api-collection-panel";
import { SoapStudioPanel } from "@/components/soap-studio-panel";
import { OAuthStudioPanel } from "@/components/oauth-studio-panel";
import { HttpCachePanel } from "@/components/http-cache-panel";
import { CorsStudioPanel } from "@/components/cors-studio-panel";
import { RpcStudioPanel } from "@/components/rpc-studio-panel";
import { WebhookStudioPanel } from "@/components/webhook-studio-panel";
import { TraceStudioPanel } from "@/components/trace-studio-panel";
import { FunnelPanel } from "@/components/funnel-panel";
import { CapacityPanel } from "@/components/capacity-panel";
import { DriftPanel } from "@/components/drift-panel";
import { MaintenancePanel } from "@/components/maintenance-panel";
import { CassettePanel } from "@/components/cassette-panel";
import { RateLimitPanel } from "@/components/rate-limit-panel";
import { AuthorizationPanel } from "@/components/authorization-panel";
import { IdempotencyPanel } from "@/components/idempotency-panel";
import { JourneyPanel } from "@/components/journey-panel";
import { NegotiationPanel } from "@/components/negotiation-panel";
import { TransferPanel } from "@/components/transfer-panel";
import { SyncPanel } from "@/components/sync-panel";
import { SloPanel } from "@/components/slo-panel";
import { QueuePanel } from "@/components/queue-panel";
import { FlagPanel } from "@/components/flag-panel";
import { EventStorePanel } from "@/components/event-store-panel";
import { SagaPanel } from "@/components/saga-panel";
import { DataQueryPanel } from "@/components/data-query-panel";
import { ConsistencyPanel } from "@/components/consistency-panel";
import { DecisionPanel } from "@/components/decision-panel";
import { CombinatorialPanel } from "@/components/combinatorial-panel";
import { MutationPanel } from "@/components/mutation-panel";
import { ReliabilityPanel } from "@/components/reliability-panel";
import { RoutingPanel } from "@/components/routing-panel";
import {
  applyOAuthRequestToken,
  removeOAuthRequestToken,
} from "@/lib/oauth-request-auth";
import { ApiTransformPanel } from "@/components/api-transform-panel";
import { OverlayStudioPanel } from "@/components/overlay-studio-panel";
import { McpStudioPanel } from "@/components/mcp-studio-panel";
import { ContractGuardPanel } from "@/components/contract-guard-panel";
import { ApiLifecyclePanel } from "@/components/api-lifecycle-panel";
import { AdminConsolePanel } from "@/components/admin-console-panel";
import { DatabaseDesignerPanel } from "@/components/database-designer-panel";
import { PricingStudioPanel } from "@/components/pricing-studio-panel";
import { NodeMockServerPanel } from "@/components/node-mock-server-panel";
import { SmokeTestExportPanel } from "@/components/smoke-test-export-panel";
import { HarInspectorPanel } from "@/components/har-inspector-panel";
import { ApiTestPlanPanel } from "@/components/api-test-plan-panel";
import { ApiScenarioPanel } from "@/components/api-scenario-panel";
import { ApiParityPanel } from "@/components/api-parity-panel";
import { ApiFixturesPanel } from "@/components/api-fixtures-panel";
import { ApiBenchmarkPanel } from "@/components/api-benchmark-panel";
import { ApiSlicePanel } from "@/components/api-slice-panel";
import { ApiStyleGuidePanel } from "@/components/api-style-guide-panel";
import { CodeSamplesPanel } from "@/components/code-samples-panel";
import { PostmanExportPanel } from "@/components/postman-export-panel";
import { RequestAuthManager } from "@/components/request-auth-manager";
import { RequestCoveragePanel } from "@/components/request-coverage-panel";
import { RequestEnvironmentManager } from "@/components/request-environment-manager";
import { RequestExecutionModeControl } from "@/components/request-execution-mode-control";
import { SchemaAuditPanel } from "@/components/schema-audit-panel";
import { SchemaCheckpointPanel } from "@/components/schema-checkpoint-panel";
import { SchemaChangePanel } from "@/components/schema-change-panel";
import { SecurityPosturePanel } from "@/components/security-posture-panel";
import { TypeScriptClientPanel } from "@/components/typescript-client-panel";
import { WorkspaceToolNav } from "@/components/workspace-tool-nav";
import type { WorkspaceTool } from "@/components/workspace-tool-nav";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useClientAuthState } from "@/lib/client-auth";
import { writeTextToClipboard } from "@/lib/clipboard";
import { createComponentRegistryReport } from "@/lib/component-registry";
import {
  createExampleValidationReport,
  findJsonPointerSourceRange,
} from "@/lib/example-validation";
import {
  DEFAULT_EDITOR_FONT_SIZE,
  DEFAULT_EDITOR_INDENT_SIZE,
  readEditorFontSizePreference,
  readEditorIndentSizePreference,
  readEditorSearchMatchCasePreference,
  readEditorSearchWholeWordPreference,
  readEditorWordWrapPreference,
  saveEditorFontSizePreference,
  saveEditorIndentSizePreference,
  saveEditorSearchMatchCasePreference,
  saveEditorSearchWholeWordPreference,
  saveEditorWordWrapPreference,
} from "@/lib/editor-preferences";
import type {
  EditorFontSize,
  EditorIndentSize,
} from "@/lib/editor-preferences";
import {
  getSchemaSearchNavigationDirection,
  isCancelRequestShortcut,
  isComposingKeyboardEvent,
  isDownloadSchemaShortcut,
  isEditableShortcutTarget,
  isEndpointSearchShortcut,
  isFindInSchemaShortcut,
  isFormatSchemaShortcut,
  isGoToLineShortcut,
  isImportSchemaShortcut,
  isSaveSchemaShortcut,
  isToggleWordWrapShortcut,
} from "@/lib/keyboard-shortcut";
import { filterEndpointsByResponse } from "@/lib/endpoint-response-filter";
import type { EndpointResponseFilter } from "@/lib/endpoint-response-filter";
import {
  createEndpointFilterViewLink,
  readEndpointFilterView,
} from "@/lib/endpoint-filter-link";
import { downloadEndpointInventoryFile } from "@/lib/endpoint-inventory-export";
import {
  readEndpointSortPreference,
  saveEndpointSortPreference,
  sortEndpoints,
} from "@/lib/endpoint-sort";
import type { EndpointSort } from "@/lib/endpoint-sort";
import { filterEndpointsByTrait } from "@/lib/endpoint-trait-filter";
import type { EndpointTraitFilter } from "@/lib/endpoint-trait-filter";
import {
  getEndpointFavoriteKey,
  readEndpointFavorites,
  saveEndpointFavorites,
  toggleEndpointFavorite,
} from "@/lib/endpoint-favorites";
import {
  readCollapsedEndpointKeys,
  saveCollapsedEndpointKeys,
  setEndpointKeysCollapsed,
  toggleCollapsedEndpointKey,
} from "@/lib/endpoint-collapse";
import { getEndpointAnchor } from "@/lib/endpoint-link";
import {
  DEFAULT_OPENAPI_SCHEMA,
  createEndpointStats,
  formatOpenApiSchema,
  parseOpenApiSchema,
  SchemaFormat,
} from "@/lib/openapi";
import type { EndpointSummary, SecuritySchemeSummary } from "@/lib/openapi";
import { detectUpgradeSource } from "@/lib/openapi-upgrade";
import type { OpenApiUpgradeTarget } from "@/lib/openapi-upgrade";
import { createApiEventReport } from "@/lib/api-events";
import { createApiWorkflowReport } from "@/lib/openapi-workflows";
import {
  clearSchemaDraft,
  readSchemaDraft,
  saveSchemaDraft,
} from "@/lib/schema-draft";
import { createSchemaAuditReport } from "@/lib/schema-audit";
import { createSchemaChangeReport } from "@/lib/schema-change";
import {
  clearSchemaComparisonBaseline,
  createSchemaComparisonBaseline,
  readSchemaComparisonBaseline,
  saveSchemaComparisonBaseline,
} from "@/lib/schema-comparison-baseline";
import type { SchemaComparisonBaseline } from "@/lib/schema-comparison-baseline";
import type { SchemaCheckpoint } from "@/lib/schema-checkpoints";
import { extractSchemaModels } from "@/lib/schema-models";
import { createSecurityPostureReport } from "@/lib/security-posture";
import {
  createEmptyRequestEnvironmentSettings,
  getActiveRequestEnvironment,
  getEnabledRequestEnvironmentHeaders,
  readRequestEnvironmentSettings,
  saveRequestEnvironmentSettings,
  type RequestEnvironmentSettings,
} from "@/lib/request-environments";
import {
  readRequestPresets,
  removeRequestPreset,
  saveRequestPresets,
  upsertRequestPreset,
  type RequestPreset,
} from "@/lib/request-presets";
import type { RequestAuthValues } from "@/lib/request-auth";
import {
  DEFAULT_MOCK_RESPONSE_DELAY_MS,
  DEFAULT_REQUEST_EXECUTION_MODE,
  readMockResponseDelay,
  readRequestExecutionMode,
  saveMockResponseDelay,
  saveRequestExecutionMode,
  type MockResponseDelayMs,
  type RequestExecutionMode,
} from "@/lib/request-execution-mode";
import { downloadSchemaFile } from "@/lib/schema-download";
import {
  getSchemaImportDetails,
  importSchemaFromUrl,
  RemoteSchemaImportError,
  shouldConfirmSchemaImport,
  type RemoteSchemaImportErrorCode,
} from "@/lib/schema-import";
import { isPublicHttpServerUrl } from "@/lib/server-url";
import {
  readSavedSchema,
  readServerSavedSchemas,
  saveSchema,
  saveServerSchemaRecord,
  SavedSchemaRecord,
  takeStagedSavedSchemaForEditor,
} from "@/lib/schema-storage";
import { changeTextIndentation } from "@/lib/text-indentation";
import {
  detectTextLineEnding,
  normalizeTextLineEndings,
} from "@/lib/text-line-endings";
import type { NormalizedLineEnding } from "@/lib/text-line-endings";
import { getTextOffset, getTextPosition } from "@/lib/text-position";
import {
  findTextMatches,
  getNextTextMatchIndex,
  getSearchQueryFromSelection,
} from "@/lib/text-search";
import type { TextSearchDirection } from "@/lib/text-search";
import { getSelectedCharacterCount, getTextStats } from "@/lib/text-stats";
import type { TranslationKey } from "@/lib/translations";

const schemaErrorKeys: Record<string, TranslationKey> = {
  "Schema info.title is required.": "workspace.errors.infoTitleRequired",
  "Schema must be an object.": "workspace.errors.schemaObject",
  "Schema must include an openapi or swagger version.":
    "workspace.errors.versionRequired",
  "Schema paths object is required.": "workspace.errors.pathsRequired",
};

const remoteSchemaImportErrorKeys: Record<
  RemoteSchemaImportErrorCode,
  TranslationKey
> = {
  "empty-schema": "workspace.remoteImportEmpty",
  "fetch-failed": "workspace.remoteImportFetchFailed",
  "http-error": "workspace.remoteImportHttpError",
  "invalid-response": "workspace.remoteImportInvalidResponse",
  "invalid-url": "workspace.remoteImportInvalidUrl",
  "too-large": "workspace.remoteImportTooLarge",
};

// Parsing (YAML/JSON + endpoint extraction) is real work for larger
// documents, so it's debounced off the raw keystroke: typing itself stays
// instant since the textarea always renders the undebounced schemaText.
const SCHEMA_PARSE_DEBOUNCE_MS = 200;
const EMPTY_ENDPOINTS: EndpointSummary[] = [];
const EMPTY_SECURITY_SCHEMES: SecuritySchemeSummary[] = [];
const EDITOR_FONT_SIZE_CLASSES: Record<EditorFontSize, string> = {
  large: "text-base leading-8",
  medium: "text-sm leading-7",
  small: "text-xs leading-6",
};

type SwaggerWorkspaceProps = {
  initialIsAuthenticated?: boolean;
};

type DraftStatus = "failed" | "idle" | "pending" | "saved";
type EndpointViewLinkCopyFeedback = {
  signature: string;
  status: "error" | "success";
};
type EndpointInventoryExportFeedback = {
  signature: string;
  status: "error" | "success";
};

export function SwaggerWorkspace({
  initialIsAuthenticated = false,
}: SwaggerWorkspaceProps = {}) {
  const { t } = useI18n();
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const endpointFilterInputRef = useRef<HTMLInputElement>(null);
  const goToLineInputRef = useRef<HTMLInputElement>(null);
  const schemaSearchInputRef = useRef<HTMLInputElement>(null);
  const editorSelectionRef = useRef({ end: 0, start: 0 });
  const toolHandlersRef = useRef<{
    applyDocument: (text: string) => void;
    applyUpgrade: (
      upgradedText: string,
      target: OpenApiUpgradeTarget,
      checkpointSaved: boolean,
    ) => void;
    getSchemaText: () => string;
    revealLocation: (pointer: string, target: "key" | "value") => boolean;
    selectEndpoint: (method: string, path: string) => void;
  }>({
    applyDocument: () => {},
    applyUpgrade: () => {},
    getSchemaText: () => "",
    revealLocation: () => false,
    selectEndpoint: () => {},
  });
  // Memoized tool panels receive these wrappers so their props stay stable
  // while every call still reaches the handlers from the latest render.
  const [toolHandlers] = useState(() => ({
    applyDocument: (text: string) =>
      toolHandlersRef.current.applyDocument(text),
    applyUpgrade: (
      upgradedText: string,
      target: OpenApiUpgradeTarget,
      checkpointSaved: boolean,
    ) =>
      toolHandlersRef.current.applyUpgrade(
        upgradedText,
        target,
        checkpointSaved,
      ),
    getSchemaText: () => toolHandlersRef.current.getSchemaText(),
    revealLocation: (pointer: string, target: "key" | "value") =>
      toolHandlersRef.current.revealLocation(pointer, target),
    selectEndpoint: (method: string, path: string) =>
      toolHandlersRef.current.selectEndpoint(method, path),
  }));
  const pendingEditorSelectionRef = useRef<{
    end: number;
    start: number;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const remoteImportAbortControllerRef = useRef<AbortController | null>(null);
  const schemaImportSequenceRef = useRef(0);
  const [schemaText, setSchemaText] = useState(DEFAULT_OPENAPI_SCHEMA);
  const [persistedSchemaText, setPersistedSchemaText] = useState(
    DEFAULT_OPENAPI_SCHEMA,
  );
  const [editorCursor, setEditorCursor] = useState({ column: 1, line: 1 });
  const [selectedCharacterCount, setSelectedCharacterCount] = useState(0);
  const [isWordWrapEnabled, setIsWordWrapEnabled] = useState(false);
  const [editorFontSize, setEditorFontSize] = useState<EditorFontSize>(
    DEFAULT_EDITOR_FONT_SIZE,
  );
  const [editorIndentSize, setEditorIndentSize] = useState<EditorIndentSize>(
    DEFAULT_EDITOR_INDENT_SIZE,
  );
  const [schemaSearch, setSchemaSearch] = useState("");
  const [isSchemaSearchCaseSensitive, setIsSchemaSearchCaseSensitive] =
    useState(false);
  const [isSchemaSearchWholeWord, setIsSchemaSearchWholeWord] = useState(false);
  const [activeSchemaMatchIndex, setActiveSchemaMatchIndex] = useState(-1);
  const hasEditedSchemaRef = useRef(false);
  const lastSavedSchemaRef = useRef<SavedSchemaRecord | null>(null);
  const { isAuthenticated } = useClientAuthState({
    isAuthenticated: initialIsAuthenticated,
    userName: "User",
  });
  const [saveMessage, setSaveMessage] = useState("");
  const [schemaActionError, setSchemaActionError] = useState("");
  const [copiedSchemaText, setCopiedSchemaText] = useState<string | null>(null);
  const [importError, setImportError] = useState("");
  const [isRemoteImportOpen, setIsRemoteImportOpen] = useState(false);
  const [isRemoteImporting, setIsRemoteImporting] = useState(false);
  const [remoteImportError, setRemoteImportError] = useState("");
  const [remoteImportUrl, setRemoteImportUrl] = useState("");
  const [draftStatus, setDraftStatus] = useState<DraftStatus>("idle");
  const [isDraggingSchemaFile, setIsDraggingSchemaFile] = useState(false);
  const [endpointFilter, setEndpointFilter] = useState("");
  const [endpointSort, setEndpointSort] = useState<EndpointSort>("schema");
  const [endpointTraitFilter, setEndpointTraitFilter] =
    useState<EndpointTraitFilter>("all");
  const [endpointResponseFilter, setEndpointResponseFilter] =
    useState<EndpointResponseFilter>("all");
  const [endpointViewLinkCopyFeedback, setEndpointViewLinkCopyFeedback] =
    useState<EndpointViewLinkCopyFeedback | null>(null);
  const [endpointInventoryExportFeedback, setEndpointInventoryExportFeedback] =
    useState<EndpointInventoryExportFeedback | null>(null);
  const [favoriteEndpointKeys, setFavoriteEndpointKeys] = useState<string[]>(
    [],
  );
  const [collapsedEndpointKeys, setCollapsedEndpointKeys] = useState<string[]>(
    [],
  );
  const [showFavoriteEndpointsOnly, setShowFavoriteEndpointsOnly] =
    useState(false);
  const [favoriteSaveError, setFavoriteSaveError] = useState(false);
  const [endpointCollapseSaveError, setEndpointCollapseSaveError] =
    useState(false);
  const [schemaComparisonBaseline, setSchemaComparisonBaseline] =
    useState<SchemaComparisonBaseline | null>(null);
  const [schemaComparisonStorageError, setSchemaComparisonStorageError] =
    useState(false);
  const [schemaComparisonCaptureError, setSchemaComparisonCaptureError] =
    useState(false);
  const [selectedMethod, setSelectedMethod] = useState("all");
  const [selectedTag, setSelectedTag] = useState("all");
  const [selectedServerUrl, setSelectedServerUrl] = useState("");
  const [serverOverrideInput, setServerOverrideInput] = useState("");
  const [serverUrlOverride, setServerUrlOverride] = useState("");
  const [serverOverrideError, setServerOverrideError] = useState(false);
  const [requestEnvironmentSettings, setRequestEnvironmentSettings] =
    useState<RequestEnvironmentSettings>(() =>
      createEmptyRequestEnvironmentSettings(),
    );
  const [requestEnvironmentStorageError, setRequestEnvironmentStorageError] =
    useState(false);
  const [requestExecutionMode, setRequestExecutionMode] =
    useState<RequestExecutionMode>(DEFAULT_REQUEST_EXECUTION_MODE);
  const [mockResponseDelayMs, setMockResponseDelayMs] =
    useState<MockResponseDelayMs>(DEFAULT_MOCK_RESPONSE_DELAY_MS);
  const [
    requestExecutionModeStorageError,
    setRequestExecutionModeStorageError,
  ] = useState(false);
  const [requestAuthValues, setRequestAuthValues] = useState<RequestAuthValues>(
    {},
  );
  const requestAuthScopeRef = useRef("");
  const oauthOwnedTokens = useRef(new Map<string, string>());
  const [requestPresets, setRequestPresets] = useState<RequestPreset[]>([]);
  const debouncedSchemaText = useDebouncedValue(
    schemaText,
    SCHEMA_PARSE_DEBOUNCE_MS,
  );
  const parseResult = useMemo(
    () => parseOpenApiSchema(debouncedSchemaText),
    [debouncedSchemaText],
  );
  const schemaStats = useMemo(() => getTextStats(schemaText), [schemaText]);
  const detectedLineEnding = useMemo(
    () => detectTextLineEnding(schemaText),
    [schemaText],
  );
  const schemaEditorText = useMemo(
    () => normalizeTextLineEndings(schemaText, "lf"),
    [schemaText],
  );
  const schemaSearchMatches = useMemo(
    () =>
      findTextMatches(
        schemaEditorText,
        schemaSearch,
        isSchemaSearchCaseSensitive,
        isSchemaSearchWholeWord,
      ),
    [
      isSchemaSearchCaseSensitive,
      isSchemaSearchWholeWord,
      schemaEditorText,
      schemaSearch,
    ],
  );
  const activeSchemaMatchNumber =
    activeSchemaMatchIndex >= 0 &&
    activeSchemaMatchIndex < schemaSearchMatches.length
      ? activeSchemaMatchIndex + 1
      : 0;
  const detectedFormat = parseResult.ok
    ? parseResult.value.format
    : parseResult.format;
  const targetFormat: SchemaFormat =
    detectedFormat === "yaml" ? "json" : "yaml";
  const parsedEndpoints = parseResult.ok
    ? parseResult.value.endpoints
    : EMPTY_ENDPOINTS;
  const securitySchemes = parseResult.ok
    ? parseResult.value.securitySchemes
    : EMPTY_SECURITY_SCHEMES;
  const handleOAuthApplyToken = useCallback(
    (name: string, token: string) => {
      if (!applyOAuthRequestToken({}, securitySchemes, name, token))
        return false;
      oauthOwnedTokens.current.set(name, token);
      setRequestAuthValues(
        (current) =>
          applyOAuthRequestToken(current, securitySchemes, name, token) ??
          current,
      );
      return true;
    },
    [securitySchemes],
  );
  const handleOAuthForgetToken = useCallback((name: string, token: string) => {
    if (oauthOwnedTokens.current.get(name) !== token) return;
    oauthOwnedTokens.current.delete(name);
    setRequestAuthValues((current) =>
      removeOAuthRequestToken(current, name, token),
    );
  }, []);
  const serverUrls = parseResult.ok ? parseResult.value.serverUrls : [];
  const requestAuthScope = parseResult.ok
    ? `${parseResult.value.title}\u0000${serverUrls.join("\u0000")}`
    : "";
  const declaredServerUrl =
    selectedServerUrl && serverUrls.includes(selectedServerUrl)
      ? selectedServerUrl
      : parseResult.ok
        ? parseResult.value.serverUrl
        : "";
  const activeRequestEnvironment = getActiveRequestEnvironment(
    requestEnvironmentSettings,
  );
  const requestEnvironmentHeaders = useMemo(
    () => getEnabledRequestEnvironmentHeaders(activeRequestEnvironment),
    [activeRequestEnvironment],
  );
  const activeServerUrl =
    serverUrlOverride ||
    activeRequestEnvironment?.serverUrl ||
    declaredServerUrl;
  const artifactSchema = useMemo(
    () =>
      parseResult.ok
        ? {
            serverUrl: activeServerUrl,
            title: parseResult.value.title,
            version: parseResult.value.version,
          }
        : null,
    [activeServerUrl, parseResult],
  );
  const endpoints = useMemo(
    () =>
      parsedEndpoints.map((endpoint) =>
        endpoint.serverUrl === activeServerUrl
          ? endpoint
          : { ...endpoint, serverUrl: activeServerUrl },
      ),
    [activeServerUrl, parsedEndpoints],
  );

  useEffect(() => {
    if (!requestAuthScope) {
      return;
    }

    if (!requestAuthScopeRef.current) {
      requestAuthScopeRef.current = requestAuthScope;
      return;
    }

    if (requestAuthScopeRef.current !== requestAuthScope) {
      requestAuthScopeRef.current = requestAuthScope;
      setRequestAuthValues({});
      oauthOwnedTokens.current.clear();
    }
  }, [requestAuthScope]);
  const endpointStats = useMemo(
    () => createEndpointStats(endpoints),
    [endpoints],
  );
  const schemaAuditReport = useMemo(
    () => createSchemaAuditReport(parsedEndpoints),
    [parsedEndpoints],
  );
  const securityPostureReport = useMemo(
    () => createSecurityPostureReport(parsedEndpoints, securitySchemes),
    [parsedEndpoints, securitySchemes],
  );
  const apiWorkflowReport = useMemo(
    () =>
      parseResult.ok
        ? createApiWorkflowReport(parseResult.value.schema, parsedEndpoints)
        : null,
    [parseResult, parsedEndpoints],
  );
  const apiEventReport = useMemo(
    () =>
      parseResult.ok
        ? createApiEventReport(parseResult.value.schema, parsedEndpoints)
        : null,
    [parseResult, parsedEndpoints],
  );
  const componentRegistryReport = useMemo(
    () =>
      parseResult.ok
        ? createComponentRegistryReport(parseResult.value.schema)
        : null,
    [parseResult],
  );
  const schemaModels = useMemo(
    () => (parseResult.ok ? extractSchemaModels(parseResult.value.schema) : []),
    [parseResult],
  );
  const upgradeSource = useMemo(
    () =>
      parseResult.ok ? detectUpgradeSource(parseResult.value.schema) : null,
    [parseResult],
  );
  const exampleValidationReport = useMemo(
    () =>
      parseResult.ok
        ? createExampleValidationReport(parseResult.value.schema)
        : null,
    [parseResult],
  );
  const schemaChangeReport = useMemo(
    () =>
      schemaComparisonBaseline
        ? createSchemaChangeReport(
            schemaComparisonBaseline.endpoints,
            parsedEndpoints,
          )
        : null,
    [parsedEndpoints, schemaComparisonBaseline],
  );
  const activeMethod =
    selectedMethod === "all" || endpointStats.methods.includes(selectedMethod)
      ? selectedMethod
      : "all";
  const activeTag =
    selectedTag === "all" || endpointStats.tags.includes(selectedTag)
      ? selectedTag
      : "all";
  const endpointFilterView = {
    favoritesOnly: showFavoriteEndpointsOnly,
    method: activeMethod,
    response: endpointResponseFilter,
    search: endpointFilter,
    sort: endpointSort,
    tag: activeTag,
    trait: endpointTraitFilter,
  };
  const endpointFilterViewSignature = JSON.stringify(endpointFilterView);
  const endpointViewLinkCopyStatus =
    endpointViewLinkCopyFeedback?.signature === endpointFilterViewSignature
      ? endpointViewLinkCopyFeedback.status
      : "idle";
  const favoriteEndpointKeySet = useMemo(
    () => new Set(favoriteEndpointKeys),
    [favoriteEndpointKeys],
  );
  const favoriteEndpointCount = useMemo(
    () =>
      endpoints.filter((endpoint) =>
        favoriteEndpointKeySet.has(
          getEndpointFavoriteKey(endpoint.method, endpoint.path),
        ),
      ).length,
    [endpoints, favoriteEndpointKeySet],
  );
  const { responseFilteredEndpoints, visibleEndpoints } = useMemo(() => {
    const normalizedFilter = endpointFilter.trim().toLowerCase();
    const filteredEndpoints = normalizedFilter
      ? endpoints.filter(
          (endpoint) =>
            endpoint.method.toLowerCase().includes(normalizedFilter) ||
            endpoint.path.toLowerCase().includes(normalizedFilter) ||
            endpoint.summary.toLowerCase().includes(normalizedFilter) ||
            endpoint.operationId.toLowerCase().includes(normalizedFilter) ||
            endpoint.parameters.some(
              (parameter) =>
                parameter.name.toLowerCase().includes(normalizedFilter) ||
                parameter.description.toLowerCase().includes(normalizedFilter),
            ) ||
            endpoint.tags.some((tag) =>
              tag.toLowerCase().includes(normalizedFilter),
            ) ||
            endpoint.securityRequirements.some((requirement) =>
              requirement.toLowerCase().includes(normalizedFilter),
            ),
        )
      : endpoints;
    const methodFilteredEndpoints =
      activeMethod === "all"
        ? filteredEndpoints
        : filteredEndpoints.filter(
            (endpoint) => endpoint.method === activeMethod,
          );
    const tagFilteredEndpoints =
      activeTag === "all"
        ? methodFilteredEndpoints
        : methodFilteredEndpoints.filter((endpoint) =>
            endpoint.tags.includes(activeTag),
          );
    const favoriteFilteredEndpoints = showFavoriteEndpointsOnly
      ? tagFilteredEndpoints.filter((endpoint) =>
          favoriteEndpointKeySet.has(
            getEndpointFavoriteKey(endpoint.method, endpoint.path),
          ),
        )
      : tagFilteredEndpoints;
    const traitFilteredEndpoints = filterEndpointsByTrait(
      favoriteFilteredEndpoints,
      endpointTraitFilter,
    );
    const responseFilteredEndpoints = filterEndpointsByResponse(
      traitFilteredEndpoints,
      endpointResponseFilter,
    );

    return {
      responseFilteredEndpoints,
      visibleEndpoints: sortEndpoints(responseFilteredEndpoints, endpointSort),
    };
  }, [
    activeMethod,
    activeTag,
    endpointFilter,
    endpointResponseFilter,
    endpointSort,
    endpointTraitFilter,
    endpoints,
    favoriteEndpointKeySet,
    showFavoriteEndpointsOnly,
  ]);
  const collapsedEndpointKeySet = new Set(collapsedEndpointKeys);
  const visibleEndpointKeys = visibleEndpoints.map((endpoint) =>
    getEndpointFavoriteKey(endpoint.method, endpoint.path),
  );
  const endpointInventorySignature = JSON.stringify([
    parseResult.ok
      ? [parseResult.value.title, parseResult.value.version]
      : null,
    endpointFilterViewSignature,
    visibleEndpointKeys,
  ]);
  const endpointInventoryExportStatus =
    endpointInventoryExportFeedback?.signature === endpointInventorySignature
      ? endpointInventoryExportFeedback.status
      : "idle";
  const allVisibleEndpointsCollapsed =
    visibleEndpointKeys.length > 0 &&
    visibleEndpointKeys.every((key) => collapsedEndpointKeySet.has(key));
  const hasActiveEndpointFilters =
    Boolean(endpointFilter) ||
    selectedMethod !== "all" ||
    selectedTag !== "all" ||
    showFavoriteEndpointsOnly ||
    endpointTraitFilter !== "all" ||
    endpointResponseFilter !== "all";
  const isSchemaCopied =
    copiedSchemaText !== null && copiedSchemaText === schemaText;
  const hasUnsavedAuthenticatedChanges =
    isAuthenticated && schemaText !== persistedSchemaText;
  const shouldWarnBeforeUnload =
    hasUnsavedAuthenticatedChanges ||
    (!isAuthenticated &&
      (draftStatus === "pending" || draftStatus === "failed"));

  useLayoutEffect(() => {
    const editor = editorRef.current;

    if (!editor) {
      return;
    }

    editor.style.height = "auto";
    editor.style.height = `${Math.max(editor.scrollHeight, 430)}px`;

    const pendingSelection = pendingEditorSelectionRef.current;

    if (pendingSelection) {
      editor.setSelectionRange(pendingSelection.start, pendingSelection.end);
      pendingEditorSelectionRef.current = null;
    }

    editorSelectionRef.current = {
      end: editor.selectionEnd,
      start: editor.selectionStart,
    };

    setSelectedCharacterCount(
      getSelectedCharacterCount(
        editor.value,
        editor.selectionStart,
        editor.selectionEnd,
      ),
    );
  }, [editorFontSize, isWordWrapEnabled, schemaText]);

  useEffect(() => {
    const storedWordWrapPreference = readEditorWordWrapPreference();
    const storedFontSizePreference = readEditorFontSizePreference();
    const storedIndentSizePreference = readEditorIndentSizePreference();
    const storedSearchMatchCasePreference =
      readEditorSearchMatchCasePreference();
    const storedSearchWholeWordPreference =
      readEditorSearchWholeWordPreference();
    const storedEndpointSortPreference = readEndpointSortPreference();
    const storedEndpointFavorites = readEndpointFavorites();
    const storedCollapsedEndpointKeys = readCollapsedEndpointKeys();
    const sharedEndpointView = readEndpointFilterView(window.location.href);
    const storedSchemaComparisonBaseline = readSchemaComparisonBaseline();
    const storedRequestEnvironmentSettings = readRequestEnvironmentSettings();
    const storedRequestExecutionMode = readRequestExecutionMode();
    const storedMockResponseDelay = readMockResponseDelay();
    const storedRequestPresets = readRequestPresets();
    let cancelled = false;

    queueMicrotask(() => {
      if (!cancelled) {
        setIsWordWrapEnabled(storedWordWrapPreference);
        setEditorFontSize(storedFontSizePreference);
        setEditorIndentSize(storedIndentSizePreference);
        setIsSchemaSearchCaseSensitive(storedSearchMatchCasePreference);
        setIsSchemaSearchWholeWord(storedSearchWholeWordPreference);
        setEndpointFilter(sharedEndpointView.search ?? "");
        setEndpointSort(
          sharedEndpointView.sort ?? storedEndpointSortPreference,
        );
        setEndpointTraitFilter(sharedEndpointView.trait ?? "all");
        setEndpointResponseFilter(sharedEndpointView.response ?? "all");
        setFavoriteEndpointKeys(storedEndpointFavorites);
        setCollapsedEndpointKeys(storedCollapsedEndpointKeys);
        setShowFavoriteEndpointsOnly(sharedEndpointView.favoritesOnly ?? false);
        setSelectedMethod(sharedEndpointView.method ?? "all");
        setSelectedTag(sharedEndpointView.tag ?? "all");
        setSchemaComparisonBaseline(storedSchemaComparisonBaseline);
        setRequestEnvironmentSettings(storedRequestEnvironmentSettings);
        setRequestExecutionMode(storedRequestExecutionMode);
        setMockResponseDelayMs(storedMockResponseDelay);
        setRequestPresets(storedRequestPresets);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(
    () => () => {
      remoteImportAbortControllerRef.current?.abort();
    },
    [],
  );

  useEffect(() => {
    function handleEndpointSearchShortcut(event: KeyboardEvent) {
      const filterInput = endpointFilterInputRef.current;

      if (
        !filterInput ||
        event.defaultPrevented ||
        !isEndpointSearchShortcut(event) ||
        isEditableShortcutTarget(event.target)
      ) {
        return;
      }

      event.preventDefault();
      filterInput.focus();
    }

    window.addEventListener("keydown", handleEndpointSearchShortcut);

    return () => {
      window.removeEventListener("keydown", handleEndpointSearchShortcut);
    };
  }, []);

  useEffect(() => {
    if (!shouldWarnBeforeUnload) {
      return;
    }

    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [shouldWarnBeforeUnload]);

  useEffect(() => {
    if (isAuthenticated || hasEditedSchemaRef.current) {
      return;
    }

    const draft = readSchemaDraft();

    if (!draft) {
      return;
    }

    let cancelled = false;

    queueMicrotask(() => {
      if (!cancelled && !hasEditedSchemaRef.current) {
        setSchemaText(draft);
        setEditorCursor({ column: 1, line: 1 });
        setDraftStatus("saved");
      }
    });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated || !hasEditedSchemaRef.current) {
      return;
    }

    const saved = saveSchemaDraft(debouncedSchemaText);
    let cancelled = false;

    queueMicrotask(() => {
      if (!cancelled) {
        setDraftStatus(saved ? "saved" : "failed");
      }
    });

    return () => {
      cancelled = true;
    };
  }, [debouncedSchemaText, isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    hasEditedSchemaRef.current = false;

    const stagedSchema = takeStagedSavedSchemaForEditor();
    let cancelled = false;

    if (stagedSchema) {
      lastSavedSchemaRef.current = stagedSchema;
      queueMicrotask(() => {
        if (!cancelled) {
          setPersistedSchemaText(stagedSchema.schemaText);
          setSchemaText(stagedSchema.schemaText);
          setEditorCursor({ column: 1, line: 1 });
        }
      });

      return () => {
        cancelled = true;
      };
    }

    const savedSchema = readSavedSchema();

    if (savedSchema) {
      lastSavedSchemaRef.current = null;
      queueMicrotask(() => {
        if (!cancelled) {
          setPersistedSchemaText(savedSchema);
          setSchemaText(savedSchema);
          setEditorCursor({ column: 1, line: 1 });
        }
      });

      return () => {
        cancelled = true;
      };
    }

    // The server round-trip below can take long enough for the user to
    // start typing before it resolves; applying it unconditionally would
    // silently discard whatever they'd already typed in the meantime.
    void readServerSavedSchemas().then((savedSchemas) => {
      if (cancelled || hasEditedSchemaRef.current) {
        return;
      }

      const latestSchema = savedSchemas[0];

      if (latestSchema) {
        lastSavedSchemaRef.current = latestSchema;
        setPersistedSchemaText(latestSchema.schemaText);
        setSchemaText(latestSchema.schemaText);
        setEditorCursor({ column: 1, line: 1 });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  function markSchemaEdited() {
    invalidateActiveSchemaImport();
    hasEditedSchemaRef.current = true;
    setActiveSchemaMatchIndex(-1);

    if (!isAuthenticated) {
      setDraftStatus("pending");
    }
  }

  function applySchemaFormatting(switchFormat: boolean) {
    // Parse the live editor value here instead of the debounced preview value.
    // Otherwise, a quick click after typing could restore an older document.
    const currentParseResult = parseOpenApiSchema(schemaText);

    if (!currentParseResult.ok) {
      return;
    }

    const currentFormat = currentParseResult.value.format;
    const outputFormat: SchemaFormat = switchFormat
      ? currentFormat === "yaml"
        ? "json"
        : "yaml"
      : currentFormat;
    const formattedSchema = formatOpenApiSchema(
      currentParseResult.value.schema,
      outputFormat,
      schemaText,
    );

    if (formattedSchema === schemaText) {
      return;
    }

    markSchemaEdited();
    pendingEditorSelectionRef.current = { end: 0, start: 0 };
    setSchemaText(formattedSchema);
    setEditorCursor({ column: 1, line: 1 });
    setCopiedSchemaText(null);
    setSaveMessage("");
    setSchemaActionError("");
    setImportError("");
  }

  function handleFormatSchema() {
    applySchemaFormatting(false);
  }

  function handleFormatSwitch() {
    applySchemaFormatting(true);
  }

  function handleDownloadSchema() {
    const currentParseResult = parseOpenApiSchema(schemaText);
    const downloaded = downloadSchemaFile(
      schemaText,
      currentParseResult.ok ? currentParseResult.value.title : "openapi-schema",
      currentParseResult.ok
        ? currentParseResult.value.format
        : currentParseResult.format,
    );

    setCopiedSchemaText(null);

    if (downloaded) {
      setSchemaActionError("");
      setSaveMessage(t("workspace.schemaDownloadStarted"));
    } else {
      setSaveMessage("");
      setSchemaActionError(t("workspace.schemaDownloadFailed"));
    }
  }

  async function handleCopySchema() {
    setCopiedSchemaText(null);
    setSaveMessage("");
    setSchemaActionError("");
    const schemaToCopy = schemaText;
    const copied = await writeTextToClipboard(schemaToCopy);

    if (editorRef.current?.value !== schemaToCopy) {
      return;
    }

    if (copied) {
      setCopiedSchemaText(schemaToCopy);
    } else {
      setSchemaActionError(t("workspace.schemaCopyFailed"));
    }
  }

  function handleImportClick() {
    fileInputRef.current?.click();
  }

  function cancelRemoteSchemaImport() {
    const abortController = remoteImportAbortControllerRef.current;

    if (abortController) {
      abortController.abort();
      remoteImportAbortControllerRef.current = null;
      setIsRemoteImporting(false);
    }
  }

  function invalidateActiveSchemaImport() {
    schemaImportSequenceRef.current += 1;
    cancelRemoteSchemaImport();
  }

  function replaceEditorSchema(nextSchemaText: string) {
    markSchemaEdited();
    // A replacement is a different document, so the next save must create a
    // new record instead of overwriting whatever was last saved.
    lastSavedSchemaRef.current = null;
    pendingEditorSelectionRef.current = { end: 0, start: 0 };
    editorSelectionRef.current = { end: 0, start: 0 };
    setSchemaText(nextSchemaText);
    setEditorCursor({ column: 1, line: 1 });
    setSelectedCharacterCount(0);
    setCopiedSchemaText(null);
    setSaveMessage("");
    setSchemaActionError("");
    setImportError("");
    setRemoteImportError("");
  }

  function applyImportedSchema(
    importedSchemaText: string,
    importDetails: { byteSize: number; fileName: string },
  ) {
    replaceEditorSchema(importedSchemaText);
    setSaveMessage(
      t("workspace.schemaImported", {
        file: importDetails.fileName,
        size: String(importDetails.byteSize),
      }),
    );
  }

  function handleApplyOpenApiUpgrade(
    upgradedText: string,
    target: OpenApiUpgradeTarget,
    checkpointSaved: boolean,
  ) {
    replaceEditorSchema(upgradedText);
    setSaveMessage(
      t(
        checkpointSaved
          ? "workspace.upgradeApplied"
          : "workspace.upgradeAppliedWithoutCheckpoint",
        { version: target },
      ),
    );
  }

  function handleRestoreSchemaCheckpoint(checkpoint: SchemaCheckpoint) {
    if (checkpoint.schemaText !== schemaText) {
      replaceEditorSchema(checkpoint.schemaText);
    }
  }

  function readSchemaFile(file: File) {
    cancelRemoteSchemaImport();
    const importSequence = ++schemaImportSequenceRef.current;

    setImportError("");
    setRemoteImportError("");
    setIsRemoteImportOpen(false);

    if (
      shouldConfirmSchemaImport(file.size) &&
      !window.confirm(t("workspace.confirmLargeImport"))
    ) {
      return;
    }

    const importDetails = getSchemaImportDetails(file);
    const reader = new FileReader();

    setSaveMessage("");
    setSchemaActionError("");

    reader.onload = () => {
      if (importSequence !== schemaImportSequenceRef.current) {
        return;
      }

      if (typeof reader.result !== "string") {
        setImportError(t("workspace.errors.fileReadFailed"));
        return;
      }

      applyImportedSchema(reader.result, importDetails);
    };
    reader.onerror = () => {
      if (importSequence === schemaImportSequenceRef.current) {
        setImportError(t("workspace.errors.fileReadFailed"));
      }
    };
    reader.readAsText(file);
  }

  async function handleRemoteSchemaImport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isRemoteImporting) {
      return;
    }

    cancelRemoteSchemaImport();
    const importSequence = ++schemaImportSequenceRef.current;
    const abortController = new AbortController();

    remoteImportAbortControllerRef.current = abortController;
    setIsRemoteImporting(true);
    setRemoteImportError("");
    setImportError("");
    setSaveMessage("");
    setSchemaActionError("");

    try {
      const result = await importSchemaFromUrl(
        remoteImportUrl,
        abortController.signal,
      );

      if (
        importSequence !== schemaImportSequenceRef.current ||
        remoteImportAbortControllerRef.current !== abortController
      ) {
        return;
      }

      applyImportedSchema(result.schemaText, result);
      setRemoteImportUrl(result.sourceUrl);
      setIsRemoteImportOpen(false);
    } catch (error) {
      if (
        abortController.signal.aborted ||
        (typeof error === "object" &&
          error !== null &&
          "name" in error &&
          error.name === "AbortError")
      ) {
        return;
      }

      const remoteError =
        error instanceof RemoteSchemaImportError
          ? error
          : new RemoteSchemaImportError("fetch-failed");

      setRemoteImportError(
        t(remoteSchemaImportErrorKeys[remoteError.code], {
          status:
            remoteError.status === null ? "?" : String(remoteError.status),
        }),
      );
    } finally {
      if (remoteImportAbortControllerRef.current === abortController) {
        remoteImportAbortControllerRef.current = null;
        setIsRemoteImporting(false);
      }
    }
  }

  function handleRemoteImportPanelToggle() {
    if (isRemoteImportOpen) {
      invalidateActiveSchemaImport();
    }

    setIsRemoteImportOpen((isOpen) => !isOpen);
    setRemoteImportError("");
  }

  function handleFileSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (file) {
      readSchemaFile(file);
    }
  }

  function handleEditorFileDrag(event: ReactDragEvent<HTMLTextAreaElement>) {
    if (!event.dataTransfer.types.includes("Files")) {
      return;
    }

    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    setIsDraggingSchemaFile(true);
  }

  function handleEditorFileDragLeave() {
    setIsDraggingSchemaFile(false);
  }

  function handleEditorFileDrop(event: ReactDragEvent<HTMLTextAreaElement>) {
    if (!event.dataTransfer.types.includes("Files")) {
      return;
    }

    event.preventDefault();
    setIsDraggingSchemaFile(false);

    const file = event.dataTransfer.files[0];

    if (file) {
      readSchemaFile(file);
    }
  }

  function handleResetEditor() {
    if (!window.confirm(t("workspace.resetEditorConfirm"))) {
      return;
    }

    invalidateActiveSchemaImport();
    clearSchemaDraft();
    hasEditedSchemaRef.current = isAuthenticated;
    setDraftStatus("idle");
    lastSavedSchemaRef.current = null;
    setSchemaText(DEFAULT_OPENAPI_SCHEMA);
    setEditorCursor({ column: 1, line: 1 });
    setSelectedCharacterCount(0);
    editorRef.current?.setSelectionRange(0, 0);
    editorSelectionRef.current = { end: 0, start: 0 };
    setCopiedSchemaText(null);
    setSaveMessage("");
    setSchemaActionError("");
    setImportError("");
    setIsRemoteImportOpen(false);
    setRemoteImportError("");
    setRemoteImportUrl("");
    setSchemaSearch("");
    setActiveSchemaMatchIndex(-1);
    setEndpointFilter("");
    setEndpointResponseFilter("all");
    setEndpointTraitFilter("all");
    setShowFavoriteEndpointsOnly(false);
    setSelectedMethod("all");
    setSelectedTag("all");
    setSelectedServerUrl("");
    setServerOverrideInput("");
    setServerUrlOverride("");
    setServerOverrideError(false);
    setFavoriteSaveError(false);
    setEndpointCollapseSaveError(false);
    setSchemaComparisonCaptureError(false);
  }

  function handleResetEndpointFilters() {
    setEndpointFilter("");
    setEndpointResponseFilter("all");
    setEndpointTraitFilter("all");
    setShowFavoriteEndpointsOnly(false);
    setSelectedMethod("all");
    setSelectedTag("all");
  }

  async function handleCopyEndpointFilterViewLink() {
    const copied = await writeTextToClipboard(
      createEndpointFilterViewLink(window.location.href, endpointFilterView),
    );

    setEndpointViewLinkCopyFeedback({
      signature: endpointFilterViewSignature,
      status: copied ? "success" : "error",
    });
  }

  function handleExportEndpointInventory() {
    if (!parseResult.ok || visibleEndpoints.length === 0) {
      return;
    }

    const downloaded = downloadEndpointInventoryFile(visibleEndpoints, {
      title: parseResult.value.title,
      version: parseResult.value.version,
    });

    setEndpointInventoryExportFeedback({
      signature: endpointInventorySignature,
      status: downloaded ? "success" : "error",
    });
  }

  function handleToggleEndpointFavorite(endpoint: EndpointSummary) {
    const nextFavorites = toggleEndpointFavorite(
      favoriteEndpointKeys,
      endpoint.method,
      endpoint.path,
    );

    setFavoriteEndpointKeys(nextFavorites);
    setFavoriteSaveError(!saveEndpointFavorites(nextFavorites));
  }

  function handleCollapsedEndpointKeysChange(nextKeys: string[]) {
    setCollapsedEndpointKeys(nextKeys);
    setEndpointCollapseSaveError(!saveCollapsedEndpointKeys(nextKeys));
  }

  function handleToggleEndpointCollapsed(endpoint: EndpointSummary) {
    handleCollapsedEndpointKeysChange(
      toggleCollapsedEndpointKey(
        collapsedEndpointKeys,
        endpoint.method,
        endpoint.path,
      ),
    );
  }

  function handleToggleVisibleEndpointDetails() {
    handleCollapsedEndpointKeysChange(
      setEndpointKeysCollapsed(
        collapsedEndpointKeys,
        visibleEndpointKeys,
        !allVisibleEndpointsCollapsed,
      ),
    );
  }

  function handleSetSchemaComparisonBaseline() {
    const currentParseResult = parseOpenApiSchema(schemaText);

    if (!currentParseResult.ok) {
      setSchemaComparisonCaptureError(true);
      return;
    }

    const baseline = createSchemaComparisonBaseline(
      currentParseResult.value.endpoints,
      {
        title: currentParseResult.value.title,
        version: currentParseResult.value.version,
      },
    );

    setSchemaComparisonBaseline(baseline);
    setSchemaComparisonCaptureError(false);
    setSchemaComparisonStorageError(!saveSchemaComparisonBaseline(baseline));
  }

  function handleClearSchemaComparisonBaseline() {
    setSchemaComparisonBaseline(null);
    setSchemaComparisonCaptureError(false);
    setSchemaComparisonStorageError(!clearSchemaComparisonBaseline());
  }

  function handleSelectAuditEndpoint(method: string, path: string) {
    const endpointAnchor = getEndpointAnchor(method, path);
    const endpointKey = getEndpointFavoriteKey(method, path);

    if (collapsedEndpointKeySet.has(endpointKey)) {
      handleCollapsedEndpointKeysChange(
        setEndpointKeysCollapsed(collapsedEndpointKeys, [endpointKey], false),
      );
    }

    setEndpointFilter(path);
    setEndpointResponseFilter("all");
    setEndpointTraitFilter("all");
    setShowFavoriteEndpointsOnly(false);
    setSelectedMethod(method);
    setSelectedTag("all");
    window.history.replaceState(null, "", `#${endpointAnchor}`);
    window.setTimeout(() => {
      document
        .getElementById(endpointAnchor)
        ?.scrollIntoView?.({ behavior: "smooth", block: "start" });
    }, 0);
  }

  function handleApplyServerOverride(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const serverUrl = serverOverrideInput.trim();

    if (!isPublicHttpServerUrl(serverUrl)) {
      setServerOverrideError(true);
      return;
    }

    setServerOverrideInput(serverUrl);
    setServerUrlOverride(serverUrl);
    setServerOverrideError(false);
  }

  function handleClearServerOverride() {
    setServerOverrideInput("");
    setServerUrlOverride("");
    setServerOverrideError(false);
  }

  function handleDeclaredServerChange(serverUrl: string) {
    setSelectedServerUrl(serverUrl);
    handleClearServerOverride();
  }

  function handleRequestEnvironmentSettingsChange(
    settings: RequestEnvironmentSettings,
  ) {
    setRequestEnvironmentSettings(settings);
    setRequestEnvironmentStorageError(
      !saveRequestEnvironmentSettings(settings),
    );
  }

  function handleRequestExecutionModeChange(mode: RequestExecutionMode) {
    setRequestExecutionMode(mode);
    setRequestExecutionModeStorageError(!saveRequestExecutionMode(mode));
  }

  function handleMockResponseDelayChange(delayMs: MockResponseDelayMs) {
    setMockResponseDelayMs(delayMs);
    setRequestExecutionModeStorageError(!saveMockResponseDelay(delayMs));
  }

  function handleSaveRequestPreset(preset: RequestPreset) {
    const nextPresets = upsertRequestPreset(requestPresets, preset);

    setRequestPresets(nextPresets);
    return saveRequestPresets(nextPresets);
  }

  function handleDeleteRequestPreset(presetId: string) {
    const nextPresets = removeRequestPreset(requestPresets, presetId);

    setRequestPresets(nextPresets);
    return saveRequestPresets(nextPresets);
  }

  function handleEditorSelection(event: SyntheticEvent<HTMLTextAreaElement>) {
    const editor = event.currentTarget;

    editorSelectionRef.current = {
      end: editor.selectionEnd,
      start: editor.selectionStart,
    };
    setEditorCursor(getTextPosition(editor.value, editor.selectionStart));
    setSelectedCharacterCount(
      getSelectedCharacterCount(
        editor.value,
        editor.selectionStart,
        editor.selectionEnd,
      ),
    );
  }

  function handleWordWrapChange(event: ChangeEvent<HTMLInputElement>) {
    updateWordWrapPreference(event.currentTarget.checked);
  }

  function handleEditorFontSizeChange(event: ChangeEvent<HTMLSelectElement>) {
    const fontSize = event.currentTarget.value as EditorFontSize;

    setEditorFontSize(fontSize);
    saveEditorFontSizePreference(fontSize);
  }

  function handleEditorIndentSizeChange(event: ChangeEvent<HTMLSelectElement>) {
    const indentSize = Number(event.currentTarget.value) as EditorIndentSize;

    setEditorIndentSize(indentSize);
    saveEditorIndentSizePreference(indentSize);
  }

  function handleLineEndingChange(event: ChangeEvent<HTMLSelectElement>) {
    const lineEnding = event.currentTarget.value;
    const editor = editorRef.current;

    if (!editor || (lineEnding !== "lf" && lineEnding !== "crlf")) {
      return;
    }

    const normalizedLineEnding: NormalizedLineEnding = lineEnding;
    const currentSelection = editorSelectionRef.current;
    const selectionStartPosition = getTextPosition(
      editor.value,
      currentSelection.start,
    );
    const selectionEndPosition = getTextPosition(
      editor.value,
      currentSelection.end,
    );
    const nextSchemaText = normalizeTextLineEndings(
      schemaText,
      normalizedLineEnding,
    );

    if (nextSchemaText === schemaText) {
      return;
    }

    const nextEditorValue = normalizeTextLineEndings(nextSchemaText, "lf");
    const selectionStart = getTextOffset(
      nextEditorValue,
      selectionStartPosition,
    );
    const selectionEnd = getTextOffset(nextEditorValue, selectionEndPosition);

    markSchemaEdited();
    pendingEditorSelectionRef.current = {
      end: selectionEnd,
      start: selectionStart,
    };
    setSchemaText(nextSchemaText);
    setEditorCursor(getTextPosition(nextEditorValue, selectionStart));
    setSelectedCharacterCount(
      getSelectedCharacterCount(nextEditorValue, selectionStart, selectionEnd),
    );
    setCopiedSchemaText(null);
    setSaveMessage("");
    setSchemaActionError("");
    setImportError("");
  }

  function updateWordWrapPreference(enabled: boolean) {
    setIsWordWrapEnabled(enabled);
    saveEditorWordWrapPreference(enabled);
  }

  function focusSchemaSearch(query: string | null = null) {
    const input = schemaSearchInputRef.current;

    if (input) {
      const shouldUpdateQuery = query !== null && query !== schemaSearch;

      if (shouldUpdateQuery) {
        setSchemaSearch(query);
        setActiveSchemaMatchIndex(-1);
      }

      input.focus();
      input.select();

      if (shouldUpdateQuery) {
        queueMicrotask(() => {
          if (schemaSearchInputRef.current === input) {
            input.select();
          }
        });
      }
    }
  }

  function navigateSchemaSearch(direction: TextSearchDirection) {
    const editor = editorRef.current;

    if (!editor) {
      return;
    }

    const currentSelection = editorSelectionRef.current;
    const matchIndex = getNextTextMatchIndex(
      schemaSearchMatches,
      currentSelection.start,
      currentSelection.end,
      direction,
    );
    const match = schemaSearchMatches[matchIndex];

    if (!match) {
      setActiveSchemaMatchIndex(-1);
      return;
    }

    editor.focus();
    editor.setSelectionRange(match.start, match.end);
    editorSelectionRef.current = { end: match.end, start: match.start };
    setEditorCursor(getTextPosition(editor.value, match.start));
    setSelectedCharacterCount(
      getSelectedCharacterCount(editor.value, match.start, match.end),
    );
    setActiveSchemaMatchIndex(matchIndex);
    schemaSearchInputRef.current?.focus();
  }

  function handleSchemaSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigateSchemaSearch("next");
  }

  function handleSchemaSearchKeyDown(
    event: ReactKeyboardEvent<HTMLInputElement>,
  ) {
    const navigationDirection = getSchemaSearchNavigationDirection(event);

    if (navigationDirection) {
      event.preventDefault();
      navigateSchemaSearch(navigationDirection);
      return;
    }

    if (!isCancelRequestShortcut(event)) {
      return;
    }

    event.preventDefault();
    setSchemaSearch("");
    setActiveSchemaMatchIndex(-1);

    const editor = editorRef.current;
    const currentSelection = editorSelectionRef.current;

    if (editor) {
      editor.focus();
      editor.setSelectionRange(currentSelection.start, currentSelection.end);
    }
  }

  function handleGoToLine(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const editor = editorRef.current;
    const input = goToLineInputRef.current;

    if (!editor || !input) {
      return;
    }

    const requestedLine = Number(input.value);
    const line = Number.isFinite(requestedLine)
      ? Math.min(Math.max(Math.trunc(requestedLine), 1), schemaStats.lineCount)
      : 1;
    const offset = getTextOffset(schemaEditorText, { column: 1, line });

    input.value = String(line);
    editor.focus();
    editor.setSelectionRange(offset, offset);
    editorSelectionRef.current = { end: offset, start: offset };
    setEditorCursor(getTextPosition(schemaEditorText, offset));
    setSelectedCharacterCount(0);
  }

  function handleEditorKeyDown(event: ReactKeyboardEvent<HTMLTextAreaElement>) {
    if (isComposingKeyboardEvent(event)) return;

    if (isDownloadSchemaShortcut(event)) {
      event.preventDefault();
      handleDownloadSchema();
      return;
    }

    if (isSaveSchemaShortcut(event)) {
      event.preventDefault();

      if (isAuthenticated) {
        handleSaveSchema();
      }

      return;
    }

    if (isFindInSchemaShortcut(event)) {
      event.preventDefault();
      focusSchemaSearch(
        getSearchQueryFromSelection(
          event.currentTarget.value,
          event.currentTarget.selectionStart,
          event.currentTarget.selectionEnd,
        ),
      );
      return;
    }

    if (isImportSchemaShortcut(event)) {
      event.preventDefault();
      handleImportClick();
      return;
    }

    const searchNavigationDirection = getSchemaSearchNavigationDirection(event);

    if (schemaSearch && event.key === "F3" && searchNavigationDirection) {
      event.preventDefault();
      navigateSchemaSearch(searchNavigationDirection);
      return;
    }

    if (isFormatSchemaShortcut(event)) {
      event.preventDefault();
      handleFormatSchema();
      return;
    }

    if (isToggleWordWrapShortcut(event)) {
      event.preventDefault();
      updateWordWrapPreference(!isWordWrapEnabled);
      return;
    }

    if (isGoToLineShortcut(event)) {
      event.preventDefault();

      const input = goToLineInputRef.current;

      if (input) {
        input.value = String(editorCursor.line);
        input.focus();
      }

      return;
    }

    if (event.key !== "Tab") {
      return;
    }

    event.preventDefault();

    const editor = event.currentTarget;
    const result = changeTextIndentation(
      editor.value,
      editor.selectionStart,
      editor.selectionEnd,
      event.shiftKey,
      editorIndentSize,
    );

    setEditorCursor(getTextPosition(result.value, result.selectionStart));
    editorSelectionRef.current = {
      end: result.selectionEnd,
      start: result.selectionStart,
    };
    setSelectedCharacterCount(
      getSelectedCharacterCount(
        result.value,
        result.selectionStart,
        result.selectionEnd,
      ),
    );

    if (result.value === editor.value) {
      editor.setSelectionRange(result.selectionStart, result.selectionEnd);
      return;
    }

    markSchemaEdited();
    pendingEditorSelectionRef.current = {
      end: result.selectionEnd,
      start: result.selectionStart,
    };
    setSchemaText(
      detectedLineEnding === "crlf"
        ? normalizeTextLineEndings(result.value, "crlf")
        : result.value,
    );
    setCopiedSchemaText(null);
    setSaveMessage("");
    setSchemaActionError("");
    setImportError("");
  }

  function handleSaveSchema() {
    if (!isAuthenticated) {
      return;
    }

    // Keep the persisted text and its metadata on the same revision even
    // when save is triggered before the debounced preview has caught up.
    const currentParseResult = parseOpenApiSchema(schemaText);

    if (!currentParseResult.ok) {
      return;
    }

    const savedSchema = saveSchema(schemaText, {
      createdAt: lastSavedSchemaRef.current?.createdAt,
      format: currentParseResult.value.format,
      id: lastSavedSchemaRef.current?.id,
      title: currentParseResult.value.title,
      version: currentParseResult.value.version,
    });

    if (savedSchema) {
      lastSavedSchemaRef.current = savedSchema;
      setPersistedSchemaText(schemaText);
      clearSchemaDraft();
      setDraftStatus("idle");
      void saveServerSchemaRecord(savedSchema);
      setSchemaActionError("");
      setSaveMessage(t("workspace.schemaSaved"));
    } else {
      setSaveMessage("");
      setSchemaActionError(t("workspace.schemaSaveFailed"));
    }

    setCopiedSchemaText(null);
  }

  function handleGoToSchemaError() {
    if (parseResult.ok || !parseResult.errorPosition) {
      return;
    }

    const editor = editorRef.current;

    if (!editor) {
      return;
    }

    const offset = Math.min(
      parseResult.errorPosition.offset,
      schemaText.length,
    );

    editor.focus();
    editor.setSelectionRange(offset, offset);
    editorSelectionRef.current = { end: offset, start: offset };
    setEditorCursor(getTextPosition(schemaText, offset));
    setSelectedCharacterCount(0);
  }

  function handleRevealExample(
    pointer: string,
    target: "key" | "value" = "value",
  ) {
    const editor = editorRef.current;
    const range = findJsonPointerSourceRange(schemaEditorText, pointer, {
      target,
    });

    if (!editor || !range) {
      return false;
    }

    const start = Math.min(range.start, schemaEditorText.length);
    const end = Math.min(Math.max(range.end, start), schemaEditorText.length);

    editor.focus();
    editor.setSelectionRange(start, end);
    editorSelectionRef.current = { end, start };
    setEditorCursor(getTextPosition(schemaEditorText, start));
    setSelectedCharacterCount(
      getSelectedCharacterCount(schemaEditorText, start, end),
    );

    return true;
  }

  function getSchemaErrorMessage(error: string) {
    const errorKey = schemaErrorKeys[error];

    return errorKey ? t(errorKey) : error;
  }

  useLayoutEffect(() => {
    toolHandlersRef.current = {
      applyDocument: (text) => {
        invalidateActiveSchemaImport();
        replaceEditorSchema(text);
      },
      applyUpgrade: handleApplyOpenApiUpgrade,
      getSchemaText: () => schemaText,
      revealLocation: handleRevealExample,
      selectEndpoint: handleSelectAuditEndpoint,
    };
  });

  const workspaceTools: WorkspaceTool[] = parseResult.ok
    ? [
        { group: "testing", id: "workspace-tool-routing", label: "rt.title" },
        {
          group: "testing",
          id: "workspace-tool-reliability",
          label: "rl.title",
        },
        { group: "testing", id: "workspace-tool-mutations", label: "mt.title" },
        {
          group: "testing",
          id: "workspace-tool-combinatorial",
          label: "ct.title",
        },
        {
          group: "testing",
          id: "workspace-tool-decisions",
          label: "decision.title",
        },
        {
          group: "testing",
          id: "workspace-tool-consistency",
          label: "consistency.title",
        },
        {
          group: "testing",
          id: "workspace-tool-data-query",
          label: "dataQuery.title",
        },
        {
          group: "testing",
          id: "workspace-tool-sagas",
          label: "saga.title",
        },
        {
          group: "testing",
          id: "workspace-tool-event-store",
          label: "eventStore.title",
        },
        {
          group: "testing",
          id: "workspace-tool-flags",
          label: "flag.title",
        },
        {
          group: "testing",
          id: "workspace-tool-queue",
          label: "queue.title",
        },
        {
          group: "testing",
          id: "workspace-tool-slo",
          label: "slo.title",
        },
        {
          group: "testing",
          id: "workspace-tool-sync",
          label: "sync.title",
        },
        {
          group: "testing",
          id: "workspace-tool-transfers",
          label: "transfer.title",
        },
        {
          group: "testing",
          id: "workspace-tool-negotiation",
          label: "neg.title",
        },
        {
          group: "testing",
          id: "workspace-tool-journeys",
          label: "journey.title",
        },
        {
          group: "testing",
          id: "workspace-tool-idempotency",
          label: "idem.title",
        },
        {
          group: "testing",
          id: "workspace-tool-authorization",
          label: "authz.title",
        },
        {
          group: "testing",
          id: "workspace-tool-rate-limits",
          label: "rate.title",
        },
        { group: "quality", id: "workspace-tool-traces", label: "trace.title" },
        {
          group: "quality",
          id: "workspace-tool-funnel",
          label: "funnel.title",
        },
        {
          group: "quality",
          id: "workspace-tool-capacity",
          label: "cap.title",
        },
        { group: "quality", id: "workspace-tool-drift", label: "drift.title" },
        {
          group: "quality",
          id: "workspace-tool-maintenance",
          label: "maint.title",
        },
        {
          group: "testing",
          id: "workspace-tool-cassette",
          label: "tape.title",
        },
        { group: "testing", id: "workspace-tool-webhook", label: "hook.title" },
        { group: "testing", id: "workspace-tool-json-rpc", label: "rpc.title" },
        { group: "testing", id: "workspace-tool-cors", label: "cors.title" },
        { group: "testing", id: "workspace-tool-cache", label: "cache.title" },
        { group: "testing", id: "workspace-tool-oauth", label: "oauth.title" },
        {
          group: "design",
          id: "workspace-tool-soap",
          label: "soap.title",
        },
        {
          group: "testing",
          id: "workspace-tool-collection",
          label: "collection.title",
        },
        {
          group: "testing",
          id: "workspace-tool-streaming",
          label: "streamStudio.title",
        },
        {
          group: "testing",
          id: "workspace-tool-resilience",
          label: "resilience.title",
        },
        {
          group: "quality",
          id: "workspace-tool-jwt",
          label: "jwtStudio.title",
        },
        {
          group: "quality",
          id: "workspace-tool-signatures",
          label: "sig.title",
        },
        {
          group: "testing",
          id: "workspace-tool-websocket",
          label: "wsStudio.title",
        },
        {
          group: "design",
          id: "workspace-tool-designer",
          label: "designer.title",
        },
        {
          group: "design",
          id: "workspace-tool-mapping",
          label: "mappingStudio.title",
        },
        {
          group: "design",
          id: "workspace-tool-protobuf",
          label: "protoStudio.title",
        },
        {
          group: "design",
          id: "workspace-tool-graphql",
          label: "graphqlStudio.title",
        },
        {
          group: "design",
          id: "workspace-tool-localization",
          label: "localeStudio.title",
        },
        {
          group: "design",
          id: "workspace-tool-merge",
          label: "mergeStudio.title",
        },
        {
          group: "design",
          id: "workspace-tool-asyncapi",
          label: "asyncStudio.title",
        },
        {
          group: "testing",
          id: "workspace-tool-matrix",
          label: "matrix.title",
        },
        {
          group: "quality",
          id: "workspace-tool-redaction",
          label: "redaction.title",
        },
        {
          group: "quality",
          id: "workspace-tool-consumers",
          label: "consumer.title",
        },
        {
          group: "testing",
          id: "workspace-tool-sandbox",
          label: "sandbox.title",
        },
        {
          group: "design",
          id: "workspace-tool-checkpoints",
          label: "workspace.toolNavCheckpoints",
        },
        {
          group: "design",
          id: "workspace-tool-migration",
          label: "migration.title",
        },
        {
          group: "design",
          id: "workspace-tool-composer",
          label: "composer.title",
        },
        { group: "design", id: "workspace-tool-bundle", label: "bundle.title" },
        {
          group: "design",
          id: "workspace-tool-discovery",
          label: "discovery.title",
        },
        {
          group: "design",
          id: "workspace-tool-transform",
          label: "transform.title",
        },
        {
          group: "design",
          id: "workspace-tool-overlay",
          label: "overlay.title",
        },
        { group: "design", id: "workspace-tool-mcp", label: "mcp.title" },
        { group: "design", id: "workspace-tool-database", label: "db.title" },
        {
          group: "design",
          id: "workspace-tool-pricing",
          label: "pricing.title",
        },
        { group: "testing", id: "workspace-tool-guard", label: "guard.title" },
        {
          group: "export",
          id: "workspace-tool-console",
          label: "console.title",
        },
        {
          group: "quality",
          id: "workspace-tool-lifecycle",
          label: "lifecycle.title",
        },
        ...(upgradeSource
          ? [
              {
                group: "design",
                id: "workspace-tool-upgrade",
                label: "workspace.toolNavUpgrade",
              } satisfies WorkspaceTool,
            ]
          : []),
        ...(componentRegistryReport &&
        (componentRegistryReport.totalCount > 0 ||
          componentRegistryReport.brokenReferenceCount > 0 ||
          componentRegistryReport.externalReferenceCount > 0)
          ? [
              {
                alertCount: componentRegistryReport.brokenReferenceCount,
                group: "design",
                id: "workspace-tool-components",
                label: "workspace.toolNavComponents",
              } satisfies WorkspaceTool,
            ]
          : []),
        ...(schemaModels.length > 0
          ? [
              {
                group: "design",
                id: "workspace-tool-models",
                label: "workspace.toolNavModels",
              } satisfies WorkspaceTool,
            ]
          : []),
        ...(apiWorkflowReport && apiWorkflowReport.totalLinkCount > 0
          ? [
              {
                group: "design",
                id: "workspace-tool-workflows",
                label: "workspace.toolNavWorkflows",
              } satisfies WorkspaceTool,
            ]
          : []),
        ...(apiEventReport &&
        (apiEventReport.totalOperationCount > 0 ||
          apiEventReport.findings.length > 0)
          ? [
              {
                group: "design",
                id: "workspace-tool-events",
                label: "workspace.toolNavEvents",
              } satisfies WorkspaceTool,
            ]
          : []),
        ...(securitySchemes.length > 0 ||
        securityPostureReport.undefinedSchemeNames.length > 0
          ? [
              {
                alertCount: securityPostureReport.findingCounts.error,
                group: "quality",
                id: "workspace-tool-security",
                label: "workspace.toolNavSecurity",
              } satisfies WorkspaceTool,
            ]
          : []),
        {
          alertCount: schemaAuditReport.issues.filter(
            (issue) => issue.severity === "error",
          ).length,
          group: "quality",
          id: "workspace-tool-audit",
          label: "workspace.toolNavAudit",
        },
        ...(exampleValidationReport && exampleValidationReport.totalCount > 0
          ? [
              {
                alertCount: exampleValidationReport.invalidCount,
                group: "quality",
                id: "workspace-tool-examples",
                label: "workspace.toolNavExamples",
              } satisfies WorkspaceTool,
            ]
          : []),
        {
          group: "quality",
          id: "workspace-tool-style-guide",
          label: "workspace.toolNavStyleGuide",
        },
        {
          group: "quality",
          id: "workspace-tool-changes",
          label: "workspace.toolNavChanges",
        },
        {
          group: "testing",
          id: "workspace-tool-mock-suite",
          label: "workspace.toolNavMockSuite",
        },
        ...(artifactSchema && endpoints.length > 0
          ? [
              {
                group: "testing",
                id: "workspace-tool-coverage",
                label: "workspace.toolNavCoverage",
              } satisfies WorkspaceTool,
            ]
          : []),
        {
          group: "testing",
          id: "workspace-tool-har",
          label: "workspace.toolNavHar",
        },
        {
          group: "testing",
          id: "workspace-tool-test-plan",
          label: "workspace.toolNavTestPlan",
        },
        {
          group: "testing",
          id: "workspace-tool-scenarios",
          label: "scenario.title",
        },
        {
          group: "testing",
          id: "workspace-tool-parity",
          label: "parity.title",
        },
        {
          group: "testing",
          id: "workspace-tool-fixtures",
          label: "fixtures.title",
        },
        {
          group: "testing",
          id: "workspace-tool-benchmark",
          label: "benchmark.title",
        },
        ...(artifactSchema && endpoints.length > 0
          ? ([
              {
                group: "export",
                id: "workspace-tool-postman",
                label: "workspace.toolNavPostman",
              },
              {
                group: "export",
                id: "workspace-tool-slice",
                label: "workspace.toolNavSlice",
              },
              {
                group: "export",
                id: "workspace-tool-typescript",
                label: "workspace.toolNavTypeScript",
              },
              {
                group: "export",
                id: "workspace-tool-code-samples",
                label: "workspace.toolNavCodeSamples",
              },
              {
                group: "export",
                id: "workspace-tool-docs",
                label: "workspace.toolNavDocs",
              },
              {
                group: "export",
                id: "workspace-tool-mock-server",
                label: "workspace.toolNavMockServer",
              },
              {
                group: "testing",
                id: "workspace-tool-smoke-tests",
                label: "workspace.toolNavSmokeTests",
              },
            ] satisfies WorkspaceTool[])
          : []),
      ]
    : [
        { group: "testing", id: "workspace-tool-routing", label: "rt.title" },
        {
          group: "testing",
          id: "workspace-tool-reliability",
          label: "rl.title",
        },
        { group: "testing", id: "workspace-tool-mutations", label: "mt.title" },
        {
          group: "testing",
          id: "workspace-tool-combinatorial",
          label: "ct.title",
        },
        {
          group: "testing",
          id: "workspace-tool-decisions",
          label: "decision.title",
        },
        {
          group: "testing",
          id: "workspace-tool-consistency",
          label: "consistency.title",
        },
        {
          group: "testing",
          id: "workspace-tool-data-query",
          label: "dataQuery.title",
        },
        {
          group: "testing",
          id: "workspace-tool-sagas",
          label: "saga.title",
        },
        {
          group: "testing",
          id: "workspace-tool-event-store",
          label: "eventStore.title",
        },
        {
          group: "testing",
          id: "workspace-tool-flags",
          label: "flag.title",
        },
        {
          group: "testing",
          id: "workspace-tool-queue",
          label: "queue.title",
        },
        {
          group: "testing",
          id: "workspace-tool-slo",
          label: "slo.title",
        },
        {
          group: "testing",
          id: "workspace-tool-sync",
          label: "sync.title",
        },
        {
          group: "testing",
          id: "workspace-tool-transfers",
          label: "transfer.title",
        },
        {
          group: "testing",
          id: "workspace-tool-negotiation",
          label: "neg.title",
        },
        {
          group: "testing",
          id: "workspace-tool-journeys",
          label: "journey.title",
        },
        {
          group: "testing",
          id: "workspace-tool-idempotency",
          label: "idem.title",
        },
        {
          group: "testing",
          id: "workspace-tool-authorization",
          label: "authz.title",
        },
        {
          group: "testing",
          id: "workspace-tool-rate-limits",
          label: "rate.title",
        },
        { group: "quality", id: "workspace-tool-traces", label: "trace.title" },
        {
          group: "quality",
          id: "workspace-tool-funnel",
          label: "funnel.title",
        },
        {
          group: "quality",
          id: "workspace-tool-capacity",
          label: "cap.title",
        },
        { group: "quality", id: "workspace-tool-drift", label: "drift.title" },
        {
          group: "quality",
          id: "workspace-tool-maintenance",
          label: "maint.title",
        },
        {
          group: "testing",
          id: "workspace-tool-cassette",
          label: "tape.title",
        },
        { group: "testing", id: "workspace-tool-webhook", label: "hook.title" },
        { group: "testing", id: "workspace-tool-json-rpc", label: "rpc.title" },
        { group: "testing", id: "workspace-tool-cors", label: "cors.title" },
        { group: "testing", id: "workspace-tool-cache", label: "cache.title" },
        { group: "testing", id: "workspace-tool-oauth", label: "oauth.title" },
        {
          group: "design",
          id: "workspace-tool-soap",
          label: "soap.title",
        },
        {
          group: "testing",
          id: "workspace-tool-collection",
          label: "collection.title",
        },
        {
          group: "testing",
          id: "workspace-tool-streaming",
          label: "streamStudio.title",
        },
        {
          group: "testing",
          id: "workspace-tool-resilience",
          label: "resilience.title",
        },
        {
          group: "quality",
          id: "workspace-tool-jwt",
          label: "jwtStudio.title",
        },
        {
          group: "quality",
          id: "workspace-tool-signatures",
          label: "sig.title",
        },
        {
          group: "testing",
          id: "workspace-tool-websocket",
          label: "wsStudio.title",
        },
        {
          group: "design",
          id: "workspace-tool-designer",
          label: "designer.title",
        },
        {
          group: "design",
          id: "workspace-tool-mapping",
          label: "mappingStudio.title",
        },
        {
          group: "design",
          id: "workspace-tool-protobuf",
          label: "protoStudio.title",
        },
        {
          group: "design",
          id: "workspace-tool-graphql",
          label: "graphqlStudio.title",
        },
        {
          group: "design",
          id: "workspace-tool-localization",
          label: "localeStudio.title",
        },
        {
          group: "design",
          id: "workspace-tool-merge",
          label: "mergeStudio.title",
        },
        {
          group: "design",
          id: "workspace-tool-asyncapi",
          label: "asyncStudio.title",
        },
        {
          group: "testing",
          id: "workspace-tool-matrix",
          label: "matrix.title",
        },
        {
          group: "quality",
          id: "workspace-tool-redaction",
          label: "redaction.title",
        },
        {
          group: "quality",
          id: "workspace-tool-consumers",
          label: "consumer.title",
        },
        {
          group: "testing",
          id: "workspace-tool-sandbox",
          label: "sandbox.title",
        },
        {
          group: "testing",
          id: "workspace-tool-benchmark",
          label: "benchmark.title",
        },
        {
          group: "testing",
          id: "workspace-tool-fixtures",
          label: "fixtures.title",
        },
        {
          group: "testing",
          id: "workspace-tool-parity",
          label: "parity.title",
        },
        {
          group: "design",
          id: "workspace-tool-migration",
          label: "migration.title",
        },
        {
          group: "design",
          id: "workspace-tool-composer",
          label: "composer.title",
        },
        { group: "design", id: "workspace-tool-bundle", label: "bundle.title" },
        {
          group: "design",
          id: "workspace-tool-transform",
          label: "transform.title",
        },
        {
          group: "design",
          id: "workspace-tool-overlay",
          label: "overlay.title",
        },
        { group: "design", id: "workspace-tool-mcp", label: "mcp.title" },
        { group: "design", id: "workspace-tool-database", label: "db.title" },
        {
          group: "design",
          id: "workspace-tool-pricing",
          label: "pricing.title",
        },
        { group: "testing", id: "workspace-tool-guard", label: "guard.title" },
        {
          group: "export",
          id: "workspace-tool-console",
          label: "console.title",
        },
        {
          group: "quality",
          id: "workspace-tool-lifecycle",
          label: "lifecycle.title",
        },
        {
          group: "design",
          id: "workspace-tool-discovery",
          label: "discovery.title",
        },
      ];

  return (
    <section className="swagger-workspace mx-auto grid w-full max-w-[1600px] gap-6">
      <div className="min-h-[560px] min-w-0 overflow-hidden rounded-[28px] border border-[color:var(--color-brand-border)] bg-white shadow-[0_18px_45px_rgba(64,45,137,0.1)]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[color:var(--color-brand-border)] px-5 py-4">
          <div>
            <p className="text-sm font-extrabold uppercase text-[color:var(--color-brand-purple)]">
              {t("workspace.editor")}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-[color:var(--color-brand-navy)]">
              {t("workspace.openApiSchema")}
            </h1>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-3">
            <span
              className={`rounded-2xl px-4 py-2 text-sm font-bold ${
                parseResult.ok
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-red-100 text-red-700"
              }`}
            >
              {parseResult.ok ? t("workspace.valid") : t("workspace.invalid")}
            </span>
            <span className="rounded-2xl bg-[color:var(--color-brand-soft)] px-4 py-2 text-sm font-bold uppercase text-[color:var(--color-brand-purple)]">
              {detectedFormat.toUpperCase()}
            </span>
            <input
              ref={fileInputRef}
              className="hidden"
              type="file"
              accept=".yaml,.yml,.json,.txt"
              aria-label="Import OpenAPI schema file"
              onChange={handleFileSelected}
            />
            <button
              className="rounded-2xl border border-[color:var(--color-brand-border)] px-4 py-2 text-sm font-extrabold text-[color:var(--color-brand-muted)] transition hover:border-[color:var(--color-brand-purple)] hover:text-[color:var(--color-brand-purple)]"
              type="button"
              onClick={handleResetEditor}
            >
              {t("workspace.resetEditor")}
            </button>
            <button
              aria-keyshortcuts="Control+O Meta+O"
              className="rounded-2xl border border-[color:var(--color-brand-purple)] px-4 py-2 text-sm font-extrabold text-[color:var(--color-brand-purple)] transition hover:bg-[color:var(--color-brand-soft)]"
              type="button"
              onClick={handleImportClick}
            >
              {t("workspace.import")}
            </button>
            <button
              aria-controls="remote-schema-import"
              aria-expanded={isRemoteImportOpen}
              className="rounded-2xl border border-[color:var(--color-brand-purple)] px-4 py-2 text-sm font-extrabold text-[color:var(--color-brand-purple)] transition hover:bg-[color:var(--color-brand-soft)]"
              type="button"
              onClick={handleRemoteImportPanelToggle}
            >
              {t(
                isRemoteImportOpen
                  ? "workspace.remoteImportClose"
                  : "workspace.remoteImportOpen",
              )}
            </button>
            <button
              className="rounded-2xl border border-[color:var(--color-brand-purple)] px-4 py-2 text-sm font-extrabold text-[color:var(--color-brand-purple)] transition hover:bg-[color:var(--color-brand-soft)]"
              type="button"
              onClick={handleCopySchema}
            >
              {t("workspace.copySchema")}
            </button>
            <button
              aria-keyshortcuts="Control+Shift+S Meta+Shift+S"
              className="rounded-2xl border border-[color:var(--color-brand-purple)] px-4 py-2 text-sm font-extrabold text-[color:var(--color-brand-purple)] transition hover:bg-[color:var(--color-brand-soft)]"
              type="button"
              onClick={handleDownloadSchema}
            >
              {t("workspace.download")}
            </button>
            <button
              aria-keyshortcuts="Control+Shift+F Meta+Shift+F"
              className="rounded-2xl border border-[color:var(--color-brand-purple)] px-4 py-2 text-sm font-extrabold text-[color:var(--color-brand-purple)] transition hover:bg-[color:var(--color-brand-soft)] disabled:cursor-not-allowed disabled:border-[color:var(--color-brand-border)] disabled:text-[color:var(--color-brand-muted)]"
              disabled={!parseResult.ok}
              type="button"
              onClick={handleFormatSchema}
            >
              {t("workspace.formatSchema")}
            </button>
            <button
              className="rounded-2xl border border-[color:var(--color-brand-purple)] px-4 py-2 text-sm font-extrabold text-[color:var(--color-brand-purple)] transition hover:bg-[color:var(--color-brand-soft)] disabled:cursor-not-allowed disabled:border-[color:var(--color-brand-border)] disabled:text-[color:var(--color-brand-muted)]"
              disabled={!parseResult.ok}
              type="button"
              onClick={handleFormatSwitch}
            >
              {t("workspace.convertTo", {
                format: targetFormat.toUpperCase(),
              })}
            </button>
            <button
              aria-keyshortcuts="Control+S Meta+S"
              className="rounded-2xl bg-[linear-gradient(135deg,var(--color-brand-purple),var(--color-brand-purple-dark))] px-4 py-2 text-sm font-extrabold text-white shadow-[0_12px_26px_rgba(90,45,255,0.2)] transition hover:translate-y-[-1px] disabled:cursor-not-allowed disabled:bg-none disabled:bg-[color:var(--color-brand-border)] disabled:text-[color:var(--color-brand-muted)] disabled:shadow-none disabled:hover:translate-y-0"
              disabled={!isAuthenticated || !parseResult.ok}
              type="button"
              onClick={handleSaveSchema}
            >
              {t("workspace.saveSchema")}
            </button>
          </div>
        </div>
        {isRemoteImportOpen ? (
          <div
            className="border-b border-[color:var(--color-brand-border)] bg-[#fbfaff] px-5 py-4"
            id="remote-schema-import"
          >
            <form
              aria-label={t("workspace.remoteImportForm")}
              className="flex flex-wrap items-end gap-2"
              noValidate
              onSubmit={handleRemoteSchemaImport}
            >
              <label className="min-w-0 flex-1 text-xs font-bold text-[color:var(--color-brand-navy)]">
                <span className="mb-1 block">
                  {t("workspace.remoteImportUrl")}
                </span>
                <input
                  aria-invalid={Boolean(remoteImportError)}
                  autoFocus
                  className="h-10 w-full min-w-0 rounded-md border border-[color:var(--color-brand-border)] bg-white px-3 font-mono text-xs text-[color:var(--color-brand-navy)] outline-none focus:border-[color:var(--color-brand-purple)] disabled:cursor-wait disabled:bg-[color:var(--color-brand-soft)]"
                  disabled={isRemoteImporting}
                  placeholder={t("workspace.remoteImportUrlPlaceholder")}
                  type="url"
                  value={remoteImportUrl}
                  onChange={(event) => {
                    setRemoteImportUrl(event.target.value);
                    setRemoteImportError("");
                  }}
                />
              </label>
              <button
                aria-busy={isRemoteImporting}
                className="h-10 rounded-md bg-[color:var(--color-brand-purple)] px-4 text-sm font-extrabold text-white transition hover:bg-[color:var(--color-brand-purple-dark)] disabled:cursor-wait disabled:opacity-70"
                disabled={isRemoteImporting}
                type="submit"
              >
                {t(
                  isRemoteImporting
                    ? "workspace.remoteImportLoading"
                    : "workspace.remoteImportLoad",
                )}
              </button>
              {isRemoteImporting ? (
                <button
                  className="h-10 rounded-md border border-red-300 bg-white px-4 text-sm font-bold text-red-700 transition hover:bg-red-50"
                  type="button"
                  onClick={invalidateActiveSchemaImport}
                >
                  {t("workspace.remoteImportCancel")}
                </button>
              ) : null}
            </form>
            {remoteImportError ? (
              <p
                className="mt-2 text-xs font-semibold text-red-700"
                role="alert"
              >
                {remoteImportError}
              </p>
            ) : null}
          </div>
        ) : null}
        <div className="border-b border-[color:var(--color-brand-border)] bg-white px-5 py-3">
          <form
            className="flex flex-wrap items-center gap-2"
            role="search"
            onSubmit={handleSchemaSearchSubmit}
          >
            <input
              ref={schemaSearchInputRef}
              aria-keyshortcuts="Control+F Meta+F Enter Shift+Enter F3 Shift+F3"
              aria-label={t("workspace.searchSchema")}
              className="min-w-48 flex-1 rounded-md border border-[color:var(--color-brand-border)] bg-[#fbfaff] px-3 py-2 text-sm font-medium text-[color:var(--color-brand-navy)] outline-none focus:border-[color:var(--color-brand-purple)]"
              type="search"
              placeholder={t("workspace.searchSchema")}
              value={schemaSearch}
              onChange={(event) => {
                setSchemaSearch(event.target.value);
                setActiveSchemaMatchIndex(-1);
              }}
              onKeyDown={handleSchemaSearchKeyDown}
            />
            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[color:var(--color-brand-muted)]">
              <input
                className="h-4 w-4 accent-[color:var(--color-brand-purple)]"
                type="checkbox"
                checked={isSchemaSearchCaseSensitive}
                onChange={(event) => {
                  const enabled = event.currentTarget.checked;

                  setIsSchemaSearchCaseSensitive(enabled);
                  saveEditorSearchMatchCasePreference(enabled);
                  setActiveSchemaMatchIndex(-1);
                }}
              />
              <span>{t("workspace.matchCase")}</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[color:var(--color-brand-muted)]">
              <input
                className="h-4 w-4 accent-[color:var(--color-brand-purple)]"
                type="checkbox"
                checked={isSchemaSearchWholeWord}
                onChange={(event) => {
                  const enabled = event.currentTarget.checked;

                  setIsSchemaSearchWholeWord(enabled);
                  saveEditorSearchWholeWordPreference(enabled);
                  setActiveSchemaMatchIndex(-1);
                }}
              />
              <span>{t("workspace.wholeWord")}</span>
            </label>
            <span
              aria-live="polite"
              className="min-w-16 text-center text-xs font-bold text-[color:var(--color-brand-muted)]"
            >
              {t("workspace.schemaSearchSummary", {
                current: String(activeSchemaMatchNumber),
                total: String(schemaSearchMatches.length),
              })}
            </span>
            <button
              className="rounded-md border border-[color:var(--color-brand-border)] bg-white px-3 py-2 text-xs font-extrabold text-[color:var(--color-brand-navy)] transition hover:border-[color:var(--color-brand-purple)] hover:text-[color:var(--color-brand-purple)] disabled:cursor-not-allowed disabled:text-[color:var(--color-brand-muted)]"
              disabled={schemaSearchMatches.length === 0}
              type="button"
              onClick={() => navigateSchemaSearch("previous")}
            >
              {t("workspace.previousMatch")}
            </button>
            <button
              className="rounded-md border border-[color:var(--color-brand-border)] bg-white px-3 py-2 text-xs font-extrabold text-[color:var(--color-brand-navy)] transition hover:border-[color:var(--color-brand-purple)] hover:text-[color:var(--color-brand-purple)] disabled:cursor-not-allowed disabled:text-[color:var(--color-brand-muted)]"
              disabled={schemaSearchMatches.length === 0}
              type="submit"
            >
              {t("workspace.nextMatch")}
            </button>
          </form>
        </div>
        <textarea
          ref={editorRef}
          className={`block min-h-[430px] w-full resize-none overflow-y-hidden bg-[#fbfaff] p-5 font-mono text-[color:var(--color-brand-navy)] outline-none transition-shadow ${
            EDITOR_FONT_SIZE_CLASSES[editorFontSize]
          } ${isWordWrapEnabled ? "overflow-x-hidden" : "overflow-x-auto"} ${
            isDraggingSchemaFile
              ? "ring-2 ring-inset ring-[color:var(--color-brand-purple)]"
              : ""
          }`}
          value={schemaText}
          aria-label="OpenAPI schema editor"
          aria-keyshortcuts="Alt+Z Control+F Meta+F Control+G Meta+G Control+O Meta+O Control+Shift+S Meta+Shift+S F3 Shift+F3"
          spellCheck={false}
          wrap={isWordWrapEnabled ? "soft" : "off"}
          onDragEnter={handleEditorFileDrag}
          onDragLeave={handleEditorFileDragLeave}
          onDragOver={handleEditorFileDrag}
          onDrop={handleEditorFileDrop}
          onKeyDown={handleEditorKeyDown}
          onChange={(event) => {
            const editorValue = event.target.value;

            editorSelectionRef.current = {
              end: event.target.selectionEnd,
              start: event.target.selectionStart,
            };
            markSchemaEdited();
            setSchemaText(
              detectedLineEnding === "crlf"
                ? normalizeTextLineEndings(editorValue, "crlf")
                : editorValue,
            );
            setEditorCursor(
              getTextPosition(editorValue, event.target.selectionStart),
            );
            setSelectedCharacterCount(
              getSelectedCharacterCount(
                editorValue,
                event.target.selectionStart,
                event.target.selectionEnd,
              ),
            );
            setCopiedSchemaText(null);
            setSaveMessage("");
            setSchemaActionError("");
            setImportError("");
            setSchemaComparisonCaptureError(false);
          }}
          onSelect={handleEditorSelection}
        />
        <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1 border-t border-[color:var(--color-brand-border)] bg-white px-5 py-2 font-mono text-xs font-semibold text-[color:var(--color-brand-muted)]">
          <span aria-label={t("workspace.editorDocumentStatsLabel")}>
            {t("workspace.editorDocumentStats", {
              characters: String(schemaStats.characterCount),
              lines: String(schemaStats.lineCount),
              size: String(schemaStats.byteSize),
            })}
          </span>
          <div className="flex flex-wrap items-center justify-end gap-x-5 gap-y-1">
            <form
              className="flex items-center gap-2"
              noValidate
              onSubmit={handleGoToLine}
            >
              <label className="flex items-center gap-2">
                <span>{t("workspace.goToLine")}</span>
                <input
                  ref={goToLineInputRef}
                  className="w-16 rounded-md border border-[color:var(--color-brand-border)] bg-white px-2 py-1 text-xs font-semibold text-[color:var(--color-brand-navy)] outline-none focus:border-[color:var(--color-brand-purple)]"
                  type="number"
                  defaultValue="1"
                  min="1"
                  max={schemaStats.lineCount}
                />
              </label>
              <button
                className="rounded-md border border-[color:var(--color-brand-border)] bg-white px-2 py-1 text-xs font-bold text-[color:var(--color-brand-navy)] transition hover:border-[color:var(--color-brand-purple)] hover:text-[color:var(--color-brand-purple)]"
                type="submit"
              >
                {t("workspace.goToLineAction")}
              </button>
            </form>
            <label className="flex items-center gap-2">
              <span>{t("workspace.lineEndings")}</span>
              <select
                className="min-w-20 rounded-md border border-[color:var(--color-brand-border)] bg-white px-2 py-1 text-xs font-semibold text-[color:var(--color-brand-navy)] outline-none focus:border-[color:var(--color-brand-purple)] disabled:cursor-not-allowed disabled:bg-[color:var(--color-brand-soft)]"
                disabled={detectedLineEnding === "none"}
                value={detectedLineEnding}
                onChange={handleLineEndingChange}
              >
                {detectedLineEnding === "none" ? (
                  <option disabled value="none">
                    {t("workspace.lineEndingsNone")}
                  </option>
                ) : null}
                {detectedLineEnding === "mixed" ? (
                  <option disabled value="mixed">
                    {t("workspace.lineEndingsMixed")}
                  </option>
                ) : null}
                {detectedLineEnding === "cr" ? (
                  <option disabled value="cr">
                    {t("workspace.lineEndingsCr")}
                  </option>
                ) : null}
                <option value="lf">LF</option>
                <option value="crlf">CRLF</option>
              </select>
            </label>
            <label className="flex items-center gap-2">
              <span>{t("workspace.editorIndentSize")}</span>
              <select
                className="min-w-20 rounded-md border border-[color:var(--color-brand-border)] bg-white px-2 py-1 text-xs font-semibold text-[color:var(--color-brand-navy)] outline-none focus:border-[color:var(--color-brand-purple)]"
                value={editorIndentSize}
                onChange={handleEditorIndentSizeChange}
              >
                <option value="2">
                  {t("workspace.editorIndentSizeTwoSpaces")}
                </option>
                <option value="4">
                  {t("workspace.editorIndentSizeFourSpaces")}
                </option>
              </select>
            </label>
            <label className="flex items-center gap-2">
              <span>{t("workspace.editorFontSize")}</span>
              <select
                className="min-w-20 rounded-md border border-[color:var(--color-brand-border)] bg-white px-2 py-1 text-xs font-semibold text-[color:var(--color-brand-navy)] outline-none focus:border-[color:var(--color-brand-purple)]"
                value={editorFontSize}
                onChange={handleEditorFontSizeChange}
              >
                <option value="small">
                  {t("workspace.editorFontSizeSmall")}
                </option>
                <option value="medium">
                  {t("workspace.editorFontSizeMedium")}
                </option>
                <option value="large">
                  {t("workspace.editorFontSizeLarge")}
                </option>
              </select>
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                className="h-4 w-4 accent-[color:var(--color-brand-purple)]"
                type="checkbox"
                checked={isWordWrapEnabled}
                onChange={handleWordWrapChange}
              />
              <span>{t("workspace.wordWrap")}</span>
            </label>
            {selectedCharacterCount > 0 ? (
              <span>
                {t("workspace.editorSelectionStats", {
                  count: String(selectedCharacterCount),
                })}
              </span>
            ) : null}
            <span>
              {t("workspace.editorCursorPosition", {
                column: String(editorCursor.column),
                line: String(editorCursor.line),
              })}
            </span>
          </div>
        </div>
        {!isAuthenticated ? (
          <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1 border-t border-[color:var(--color-brand-border)] bg-[color:var(--color-brand-soft)] px-5 py-3 text-sm font-semibold text-[color:var(--color-brand-muted)]">
            <span>{t("workspace.signInToSave")}</span>
            {draftStatus !== "idle" ? (
              <span
                aria-live="polite"
                className={
                  draftStatus === "failed" ? "text-red-700" : undefined
                }
              >
                {t(
                  draftStatus === "pending"
                    ? "workspace.draftSaving"
                    : draftStatus === "saved"
                      ? "workspace.draftSaved"
                      : "workspace.draftSaveFailed",
                )}
              </span>
            ) : null}
          </div>
        ) : null}
        {hasUnsavedAuthenticatedChanges ? (
          <p
            aria-live="polite"
            className="border-t border-amber-200 bg-amber-50 px-5 py-3 text-sm font-semibold text-amber-800"
          >
            {t("workspace.unsavedSchemaChanges")}
          </p>
        ) : null}
        {isSchemaCopied || saveMessage ? (
          <p
            className="border-t border-emerald-100 bg-emerald-50 px-5 py-3 text-sm font-semibold text-emerald-700"
            role="status"
          >
            {isSchemaCopied ? t("workspace.schemaCopied") : saveMessage}
          </p>
        ) : null}
        {schemaActionError ? (
          <p
            className="border-t border-red-100 bg-red-50 px-5 py-3 text-sm font-semibold text-red-700"
            role="alert"
          >
            {schemaActionError}
          </p>
        ) : null}
        {importError ? (
          <p
            className="border-t border-red-100 bg-red-50 px-5 py-3 text-sm font-semibold text-red-700"
            role="alert"
          >
            {importError}
          </p>
        ) : null}
        {!parseResult.ok ? (
          <div
            className="flex flex-wrap items-center justify-between gap-3 border-t border-red-100 bg-red-50 px-5 py-3 text-sm font-semibold text-red-700"
            role="alert"
          >
            <div>
              <p>{getSchemaErrorMessage(parseResult.error)}</p>
              {parseResult.errorPosition ? (
                <p className="mt-1 text-xs">
                  {t("workspace.errorPosition", {
                    column: String(parseResult.errorPosition.column),
                    line: String(parseResult.errorPosition.line),
                  })}
                </p>
              ) : null}
            </div>
            {parseResult.errorPosition ? (
              <button
                className="border border-red-300 px-3 py-2 text-xs font-extrabold text-red-700 transition hover:bg-red-100"
                type="button"
                onClick={handleGoToSchemaError}
              >
                {t("workspace.goToError")}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      <div
        id="api-viewer"
        className="min-h-[560px] min-w-0 scroll-mt-40 rounded-[28px] border border-[color:var(--color-brand-border)] bg-white p-5 shadow-[0_18px_45px_rgba(64,45,137,0.1)]"
      >
        <div>
          <p className="text-sm font-extrabold uppercase text-[color:var(--color-brand-purple)]">
            {t("workspace.viewer")}
          </p>
          <h2 className="mt-1 text-2xl font-extrabold text-[color:var(--color-brand-navy)]">
            {parseResult.ok ? parseResult.value.title : t("nav.apiReference")}
          </h2>
          {parseResult.ok ? (
            <div className="mt-2 space-y-1 text-sm font-semibold text-[color:var(--color-brand-muted)]">
              <p>
                {t("workspace.version", {
                  version: parseResult.value.version,
                })}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-[color:var(--color-brand-navy)]">
                  {t("workspace.server")}:
                </span>
                {serverUrls.length > 1 ? (
                  <select
                    aria-label={t("workspace.serverSelector")}
                    className="h-9 min-w-0 max-w-full rounded-lg border border-[color:var(--color-brand-border)] bg-white px-3 font-mono text-xs text-[color:var(--color-brand-navy)] outline-none focus:border-[color:var(--color-brand-purple)]"
                    value={declaredServerUrl}
                    onChange={(event) =>
                      handleDeclaredServerChange(event.target.value)
                    }
                  >
                    {serverUrls.map((serverUrl) => (
                      <option key={serverUrl} value={serverUrl}>
                        {serverUrl}
                      </option>
                    ))}
                  </select>
                ) : (
                  <code className="break-all">{activeServerUrl}</code>
                )}
              </div>
              <form
                className="flex flex-wrap items-center gap-2"
                noValidate
                onSubmit={handleApplyServerOverride}
              >
                <label
                  className="font-bold text-[color:var(--color-brand-navy)]"
                  htmlFor="custom-server-url"
                >
                  {t("workspace.customServerUrl")}
                </label>
                <input
                  className="h-9 min-w-0 flex-1 rounded-lg border border-[color:var(--color-brand-border)] bg-white px-3 font-mono text-xs text-[color:var(--color-brand-navy)] outline-none focus:border-[color:var(--color-brand-purple)]"
                  id="custom-server-url"
                  placeholder={t("workspace.customServerUrlPlaceholder")}
                  type="url"
                  value={serverOverrideInput}
                  onChange={(event) => {
                    setServerOverrideInput(event.target.value);
                    setServerOverrideError(false);
                  }}
                />
                <button
                  className="h-9 rounded-lg border border-[color:var(--color-brand-purple)] px-3 text-xs font-bold text-[color:var(--color-brand-purple)] transition hover:bg-[color:var(--color-brand-soft)]"
                  type="submit"
                >
                  {t("workspace.applyServerOverride")}
                </button>
                {serverUrlOverride ? (
                  <button
                    className="h-9 rounded-lg border border-[color:var(--color-brand-border)] px-3 text-xs font-bold text-[color:var(--color-brand-muted)] transition hover:border-[color:var(--color-brand-purple)] hover:text-[color:var(--color-brand-purple)]"
                    type="button"
                    onClick={handleClearServerOverride}
                  >
                    {t("workspace.clearServerOverride")}
                  </button>
                ) : null}
              </form>
              {serverOverrideError ? (
                <p className="text-xs font-semibold text-red-700" role="alert">
                  {t("workspace.invalidServerOverride")}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        {parseResult.ok ? (
          <RequestEnvironmentManager
            hasCustomServerOverride={Boolean(serverUrlOverride)}
            settings={requestEnvironmentSettings}
            storageError={requestEnvironmentStorageError}
            onSettingsChange={handleRequestEnvironmentSettingsChange}
          />
        ) : null}

        {parseResult.ok ? (
          <RequestAuthManager
            schemes={securitySchemes}
            values={requestAuthValues}
            onChange={setRequestAuthValues}
          />
        ) : null}

        {parseResult.ok ? (
          <RequestExecutionModeControl
            mode={requestExecutionMode}
            mockDelayMs={mockResponseDelayMs}
            storageError={requestExecutionModeStorageError}
            onChange={handleRequestExecutionModeChange}
            onMockDelayChange={handleMockResponseDelayChange}
          />
        ) : null}

        {parseResult.ok ? (
          <div
            className="mt-5 grid gap-3 text-sm sm:grid-cols-2 xl:grid-cols-5"
            aria-label={t("workspace.endpointStats")}
          >
            <div className="rounded-2xl border border-[color:var(--color-brand-border)] bg-[#fbfaff] p-3">
              <p className="font-bold text-[color:var(--color-brand-muted)]">
                {t("workspace.totalEndpoints")}
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[color:var(--color-brand-navy)]">
                {endpointStats.endpointCount}
              </p>
            </div>
            <div className="rounded-2xl border border-[color:var(--color-brand-border)] bg-[#fbfaff] p-3">
              <p className="font-bold text-[color:var(--color-brand-muted)]">
                {t("workspace.methods")}
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[color:var(--color-brand-navy)]">
                {endpointStats.methods.length}
              </p>
            </div>
            <div className="rounded-2xl border border-[color:var(--color-brand-border)] bg-[#fbfaff] p-3">
              <p className="font-bold text-[color:var(--color-brand-muted)]">
                {t("workspace.withRequestBodies")}
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[color:var(--color-brand-navy)]">
                {endpointStats.requestBodyCount}
              </p>
            </div>
            <div className="rounded-2xl border border-[color:var(--color-brand-border)] bg-[#fbfaff] p-3">
              <p className="font-bold text-[color:var(--color-brand-muted)]">
                {t("workspace.deprecated")}
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[color:var(--color-brand-navy)]">
                {endpointStats.deprecatedCount}
              </p>
            </div>
            <div className="rounded-2xl border border-[color:var(--color-brand-border)] bg-[#fbfaff] p-3">
              <p className="font-bold text-[color:var(--color-brand-muted)]">
                {t("workspace.secured")}
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[color:var(--color-brand-navy)]">
                {endpointStats.securedCount}
              </p>
            </div>
          </div>
        ) : null}

        <WorkspaceToolNav
          endpointListId={endpoints.length > 0 ? "workspace-endpoints" : ""}
          tools={workspaceTools}
        />

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-checkpoints"
          tabIndex={-1}
        >
          <SchemaCheckpointPanel
            onRestore={handleRestoreSchemaCheckpoint}
            schemaText={schemaText}
          />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-bundle"
          tabIndex={-1}
        >
          <OpenApiBundlePanel
            getSchemaText={toolHandlers.getSchemaText}
            onApply={toolHandlers.applyDocument}
          />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-composer"
          tabIndex={-1}
        >
          <ApiComposerPanel
            getSchemaText={toolHandlers.getSchemaText}
            onApply={toolHandlers.applyDocument}
          />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-sandbox"
          tabIndex={-1}
        >
          <ApiSandboxPanel getSchemaText={toolHandlers.getSchemaText} />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-consumers"
          tabIndex={-1}
        >
          <ConsumerContractPanel getSchemaText={toolHandlers.getSchemaText} />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-redaction"
          tabIndex={-1}
        >
          <DataRedactionPanel
            getSchemaText={toolHandlers.getSchemaText}
            onApply={toolHandlers.applyDocument}
          />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-matrix"
          tabIndex={-1}
        >
          <ApiTestMatrixPanel getSchemaText={toolHandlers.getSchemaText} />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-asyncapi"
          tabIndex={-1}
        >
          <AsyncApiStudioPanel getSchemaText={toolHandlers.getSchemaText} />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-merge"
          tabIndex={-1}
        >
          <OpenApiMergePanel
            getSchemaText={toolHandlers.getSchemaText}
            onApply={toolHandlers.applyDocument}
          />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-localization"
          tabIndex={-1}
        >
          <DocumentationLocalizationPanel
            getSchemaText={toolHandlers.getSchemaText}
            onApply={toolHandlers.applyDocument}
          />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-sync"
          tabIndex={-1}
        >
          <SyncPanel />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-slo"
          tabIndex={-1}
        >
          <SloPanel getSchemaText={toolHandlers.getSchemaText} />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-queue"
          tabIndex={-1}
        >
          <QueuePanel />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-flags"
          tabIndex={-1}
        >
          <FlagPanel />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-event-store"
          tabIndex={-1}
        >
          <EventStorePanel />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-sagas"
          tabIndex={-1}
        >
          <SagaPanel />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-data-query"
          tabIndex={-1}
        >
          <DataQueryPanel />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-consistency"
          tabIndex={-1}
        >
          <ConsistencyPanel />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-decisions"
          tabIndex={-1}
        >
          <DecisionPanel />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-combinatorial"
          tabIndex={-1}
        >
          <CombinatorialPanel getSchemaText={toolHandlers.getSchemaText} />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-mutations"
          tabIndex={-1}
        >
          <MutationPanel getSchemaText={toolHandlers.getSchemaText} />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-reliability"
          tabIndex={-1}
        >
          <ReliabilityPanel getSchemaText={toolHandlers.getSchemaText} />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-routing"
          tabIndex={-1}
        >
          <RoutingPanel getSchemaText={toolHandlers.getSchemaText} />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-transfers"
          tabIndex={-1}
        >
          <TransferPanel />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-negotiation"
          tabIndex={-1}
        >
          <NegotiationPanel getSchemaText={toolHandlers.getSchemaText} />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-journeys"
          tabIndex={-1}
        >
          <JourneyPanel getSchemaText={toolHandlers.getSchemaText} />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-idempotency"
          tabIndex={-1}
        >
          <IdempotencyPanel />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-authorization"
          tabIndex={-1}
        >
          <AuthorizationPanel getSchemaText={toolHandlers.getSchemaText} />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-rate-limits"
          tabIndex={-1}
        >
          <RateLimitPanel />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-traces"
          tabIndex={-1}
        >
          <TraceStudioPanel />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-funnel"
          tabIndex={-1}
        >
          <FunnelPanel getSchemaText={toolHandlers.getSchemaText} />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-capacity"
          tabIndex={-1}
        >
          <CapacityPanel getSchemaText={toolHandlers.getSchemaText} />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-drift"
          tabIndex={-1}
        >
          <DriftPanel getSchemaText={toolHandlers.getSchemaText} />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-maintenance"
          tabIndex={-1}
        >
          <MaintenancePanel getSchemaText={toolHandlers.getSchemaText} />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-cassette"
          tabIndex={-1}
        >
          <CassettePanel getSchemaText={toolHandlers.getSchemaText} />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-webhook"
          tabIndex={-1}
        >
          <WebhookStudioPanel />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-json-rpc"
          tabIndex={-1}
        >
          <RpcStudioPanel />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-cors"
          tabIndex={-1}
        >
          <CorsStudioPanel />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-cache"
          tabIndex={-1}
        >
          <HttpCachePanel />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-oauth"
          tabIndex={-1}
        >
          <OAuthStudioPanel
            schemes={securitySchemes}
            onApplyToken={handleOAuthApplyToken}
            onForgetToken={handleOAuthForgetToken}
          />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-soap"
          tabIndex={-1}
        >
          <SoapStudioPanel />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-collection"
          tabIndex={-1}
        >
          <ApiCollectionPanel />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-streaming"
          tabIndex={-1}
        >
          <StreamingHttpPanel />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-resilience"
          tabIndex={-1}
        >
          <ApiResiliencePanel />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-jwt"
          tabIndex={-1}
        >
          <JwtStudioPanel />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-signatures"
          tabIndex={-1}
        >
          <HttpSignaturePanel />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-websocket"
          tabIndex={-1}
        >
          <WebSocketStudioPanel />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-designer"
          tabIndex={-1}
        >
          <ApiDesignerPanel
            getSchemaText={toolHandlers.getSchemaText}
            onApply={toolHandlers.applyDocument}
          />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-mapping"
          tabIndex={-1}
        >
          <PayloadMappingPanel getSchemaText={toolHandlers.getSchemaText} />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-protobuf"
          tabIndex={-1}
        >
          <ProtobufStudioPanel getSchemaText={toolHandlers.getSchemaText} />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-graphql"
          tabIndex={-1}
        >
          <GraphqlStudioPanel getSchemaText={toolHandlers.getSchemaText} />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-migration"
          tabIndex={-1}
        >
          <PostmanMigrationPanel
            getSchemaText={toolHandlers.getSchemaText}
            onApply={toolHandlers.applyDocument}
          />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-discovery"
          tabIndex={-1}
        >
          <TrafficDiscoveryPanel
            getSchemaText={toolHandlers.getSchemaText}
            onApply={toolHandlers.applyDocument}
          />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-transform"
          tabIndex={-1}
        >
          <ApiTransformPanel
            getSchemaText={toolHandlers.getSchemaText}
            onApply={toolHandlers.applyDocument}
          />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-overlay"
          tabIndex={-1}
        >
          <OverlayStudioPanel
            getSchemaText={toolHandlers.getSchemaText}
            onApply={toolHandlers.applyDocument}
          />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-mcp"
          tabIndex={-1}
        >
          <McpStudioPanel getSchemaText={toolHandlers.getSchemaText} />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-database"
          tabIndex={-1}
        >
          <DatabaseDesignerPanel getSchemaText={toolHandlers.getSchemaText} />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-pricing"
          tabIndex={-1}
        >
          <PricingStudioPanel getSchemaText={toolHandlers.getSchemaText} />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-guard"
          tabIndex={-1}
        >
          <ContractGuardPanel getSchemaText={toolHandlers.getSchemaText} />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-console"
          tabIndex={-1}
        >
          <AdminConsolePanel getSchemaText={toolHandlers.getSchemaText} />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-lifecycle"
          tabIndex={-1}
        >
          <ApiLifecyclePanel
            getSchemaText={toolHandlers.getSchemaText}
            onApply={toolHandlers.applyDocument}
          />
        </div>

        {parseResult.ok && upgradeSource ? (
          <div
            className="workspace-tool scroll-mt-40 outline-none"
            id="workspace-tool-upgrade"
            tabIndex={-1}
          >
            <OpenApiUpgradePanel
              // A different source version offers different targets, so the
              // panel starts fresh instead of keeping a stale selection.
              key={upgradeSource}
              getSchemaText={toolHandlers.getSchemaText}
              onApply={toolHandlers.applyUpgrade}
              onRevealLocation={toolHandlers.revealLocation}
              rootSchema={parseResult.value.schema}
              schemaFormat={parseResult.value.format}
              schemaTitle={parseResult.value.title}
              schemaVersion={parseResult.value.version}
              source={upgradeSource}
            />
          </div>
        ) : null}

        {parseResult.ok &&
        componentRegistryReport &&
        (componentRegistryReport.totalCount > 0 ||
          componentRegistryReport.brokenReferenceCount > 0 ||
          componentRegistryReport.externalReferenceCount > 0) ? (
          <div
            className="workspace-tool scroll-mt-40 outline-none"
            id="workspace-tool-components"
            tabIndex={-1}
          >
            <ComponentRegistryPanel
              report={componentRegistryReport}
              schema={{
                title: parseResult.value.title,
                version: parseResult.value.version,
              }}
            />
          </div>
        ) : null}

        {parseResult.ok && schemaModels.length > 0 ? (
          <div
            className="workspace-tool scroll-mt-40 outline-none"
            id="workspace-tool-models"
            tabIndex={-1}
          >
            <DataModelExplorer
              models={schemaModels}
              onSelectEndpoint={handleSelectAuditEndpoint}
              schema={{
                title: parseResult.value.title,
                version: parseResult.value.version,
              }}
            />
          </div>
        ) : null}

        {parseResult.ok &&
        apiWorkflowReport &&
        apiWorkflowReport.totalLinkCount > 0 ? (
          <div
            className="workspace-tool scroll-mt-40 outline-none"
            id="workspace-tool-workflows"
            tabIndex={-1}
          >
            <ApiWorkflowExplorer
              onSelectEndpoint={handleSelectAuditEndpoint}
              report={apiWorkflowReport}
              schema={{
                title: parseResult.value.title,
                version: parseResult.value.version,
              }}
            />
          </div>
        ) : null}

        {parseResult.ok &&
        apiEventReport &&
        (apiEventReport.totalOperationCount > 0 ||
          apiEventReport.findings.length > 0) ? (
          <div
            className="workspace-tool scroll-mt-40 outline-none"
            id="workspace-tool-events"
            tabIndex={-1}
          >
            <ApiEventExplorer
              onSelectEndpoint={handleSelectAuditEndpoint}
              report={apiEventReport}
              schema={{
                title: parseResult.value.title,
                version: parseResult.value.version,
              }}
            />
          </div>
        ) : null}

        {parseResult.ok &&
        (securitySchemes.length > 0 ||
          securityPostureReport.undefinedSchemeNames.length > 0) ? (
          <div
            className="workspace-tool scroll-mt-40 outline-none"
            id="workspace-tool-security"
            tabIndex={-1}
          >
            <SecurityPosturePanel
              onSelectEndpoint={handleSelectAuditEndpoint}
              report={securityPostureReport}
              schema={{
                title: parseResult.value.title,
                version: parseResult.value.version,
              }}
            />
          </div>
        ) : null}

        {parseResult.ok ? (
          <div
            className="workspace-tool scroll-mt-40 outline-none"
            id="workspace-tool-audit"
            tabIndex={-1}
          >
            <SchemaAuditPanel
              onSelectEndpoint={handleSelectAuditEndpoint}
              report={schemaAuditReport}
              schema={{
                title: parseResult.value.title,
                version: parseResult.value.version,
              }}
            />
          </div>
        ) : null}

        {parseResult.ok &&
        exampleValidationReport &&
        exampleValidationReport.totalCount > 0 ? (
          <div
            className="workspace-tool scroll-mt-40 outline-none"
            id="workspace-tool-examples"
            tabIndex={-1}
          >
            <ExampleValidationPanel
              onRevealExample={handleRevealExample}
              onSelectEndpoint={handleSelectAuditEndpoint}
              report={exampleValidationReport}
              schema={{
                title: parseResult.value.title,
                version: parseResult.value.version,
              }}
            />
          </div>
        ) : null}

        {parseResult.ok ? (
          <div
            className="workspace-tool scroll-mt-40 outline-none"
            id="workspace-tool-style-guide"
            tabIndex={-1}
          >
            <ApiStyleGuidePanel
              onRevealLocation={toolHandlers.revealLocation}
              onSelectEndpoint={toolHandlers.selectEndpoint}
              rootSchema={parseResult.value.schema}
              schemaTitle={parseResult.value.title}
              schemaVersion={parseResult.value.version}
            />
          </div>
        ) : null}

        {parseResult.ok ? (
          <div
            className="workspace-tool scroll-mt-40 outline-none"
            id="workspace-tool-changes"
            tabIndex={-1}
          >
            <SchemaChangePanel
              baseline={schemaComparisonBaseline}
              captureError={schemaComparisonCaptureError}
              current={{
                title: parseResult.value.title,
                version: parseResult.value.version,
              }}
              onClearBaseline={handleClearSchemaComparisonBaseline}
              onSetBaseline={handleSetSchemaComparisonBaseline}
              report={schemaChangeReport}
              storageError={schemaComparisonStorageError}
            />
          </div>
        ) : null}

        {parseResult.ok ? (
          <div
            className="workspace-tool scroll-mt-40 outline-none"
            id="workspace-tool-mock-suite"
            tabIndex={-1}
          >
            <MockContractSuitePanel
              allEndpoints={endpoints}
              key={debouncedSchemaText}
              onSelectEndpoint={handleSelectAuditEndpoint}
              schema={{
                title: parseResult.value.title,
                version: parseResult.value.version,
              }}
              visibleEndpoints={visibleEndpoints}
            />
          </div>
        ) : null}

        {artifactSchema && endpoints.length > 0 ? (
          <div
            className="workspace-tool scroll-mt-40 outline-none"
            id="workspace-tool-coverage"
            tabIndex={-1}
          >
            <RequestCoveragePanel
              allEndpoints={endpoints}
              onSelectEndpoint={handleSelectAuditEndpoint}
              schema={artifactSchema}
              visibleEndpoints={visibleEndpoints}
            />
          </div>
        ) : null}

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-har"
          tabIndex={-1}
        >
          <HarInspectorPanel
            allEndpoints={endpoints}
            visibleEndpoints={visibleEndpoints}
            onSelectEndpoint={handleSelectAuditEndpoint}
          />
        </div>
        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-test-plan"
          tabIndex={-1}
        >
          <ApiTestPlanPanel
            allEndpoints={endpoints}
            visibleEndpoints={visibleEndpoints}
            onSelectEndpoint={handleSelectAuditEndpoint}
          />
        </div>
        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-scenarios"
          tabIndex={-1}
        >
          <ApiScenarioPanel
            allEndpoints={endpoints}
            onSelectEndpoint={handleSelectAuditEndpoint}
          />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-parity"
          tabIndex={-1}
        >
          <ApiParityPanel
            allEndpoints={endpoints}
            visibleEndpoints={visibleEndpoints}
            onSelectEndpoint={toolHandlers.selectEndpoint}
          />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-fixtures"
          tabIndex={-1}
        >
          <ApiFixturesPanel getSchemaText={toolHandlers.getSchemaText} />
        </div>

        <div
          className="workspace-tool scroll-mt-40 outline-none"
          id="workspace-tool-benchmark"
          tabIndex={-1}
        >
          <ApiBenchmarkPanel
            allEndpoints={endpoints}
            visibleEndpoints={visibleEndpoints}
            onSelectEndpoint={toolHandlers.selectEndpoint}
          />
        </div>

        {artifactSchema && endpoints.length > 0 ? (
          <div
            className="workspace-tool scroll-mt-40 outline-none"
            id="workspace-tool-postman"
            tabIndex={-1}
          >
            <PostmanExportPanel
              allEndpoints={endpoints}
              schema={artifactSchema}
              securitySchemes={securitySchemes}
              visibleEndpoints={visibleEndpoints}
            />
          </div>
        ) : null}

        {artifactSchema && parseResult.ok && endpoints.length > 0 ? (
          <div
            className="workspace-tool scroll-mt-40 outline-none"
            id="workspace-tool-slice"
            tabIndex={-1}
          >
            <ApiSlicePanel
              allEndpoints={endpoints}
              rootSchema={parseResult.value.schema}
              title={artifactSchema.title}
              visibleEndpoints={visibleEndpoints}
            />
          </div>
        ) : null}

        {artifactSchema && parseResult.ok && endpoints.length > 0 ? (
          <div
            className="workspace-tool scroll-mt-40 outline-none"
            id="workspace-tool-typescript"
            tabIndex={-1}
          >
            <TypeScriptClientPanel
              allEndpoints={endpoints}
              models={schemaModels}
              rootSchema={parseResult.value.schema}
              schema={artifactSchema}
              visibleEndpoints={visibleEndpoints}
            />
          </div>
        ) : null}

        {artifactSchema && parseResult.ok && endpoints.length > 0 ? (
          <div
            className="workspace-tool scroll-mt-40 outline-none"
            id="workspace-tool-code-samples"
            tabIndex={-1}
          >
            <CodeSamplesPanel
              allEndpoints={endpoints}
              getSchemaText={toolHandlers.getSchemaText}
              rootSchema={parseResult.value.schema}
              schemaFormat={parseResult.value.format}
              schemaTitle={parseResult.value.title}
              schemaVersion={parseResult.value.version}
              securitySchemes={securitySchemes}
              visibleEndpoints={visibleEndpoints}
            />
          </div>
        ) : null}

        {artifactSchema && endpoints.length > 0 ? (
          <div
            className="workspace-tool scroll-mt-40 outline-none"
            id="workspace-tool-docs"
            tabIndex={-1}
          >
            <HtmlDocumentationPanel
              allEndpoints={endpoints}
              models={schemaModels}
              schema={artifactSchema}
              securitySchemes={securitySchemes}
              visibleEndpoints={visibleEndpoints}
            />
          </div>
        ) : null}

        {artifactSchema && endpoints.length > 0 ? (
          <div
            className="workspace-tool scroll-mt-40 outline-none"
            id="workspace-tool-mock-server"
            tabIndex={-1}
          >
            <NodeMockServerPanel
              allEndpoints={endpoints}
              schema={artifactSchema}
              visibleEndpoints={visibleEndpoints}
            />
          </div>
        ) : null}

        {artifactSchema && endpoints.length > 0 ? (
          <div
            className="workspace-tool scroll-mt-40 outline-none"
            id="workspace-tool-smoke-tests"
            tabIndex={-1}
          >
            <SmokeTestExportPanel
              allEndpoints={endpoints}
              visibleEndpoints={visibleEndpoints}
              title={artifactSchema.title}
            />
          </div>
        ) : null}

        {endpoints.length > 0 ? (
          <div
            className="mt-5 grid scroll-mt-40 gap-3 outline-none"
            id="workspace-endpoints"
            tabIndex={-1}
          >
            <div className="flex flex-wrap items-center gap-3">
              <input
                aria-keyshortcuts="/"
                className="min-w-0 flex-1 rounded-2xl border border-[color:var(--color-brand-border)] bg-[#fbfaff] px-4 py-3 text-sm font-medium text-[color:var(--color-brand-navy)] outline-none focus:border-[color:var(--color-brand-purple)]"
                type="search"
                aria-label={t("workspace.filterEndpoints")}
                placeholder={t("workspace.filterEndpoints")}
                ref={endpointFilterInputRef}
                value={endpointFilter}
                onChange={(event) => setEndpointFilter(event.target.value)}
                onKeyDown={(event) => {
                  if (endpointFilter && isCancelRequestShortcut(event)) {
                    event.preventDefault();
                    setEndpointFilter("");
                  }
                }}
              />
              <button
                aria-pressed={showFavoriteEndpointsOnly}
                className={`inline-flex h-11 items-center gap-2 rounded-lg border px-3 text-sm font-extrabold transition ${
                  showFavoriteEndpointsOnly
                    ? "border-amber-300 bg-amber-50 text-amber-700"
                    : "border-[color:var(--color-brand-border)] bg-white text-[color:var(--color-brand-muted)] hover:border-amber-300 hover:text-amber-700"
                }`}
                type="button"
                onClick={() =>
                  setShowFavoriteEndpointsOnly((current) => !current)
                }
              >
                <span aria-hidden="true">★</span>
                {t("workspace.favoriteEndpoints", {
                  count: String(favoriteEndpointCount),
                })}
              </button>
              <select
                aria-label={t("workspace.endpointSortLabel")}
                className="h-11 min-w-40 rounded-lg border border-[color:var(--color-brand-border)] bg-white px-3 text-sm font-bold text-[color:var(--color-brand-navy)] outline-none focus:border-[color:var(--color-brand-purple)]"
                value={endpointSort}
                onChange={(event) => {
                  const sort = event.target.value as EndpointSort;

                  setEndpointSort(sort);
                  saveEndpointSortPreference(sort);
                }}
              >
                <option value="schema">{t("workspace.sortSchemaOrder")}</option>
                <option value="path">{t("workspace.sortByPath")}</option>
                <option value="method">{t("workspace.sortByMethod")}</option>
              </select>
              <select
                aria-label={t("workspace.endpointTraitFilterLabel")}
                className="h-11 min-w-40 rounded-lg border border-[color:var(--color-brand-border)] bg-white px-3 text-sm font-bold text-[color:var(--color-brand-navy)] outline-none focus:border-[color:var(--color-brand-purple)]"
                value={endpointTraitFilter}
                onChange={(event) =>
                  setEndpointTraitFilter(
                    event.target.value as EndpointTraitFilter,
                  )
                }
              >
                <option value="all">{t("workspace.allEndpoints")}</option>
                <option value="secured">{t("workspace.securedOnly")}</option>
                <option value="unsecured">
                  {t("workspace.unsecuredOnly")}
                </option>
                <option value="deprecated">
                  {t("workspace.deprecatedOnly")}
                </option>
                <option value="with-request-body">
                  {t("workspace.withRequestBodyOnly")}
                </option>
                <option value="without-request-body">
                  {t("workspace.withoutRequestBodyOnly")}
                </option>
              </select>
              <select
                aria-label={t("workspace.endpointResponseFilterLabel")}
                className="h-11 min-w-40 rounded-lg border border-[color:var(--color-brand-border)] bg-white px-3 text-sm font-bold text-[color:var(--color-brand-navy)] outline-none focus:border-[color:var(--color-brand-purple)]"
                value={endpointResponseFilter}
                onChange={(event) =>
                  setEndpointResponseFilter(
                    event.target.value as EndpointResponseFilter,
                  )
                }
              >
                <option value="all">{t("workspace.allResponses")}</option>
                <option value="success">
                  {t("workspace.successResponseOnly")}
                </option>
                <option value="client-error">
                  {t("workspace.clientErrorResponseOnly")}
                </option>
                <option value="server-error">
                  {t("workspace.serverErrorResponseOnly")}
                </option>
                <option value="missing-error">
                  {t("workspace.missingErrorResponseOnly")}
                </option>
              </select>
              {endpointFilter ? (
                <button
                  className="h-11 rounded-2xl border border-[color:var(--color-brand-purple)] px-4 text-sm font-extrabold text-[color:var(--color-brand-purple)] transition hover:bg-[color:var(--color-brand-soft)]"
                  type="button"
                  onClick={() => setEndpointFilter("")}
                >
                  {t("workspace.clearEndpointFilter")}
                </button>
              ) : null}
            </div>
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label={t("workspace.methodFilterLabel")}
            >
              {["all", ...endpointStats.methods].map((method) => {
                const active = activeMethod === method;
                const label =
                  method === "all"
                    ? t("workspace.allMethods")
                    : `${method} (${endpointStats.methodCounts[method]})`;

                return (
                  <button
                    aria-pressed={active}
                    className={`endpoint-method-tab h-10 rounded-2xl px-4 text-sm font-extrabold transition ${
                      active
                        ? "bg-[color:var(--color-brand-navy)] text-white"
                        : "border border-[color:var(--color-brand-border)] bg-white text-[color:var(--color-brand-purple)] hover:bg-[color:var(--color-brand-soft)]"
                    }`}
                    key={method}
                    type="button"
                    onClick={() => setSelectedMethod(method)}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            {endpointStats.tags.length > 0 ? (
              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label={t("workspace.tagFilterLabel")}
              >
                {["all", ...endpointStats.tags].map((tag) => {
                  const active = activeTag === tag;
                  const label =
                    tag === "all"
                      ? t("workspace.allTags")
                      : t("workspace.tagFilterOption", {
                          count: String(endpointStats.tagCounts[tag]),
                          tag,
                        });

                  return (
                    <button
                      aria-pressed={active}
                      className={`h-9 rounded-lg px-3 text-xs font-bold transition ${
                        active
                          ? "bg-[color:var(--color-brand-purple)] text-white"
                          : "border border-[color:var(--color-brand-border)] bg-white text-[color:var(--color-brand-muted)] hover:border-[color:var(--color-brand-purple)] hover:text-[color:var(--color-brand-purple)]"
                      }`}
                      key={tag}
                      type="button"
                      onClick={() => setSelectedTag(tag)}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p
                aria-live="polite"
                className="text-sm font-semibold text-[color:var(--color-brand-muted)]"
              >
                {t("workspace.endpointFilterSummary", {
                  total: String(endpoints.length),
                  visible: String(responseFilteredEndpoints.length),
                })}
              </p>
              {visibleEndpoints.length > 0 ? (
                <button
                  className="h-9 rounded-lg border border-[color:var(--color-brand-border)] bg-white px-3 text-xs font-bold text-[color:var(--color-brand-muted)] transition hover:border-[color:var(--color-brand-purple)] hover:text-[color:var(--color-brand-purple)]"
                  type="button"
                  onClick={handleToggleVisibleEndpointDetails}
                >
                  {t(
                    allVisibleEndpointsCollapsed
                      ? "workspace.expandVisibleEndpointDetails"
                      : "workspace.collapseVisibleEndpointDetails",
                  )}
                </button>
              ) : null}
              <button
                aria-label={t("workspace.copyEndpointViewLinkAriaLabel")}
                className="h-9 rounded-lg border border-[color:var(--color-brand-purple)] bg-white px-3 text-xs font-bold text-[color:var(--color-brand-purple)] transition hover:bg-[color:var(--color-brand-soft)]"
                type="button"
                onClick={handleCopyEndpointFilterViewLink}
              >
                {t("workspace.copyEndpointViewLink")}
              </button>
              <button
                aria-label={t("workspace.exportEndpointInventoryAriaLabel")}
                className="h-9 rounded-lg border border-[color:var(--color-brand-purple)] bg-white px-3 text-xs font-bold text-[color:var(--color-brand-purple)] transition hover:bg-[color:var(--color-brand-soft)] disabled:cursor-not-allowed disabled:opacity-60"
                disabled={visibleEndpoints.length === 0}
                type="button"
                onClick={handleExportEndpointInventory}
              >
                {t("workspace.exportEndpointInventory")}
              </button>
              {hasActiveEndpointFilters ? (
                <button
                  className="h-9 rounded-lg border border-[color:var(--color-brand-border)] bg-white px-3 text-xs font-bold text-[color:var(--color-brand-muted)] transition hover:border-[color:var(--color-brand-purple)] hover:text-[color:var(--color-brand-purple)]"
                  type="button"
                  onClick={handleResetEndpointFilters}
                >
                  {t("workspace.resetEndpointFilters")}
                </button>
              ) : null}
            </div>
            {endpointViewLinkCopyStatus !== "idle" ? (
              <p
                className={`text-sm font-semibold ${
                  endpointViewLinkCopyStatus === "error"
                    ? "text-red-700"
                    : "text-emerald-700"
                }`}
                role={
                  endpointViewLinkCopyStatus === "error" ? "alert" : "status"
                }
              >
                {t(
                  endpointViewLinkCopyStatus === "error"
                    ? "workspace.endpointViewLinkCopyError"
                    : "workspace.endpointViewLinkCopied",
                )}
              </p>
            ) : null}
            {endpointInventoryExportStatus !== "idle" ? (
              <p
                className={`text-sm font-semibold ${
                  endpointInventoryExportStatus === "error"
                    ? "text-red-700"
                    : "text-emerald-700"
                }`}
                role={
                  endpointInventoryExportStatus === "error" ? "alert" : "status"
                }
              >
                {t(
                  endpointInventoryExportStatus === "error"
                    ? "workspace.endpointInventoryExportError"
                    : "workspace.endpointInventoryExportSuccess",
                )}
              </p>
            ) : null}
            {favoriteSaveError ? (
              <p className="text-sm font-semibold text-red-700" role="alert">
                {t("workspace.favoriteSaveError")}
              </p>
            ) : null}
            {endpointCollapseSaveError ? (
              <p className="text-sm font-semibold text-red-700" role="alert">
                {t("workspace.endpointCollapseSaveError")}
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="mt-6 flex flex-col gap-4">
          {endpoints.length === 0 ? (
            <div className="rounded-2xl border border-[color:var(--color-brand-border)] p-4 text-sm font-semibold text-[color:var(--color-brand-muted)]">
              {t("workspace.addValidSchema")}
            </div>
          ) : responseFilteredEndpoints.length === 0 ? (
            <div className="rounded-2xl border border-[color:var(--color-brand-border)] p-4 text-sm font-semibold text-[color:var(--color-brand-muted)]">
              {t(
                showFavoriteEndpointsOnly && favoriteEndpointCount === 0
                  ? "workspace.noFavoriteEndpoints"
                  : "workspace.noEndpointsMatch",
              )}
            </div>
          ) : (
            visibleEndpoints.map((endpoint) => (
              <EndpointCard
                authValues={requestAuthValues}
                canSaveHistory={isAuthenticated}
                endpoint={endpoint}
                environmentHeaders={requestEnvironmentHeaders}
                executionMode={requestExecutionMode}
                mockResponseDelayMs={mockResponseDelayMs}
                isCollapsed={collapsedEndpointKeySet.has(
                  getEndpointFavoriteKey(endpoint.method, endpoint.path),
                )}
                isFavorite={favoriteEndpointKeySet.has(
                  getEndpointFavoriteKey(endpoint.method, endpoint.path),
                )}
                key={`${endpoint.method}-${endpoint.path}`}
                requestPresets={requestPresets}
                securitySchemes={securitySchemes}
                onDeleteRequestPreset={handleDeleteRequestPreset}
                onSaveRequestPreset={handleSaveRequestPreset}
                onToggleCollapsed={() =>
                  handleToggleEndpointCollapsed(endpoint)
                }
                onToggleFavorite={() => handleToggleEndpointFavorite(endpoint)}
              />
            ))
          )}
        </div>
      </div>
    </section>
  );
}
