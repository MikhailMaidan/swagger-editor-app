import type { McpTool } from "./mcp-runtime";
import { compileMcpTools } from "./mcp-tools";
import type { ConsoleConfig, ConsoleResource } from "./console-app";

export type ConsoleModel = {
  title: string;
  baseUrl: string;
  resources: ConsoleResource[];
  /** Operations that are not part of a list-and-item pattern. */
  actions: McpTool[];
  /** "POST /upload": bodies the console cannot send. */
  skipped: string[];
};

const ITEM = /^(.*)\/\{([^{}/]+)\}$/;

function titleOf(path: string) {
  const words = path
    .split("/")
    .filter((part) => part && !part.startsWith("{"))
    .filter((part) => !/^(api|v\d+)$/i.test(part));
  const text = words.join(" / ").replace(/[-_]+/g, " ");
  return text ? text[0].toUpperCase() + text.slice(1) : path;
}

const isMap = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** PATCH changes part of a record, so no body property is required. */
function partial(tool: McpTool): McpTool {
  const schema = tool.inputSchema;
  if (!isMap(schema.properties)) return tool;
  let body = schema.properties.body;
  if (isMap(body) && typeof body.$ref === "string" && isMap(schema.$defs))
    body = schema.$defs[body.$ref.slice("#/$defs/".length)];
  if (!isMap(body)) return tool;
  const optional = { ...body };
  delete optional.required;
  return {
    ...tool,
    inputSchema: {
      ...schema,
      properties: { ...schema.properties, body: optional },
    },
  };
}

/** Groups operations into resources: a collection and the items under it. */
export function buildConsoleModel(document: unknown): ConsoleModel {
  const compiled = compileMcpTools(document);
  const tools = compiled.candidates
    .filter((item) => item.usable)
    .map((item) => item.tool);
  const resources = new Map<string, ConsoleResource>();
  const at = (path: string) => {
    let resource = resources.get(path);
    if (!resource)
      resources.set(
        path,
        (resource = { path, title: titleOf(path), itemParam: "" }),
      );
    return resource;
  };
  const taken = new Set<McpTool>();

  for (const tool of tools) {
    const item = ITEM.exec(tool.path);
    if (item) {
      const slot =
        tool.method === "GET"
          ? "read"
          : tool.method === "PATCH" || tool.method === "PUT"
            ? "update"
            : tool.method === "DELETE"
              ? "remove"
              : null;
      if (!slot) continue;
      const resource = at(item[1] || "/");
      // Two templates such as /a/{id} and /a/{name} keep only the first.
      if (resource.itemParam && resource.itemParam !== item[2]) continue;
      resource.itemParam = item[2];
      const current = resource[slot];
      // PATCH sends only what changed, so it wins over PUT.
      if (current && tool.method !== "PATCH") continue;
      if (current) taken.delete(current);
      resource[slot] = tool;
      taken.add(tool);
    } else if (tool.method === "GET" || tool.method === "POST") {
      const slot = tool.method === "GET" ? "list" : "create";
      at(tool.path)[slot] = tool;
      taken.add(tool);
    }
  }

  // Without a way to see records, the operations are better as plain actions.
  for (const [path, resource] of resources)
    if (!resource.list && !resource.read) {
      for (const tool of [resource.create, resource.update, resource.remove])
        if (tool) taken.delete(tool);
      resources.delete(path);
    }

  return {
    title: compiled.title,
    baseUrl: compiled.baseUrl,
    resources: [...resources.values()].map((resource) =>
      resource.update?.method === "PATCH"
        ? { ...resource, update: partial(resource.update) }
        : resource,
    ),
    actions: tools.filter((tool) => !taken.has(tool)),
    skipped: compiled.candidates
      .filter((item) => !item.usable)
      .map((item) => item.id),
  };
}

export function createConsoleConfig(
  model: ConsoleModel,
  options: {
    baseUrl: string;
    readOnly: boolean;
    excluded?: ReadonlySet<string>;
  },
): ConsoleConfig {
  const allowed = (tool?: McpTool) =>
    tool && (!options.readOnly || tool.readOnly) ? tool : undefined;
  return {
    title: model.title,
    baseUrl: options.baseUrl,
    resources: model.resources
      .filter((resource) => !options.excluded?.has(resource.path))
      .map((resource) => ({
        ...resource,
        create: allowed(resource.create),
        update: allowed(resource.update),
        remove: allowed(resource.remove),
      })),
    actions: model.actions.filter((tool) => allowed(tool)),
  };
}
