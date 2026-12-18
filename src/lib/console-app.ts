// The browser app of the exported admin console. It is compiled into the
// export by scripts/build-console-runtime.mjs, after mcp-runtime.ts, so it may
// import only from that module.
//
// API responses are untrusted: everything is written with textContent.

import {
  authEnvNames,
  buildHttpRequest,
  validateArguments,
  type McpAuth,
  type McpSchema,
  type McpTool,
} from "./mcp-runtime";

export type ConsoleResource = {
  path: string;
  title: string;
  /** Name of the path parameter that identifies one item. */
  itemParam: string;
  list?: McpTool;
  create?: McpTool;
  read?: McpTool;
  update?: McpTool;
  remove?: McpTool;
};

export type ConsoleConfig = {
  title: string;
  baseUrl: string;
  resources: ConsoleResource[];
  actions: McpTool[];
};

export type ConsoleDeps = {
  fetch: (url: string, init: RequestInit) => Promise<Response>;
  confirm: (message: string) => boolean;
};

type Json = Record<string, unknown>;
type Result = { ok: boolean; status: number; data: unknown };
type Field = {
  name: string;
  element: HTMLElement;
  nullable: boolean;
  read: () => unknown;
};

const MAX_ROWS = 200;
const MAX_COLUMNS = 8;
/** An integer too long to hold as a number, so it stays as text. */
const isBig = (value: unknown) =>
  typeof value === "string" &&
  /^-?\d{16,}$/.test(value) &&
  !Number.isSafeInteger(Number(value));

/** JSON.parse that does not round long ids, which could address another record. */
export function parseJson(text: string): unknown {
  return JSON.parse(
    text.replace(
      /("(?:[^"\\]|\\.)*")|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g,
      (match, quoted) => (!quoted && isBig(match) ? `"${match}"` : match),
    ),
  );
}

const isMap = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function node<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  text = "",
  children: (Node | null)[] = [],
) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  for (const child of children) if (child) element.append(child);
  return element;
}

function button(text: string, onClick: () => void) {
  const element = node("button", text);
  element.type = "button";
  element.addEventListener("click", onClick);
  return element;
}

const show = (value: unknown) =>
  value === undefined || value === null
    ? ""
    : typeof value === "object"
      ? JSON.stringify(value)
      : String(value);

function deref(schema: unknown, root: McpSchema): Json {
  let current = isMap(schema) ? schema : {};
  for (let depth = 0; depth < 10 && typeof current.$ref === "string"; depth++) {
    const defs = isMap(root.$defs) ? root.$defs : {};
    const next = defs[current.$ref.slice("#/$defs/".length)];
    current = isMap(next) ? next : {};
  }
  return current;
}

/** One input for a schema; an empty input means "do not send". */
function createField(
  name: string,
  schema: Json,
  required: boolean,
  initial: unknown,
): Field {
  const storedNull = initial === null;
  if (storedNull) initial = undefined;
  const types = ([] as unknown[]).concat(schema.type ?? []);
  const nullable =
    types.includes("null") ||
    ([] as unknown[])
      .concat(schema.anyOf ?? [], schema.oneOf ?? [])
      .some((option) => isMap(option) && option.type === "null");
  const choices = Array.isArray(schema.enum)
    ? schema.enum.filter((item) => item !== null)
    : types.includes("boolean")
      ? [true, false]
      : null;
  let control: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
  let read: () => unknown;

  if (choices) {
    // A stored value outside the list stays selected, not silently dropped.
    if (
      initial !== undefined &&
      !choices.some((choice) => show(choice) === show(initial))
    )
      choices.push(initial);
    const select = node("select");
    select.append(node("option", "—"));
    choices.forEach((choice) => select.append(node("option", show(choice))));
    const index = choices.findIndex((choice) => show(choice) === show(initial));
    select.selectedIndex = index + 1;
    control = select;
    read = () => choices[select.selectedIndex - 1];
  } else if (types.includes("integer") || types.includes("number")) {
    const input = node("input");
    input.inputMode = "decimal";
    input.value = show(initial);
    control = input;
    // Text that is not a number is kept, so validation can name the field.
    read = () => {
      const text = input.value.trim();
      if (!text) return undefined;
      return Number.isNaN(Number(text)) || isBig(text) ? text : Number(text);
    };
  } else if (types.includes("string")) {
    // A single-line input would silently drop the line breaks.
    const input =
      typeof initial === "string" && /[\r\n]/.test(initial)
        ? node("textarea")
        : node("input");
    if (input instanceof HTMLInputElement)
      input.type = schema.format === "password" ? "password" : "text";
    input.value = show(initial);
    const rendered = input.value;
    control = input;
    read = () => {
      // Untouched text goes back exactly, even "" or Windows line endings.
      if (typeof initial === "string" && input.value === rendered)
        return initial;
      return input.value === "" && initial === undefined
        ? undefined
        : input.value;
    };
  } else {
    const area = node("textarea");
    area.rows = 4;
    area.placeholder = "JSON";
    area.value = initial === undefined ? "" : JSON.stringify(initial, null, 2);
    control = area;
    read = () => {
      if (!area.value.trim()) return undefined;
      try {
        return parseJson(area.value);
      } catch {
        throw new Error(`${name} is not valid JSON.`);
      }
    };
  }

  control.name = name;
  const label = node("label", required ? `${name} *` : name, [control]);
  if (typeof schema.description === "string") label.title = schema.description;
  return {
    name,
    element: label,
    nullable,
    read: () => {
      const value = read();
      return value === undefined && storedNull && nullable ? null : value;
    },
  };
}

/** A form for an operation's parameters and body. */
function createForm(
  tool: McpTool,
  values: Json,
  record: Json | undefined,
  skip: string[] = [],
) {
  const root = tool.inputSchema;
  const properties = isMap(root.properties) ? root.properties : {};
  const required = Array.isArray(root.required) ? root.required : [];
  const element = node("div");
  const parameters: Field[] = [];
  const bodyFields: Field[] = [];
  let whole: Field | undefined;
  // A new record with required fields needs a body even when the document
  // does not say so, or an empty form would be sent without one.
  let needsBody = required.includes("body");

  for (const [name, schema] of Object.entries(properties)) {
    if (skip.includes(name)) continue;
    if (name === "body" && tool.bodyType) {
      const body = deref(schema, root);
      const inner = isMap(body.properties) ? body.properties : null;
      if (!inner) {
        whole = createField("body", body, required.includes("body"), record);
        element.append(whole.element);
        continue;
      }
      const needed = Array.isArray(body.required) ? body.required : [];
      if (needed.length && tool.method !== "PATCH") needsBody = true;
      for (const [key, child] of Object.entries(inner)) {
        const field = createField(
          key,
          deref(child, root),
          needed.includes(key),
          record?.[key],
        );
        bodyFields.push(field);
        element.append(field.element);
      }
      continue;
    }
    const field = createField(
      name,
      deref(schema, root),
      required.includes(name),
      values[name],
    );
    parameters.push(field);
    element.append(field.element);
  }

  function read() {
    const args: Json = {};
    for (const field of parameters) {
      const value = field.read();
      if (value !== undefined) args[field.name] = value;
    }
    for (const name of skip)
      if (values[name] !== undefined) args[name] = values[name];
    if (whole) {
      const value = whole.read();
      if (value !== undefined) args.body = value;
    } else if (bodyFields.length) {
      const body: Json = {};
      for (const field of bodyFields) {
        const value = field.read();
        // PATCH changes only what was edited.
        if (tool.method === "PATCH" && record) {
          const before = record[field.name];
          if (value === undefined && before !== undefined && before !== null) {
            // Leaving it out would keep the old value and look like success.
            if (!field.nullable)
              throw new Error(`${field.name} cannot be cleared.`);
            body[field.name] = null;
            continue;
          }
          if (show(value) === show(before)) continue;
        }
        if (value !== undefined) body[field.name] = value;
      }
      if (Object.keys(body).length || needsBody) args.body = body;
    }
    return args;
  }

  return { element, read, size: element.childElementCount };
}

/** The records inside a list response: the array, or its first array field. */
export function findRows(data: unknown): unknown[] | null {
  if (Array.isArray(data)) return data;
  if (!isMap(data)) return null;
  for (const key of ["data", "items", "results", "records", "content"])
    if (Array.isArray(data[key])) return data[key] as unknown[];
  return Object.values(data).find(Array.isArray) ?? null;
}

export function itemId(row: unknown, resource: ConsoleResource) {
  if (!isMap(row)) return undefined;
  for (const key of [resource.itemParam, "id", "uuid", "_id", "key", "slug"]) {
    const value = row[key];
    if (typeof value === "string" || typeof value === "number") return value;
  }
  return undefined;
}

export function mountConsole(
  target: HTMLElement,
  config: ConsoleConfig,
  deps: ConsoleDeps,
) {
  const credentials: Record<string, string> = {};
  const baseUrl = new URL(config.baseUrl || ".", document.baseURI).href;
  const main = node("main");
  const status = node("p");
  status.setAttribute("role", "status");

  const report = (message: string) => {
    status.textContent = message;
  };

  let writing = false;

  async function call(tool: McpTool, args: Json): Promise<Result | null> {
    // A second click must not send a change twice.
    if (!tool.readOnly && writing) return null;
    const checked = Object.fromEntries(
      Object.entries(args).map(([key, value]) => [
        key,
        isBig(value) ? Number(value) : value,
      ]),
    );
    const errors = validateArguments(tool.inputSchema, checked);
    if (errors.length) {
      report(errors.join("; "));
      return null;
    }
    if (!tool.readOnly) writing = true;
    try {
      const request = buildHttpRequest(tool, args, baseUrl, credentials);
      report(`${request.method} …`);
      const response = await deps.fetch(request.url, {
        method: request.method,
        headers: request.headers,
        body: request.body,
        // A redirect could carry credentials to another host.
        redirect: "error",
        credentials: "omit",
      });
      const text = await response.text();
      let data: unknown = text;
      try {
        data = parseJson(text);
      } catch {
        // Not JSON: shown as text.
      }
      report(`${response.status} ${response.statusText}`.trim());
      return { ok: response.ok, status: response.status, data };
    } catch (error) {
      report(
        `The request failed: ${error instanceof Error ? error.message : String(error)}. Check the URL and that the API allows this origin (CORS).`,
      );
      return null;
    } finally {
      if (!tool.readOnly) writing = false;
    }
  }

  const output = (data: unknown) =>
    node(
      "pre",
      typeof data === "string" ? data : JSON.stringify(data, null, 2),
    );

  function panel(title: string) {
    const element = node("section", "", [node("h3", title)]);
    element.tabIndex = -1;
    return element;
  }

  function openResource(resource: ConsoleResource) {
    // Path parameters above the item, such as a parent's id.
    const scope: Json = {};
    const view = node("div", "", [node("h2", resource.title)]);
    const results = node("div");
    const detail = node("div");
    const listTool = resource.list;
    // Without a list, the form asks which item to open.
    const entry = listTool ?? resource.read;
    const scopeForm = entry ? createForm(entry, {}, undefined) : null;

    function readScope() {
      if (!entry || !scopeForm) return null;
      let args: Json;
      try {
        args = scopeForm.read();
      } catch (error) {
        report((error as Error).message);
        return null;
      }
      for (const parameter of entry.parameters)
        if (parameter.in === "path") scope[parameter.arg] = args[parameter.arg];
      return args;
    }

    async function load() {
      if (!listTool) return;
      const args = readScope();
      if (!args) return;
      const result = await call(listTool, args);
      if (!result) return;
      results.textContent = "";
      const rows = result.ok ? findRows(result.data) : null;
      if (!rows) return void results.append(output(result.data));
      results.append(table(rows));
    }

    function table(rows: unknown[]) {
      const shown = rows.slice(0, MAX_ROWS);
      const keys = [
        ...new Set(
          shown.flatMap((row) => (isMap(row) ? Object.keys(row) : [])),
        ),
      ];
      const first = ["id", "name", "title"].filter((key) => keys.includes(key));
      const columns = [...new Set([...first, ...keys])].slice(0, MAX_COLUMNS);
      const actionable = resource.read || resource.update || resource.remove;
      const head = node("tr", "", [
        ...(columns.length ? columns : ["value"]).map((key) => node("th", key)),
        actionable ? node("th", "Actions") : null,
      ]);
      const body = shown.map((row) => {
        const id = itemId(row, resource);
        const cells = columns.length
          ? columns.map((key) =>
              node("td", show((row as Json)?.[key]).slice(0, 200)),
            )
          : [node("td", show(row))];
        const controls =
          actionable && id !== undefined
            ? node("td", "", [
                resource.read || resource.update
                  ? button("Open", () => void open(id, row as Json))
                  : null,
                resource.remove
                  ? button("Delete", () => void remove(id))
                  : null,
              ])
            : null;
        return node("tr", "", [...cells, controls]);
      });
      return node("div", "", [
        node(
          "p",
          rows.length > shown.length
            ? `${shown.length} of ${rows.length} rows shown.`
            : `${rows.length} rows.`,
        ),
        node("table", "", [node("thead", "", [head]), node("tbody", "", body)]),
      ]);
    }

    /** Arguments naming the item: its id and the ids of its parents. */
    function address(tool: McpTool, id: unknown) {
      const args: Json = {};
      for (const parameter of tool.parameters)
        if (parameter.in === "path") {
          const value =
            parameter.name === resource.itemParam ? id : scope[parameter.arg];
          if (value !== undefined) args[parameter.arg] = value;
        }
      return args;
    }

    async function open(id: unknown, row: Json) {
      let record = row;
      detail.textContent = "";
      if (resource.read) {
        const result = await call(resource.read, address(resource.read, id));
        if (!result) return;
        if (!result.ok) return void detail.replaceChildren(output(result.data));
        if (isMap(result.data))
          record =
            itemId(result.data, resource) === undefined &&
            isMap(result.data.data)
              ? result.data.data
              : result.data;
      }
      const box = panel(`${resource.title} ${show(id)}`);
      box.append(output(record));
      const tool = resource.update;
      if (tool) {
        const fixed = address(tool, id);
        const form = createForm(tool, fixed, record, Object.keys(fixed));
        box.append(
          node("h4", "Edit"),
          form.element,
          button("Save", () => void submit(tool, form.read, load)),
        );
      }
      detail.replaceChildren(box);
      box.focus();
    }

    async function remove(id: unknown) {
      const tool = resource.remove!;
      if (!deps.confirm(`Delete ${resource.title} ${show(id)}?`)) return;
      const result = await call(tool, address(tool, id));
      if (!result) return;
      if (!result.ok) return void detail.replaceChildren(output(result.data));
      detail.textContent = "";
      await load();
    }

    const openEntry = () => {
      const args = readScope();
      const tool = resource.read;
      if (!args || !tool) return;
      const own = tool.parameters.find((p) => p.name === resource.itemParam);
      const id = own ? args[own.arg] : undefined;
      if (id === undefined) return report(`${resource.itemParam} is required`);
      void open(id, {});
    };
    if (scopeForm)
      view.append(
        scopeForm.element,
        listTool
          ? button("Load", () => void load())
          : button("Open", openEntry),
      );
    const create = resource.create;
    if (create) {
      const holder = node("div");
      view.append(
        button("New", () => {
          const fixed: Json = {};
          for (const parameter of create.parameters)
            if (parameter.in === "path" && scope[parameter.arg] !== undefined)
              fixed[parameter.arg] = scope[parameter.arg];
          const form = createForm(create, fixed, undefined);
          const box = panel(`New in ${resource.title}`);
          box.append(
            form.element,
            button("Create", () => {
              // A form left filled would create the record again.
              void submit(create, form.read, async () => {
                holder.textContent = "";
                await load();
              });
            }),
          );
          holder.replaceChildren(box);
          box.focus();
        }),
        holder,
      );
    }
    view.append(detail, results);
    main.replaceChildren(view);
  }

  async function submit(
    tool: McpTool,
    read: () => Json,
    after: () => Promise<void>,
  ) {
    let args: Json;
    try {
      args = read();
    } catch (error) {
      return report((error as Error).message);
    }
    const result = await call(tool, args);
    if (!result) return;
    if (!result.ok)
      return report(`${result.status}: ${show(result.data).slice(0, 500)}`);
    const message = status.textContent ?? "";
    await after();
    report(`Saved (${message}).`);
  }

  function openAction(tool: McpTool) {
    const form = createForm(tool, {}, undefined);
    const results = node("div");
    main.replaceChildren(
      node("div", "", [
        node("h2", tool.title),
        node("p", `${tool.method} ${tool.path}`),
        form.element,
        button("Send", () => {
          let args: Json;
          try {
            args = form.read();
          } catch (error) {
            return report((error as Error).message);
          }
          if (
            tool.destructive &&
            !deps.confirm(`Run ${tool.method} ${tool.path}?`)
          )
            return;
          void call(tool, args).then((result) => {
            if (result) results.replaceChildren(output(result.data));
          });
        }),
        results,
      ]),
    );
  }

  function credentialFields() {
    const tools = [
      ...config.actions,
      ...config.resources.flatMap((r) =>
        [r.list, r.create, r.read, r.update, r.remove].filter(
          (tool): tool is McpTool => Boolean(tool),
        ),
      ),
    ];
    const schemes = new Map<string, McpAuth>();
    for (const tool of tools)
      for (const auth of tool.security.flat()) schemes.set(auth.id, auth);
    if (!schemes.size) return null;
    const box = node("fieldset", "", [node("legend", "Credentials")]);
    for (const auth of schemes.values())
      authEnvNames(auth).forEach((key, index) => {
        const input = node("input");
        const secret = auth.kind !== "basic" || index === 1;
        input.type = secret ? "password" : "text";
        input.autocomplete = "off";
        input.addEventListener("input", () => {
          if (input.value) credentials[key] = input.value;
          else delete credentials[key];
        });
        const suffix =
          auth.kind === "basic" ? (index ? "password" : "username") : auth.kind;
        box.append(node("label", `${auth.id} ${suffix}`, [input]));
      });
    return box;
  }

  const navigation = node("nav", "", [
    ...config.resources.map((resource) =>
      button(resource.title, () => openResource(resource)),
    ),
    config.actions.length ? node("h4", "Actions") : null,
    ...config.actions.map((tool) => button(tool.title, () => openAction(tool))),
  ]);
  target.replaceChildren(
    node("header", "", [node("h1", config.title), credentialFields()]),
    status,
    node("div", "", [navigation, main]),
  );
  target.lastElementChild!.className = "layout";
}
