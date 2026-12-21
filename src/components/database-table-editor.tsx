"use client";

import { useState } from "react";
import {
  MAX_ENTITIES,
  MAX_FIELDS,
  MAX_NAME,
  MAX_TOTAL_FIELDS,
  isKeyType,
  scalarKinds,
  sqlName,
  type DesignEntity,
  type DesignField,
  type IndexMode,
  type RelationalDesign,
  type StorageKind,
} from "@/lib/relational-design";
import { useI18n } from "./i18n-provider";

const input =
  "mt-1 w-full min-w-0 rounded-lg border border-[color:var(--color-brand-border)] bg-white px-2 py-2 font-mono text-xs font-medium focus:border-violet-600 disabled:bg-slate-100";
const action =
  "rounded-lg border border-violet-200 bg-white px-3 py-2 font-bold text-violet-800 hover:bg-violet-50 disabled:opacity-50";
const kinds: StorageKind[] = [...scalarKinds, "reference", "list"];
const indexes: IndexMode[] = ["none", "index", "unique"];

function occupied(design: RelationalDesign) {
  return new Set(
    design.entities.flatMap((entity) => [
      entity.name,
      ...entity.fields.filter((f) => f.kind === "list").map((f) => f.name),
    ]),
  );
}

export function DatabaseTableEditor({
  design,
  entity,
  select,
  update,
}: {
  design: RelationalDesign;
  entity: DesignEntity;
  select: (source: string) => void;
  update: (design: RelationalDesign) => void;
}) {
  const { t } = useI18n();
  const [search, setSearch] = useState("");
  const terms = search.toLowerCase().trim().split(/\s+/);
  const matches = design.entities.filter((e) => {
    const text = [
      e.name,
      e.source,
      ...e.fields.flatMap((f) => [f.name, f.source]),
    ]
      .join(" ")
      .toLowerCase();
    return terms.every((term) => text.includes(term));
  });
  const fieldCount = design.entities.reduce((n, e) => n + e.fields.length, 0);

  function patchEntity(item: DesignEntity, changes: Partial<DesignEntity>) {
    update({
      ...design,
      entities: design.entities.map((e) =>
        e === item ? { ...item, ...changes } : e,
      ),
    });
  }
  function patchField(field: DesignField, changes: Partial<DesignField>) {
    patchEntity(entity, {
      fields: entity.fields.map((f) =>
        f === field ? { ...field, ...changes } : f,
      ),
    });
  }
  function changeKind(field: DesignField, kind: StorageKind) {
    const changes: Partial<DesignField> = { kind };
    if (kind === "list" || kind === "reference") {
      changes.target =
        field.target ||
        design.entities.find((e) => e.included && e !== entity)?.source ||
        entity.source;
      if (field.kind !== "reference") changes.index = "index";
    }
    if (kind === "list") {
      changes.name = sqlName(
        entity.name + "_" + field.source,
        occupied(design),
        "items",
      );
    } else if (field.kind === "list") {
      changes.name = sqlName(
        field.source + (kind === "reference" ? "_id" : ""),
        new Set(entity.fields.map((f) => f.name)),
        "field",
      );
    }
    patchField(field, changes);
  }
  function addTable() {
    const names = occupied(design);
    design.entities.forEach((e) => names.add(e.source));
    const name = sqlName("new_table", names, "model");
    update({
      ...design,
      entities: [
        ...design.entities,
        { source: name, name, included: true, key: null, fields: [] },
      ],
    });
    select(name);
    setSearch("");
  }
  function addColumn() {
    const names = new Set(entity.fields.flatMap((f) => [f.source, f.name]));
    const name = sqlName("new_column", names, "field");
    patchEntity(entity, {
      fields: [
        ...entity.fields,
        {
          source: name,
          name,
          included: true,
          kind: "text",
          target: "",
          required: false,
          index: "none",
        },
      ],
    });
  }
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          aria-label={t("db.search")}
          placeholder={t("db.search")}
          className={input + " mt-0 min-w-36 flex-1"}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button
          type="button"
          className={action}
          onClick={addTable}
          disabled={design.entities.length >= MAX_ENTITIES}
        >
          + {t("db.newTable")}
        </button>
      </div>
      <div className="flex max-h-36 flex-wrap gap-1.5 overflow-auto p-0.5">
        {!matches.length && <p>{t("db.noMatch")}</p>}
        {matches.map((e) => (
          <div
            key={e.source}
            className={
              "flex min-w-0 items-center gap-1.5 rounded-lg border px-2 " +
              (e === entity
                ? "border-violet-500 bg-violet-50 text-violet-900"
                : "border-slate-200")
            }
          >
            <input
              type="checkbox"
              checked={e.included}
              aria-label={t("db.include", { name: e.source })}
              onChange={(ev) => patchEntity(e, { included: ev.target.checked })}
            />
            <button
              type="button"
              title={e.source}
              aria-pressed={e === entity}
              onClick={() => select(e.source)}
              className={
                "min-w-0 truncate py-2 font-mono font-bold " +
                (!e.included ? "text-slate-500 line-through" : "")
              }
            >
              {e.name || e.source}
            </button>
          </div>
        ))}
      </div>
      <div className="rounded-xl bg-[#f6f4ff] p-3">
        <h4 className="mb-2 break-all font-bold text-violet-950">
          {entity.source}
        </h4>
        <div className="grid gap-2 [grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr))]">
          <label className="font-bold">
            {t("db.entity")}
            <input
              className={input}
              value={entity.name}
              maxLength={MAX_NAME}
              spellCheck={false}
              onChange={(e) => patchEntity(entity, { name: e.target.value })}
            />
          </label>
          <label className="font-bold">
            {t("db.primary")}
            <select
              className={input}
              value={entity.key ?? ""}
              onChange={(e) =>
                patchEntity(entity, { key: e.target.value || null })
              }
            >
              <option value="">{t("db.generated")}</option>
              {entity.fields
                .filter((f) => f.included && isKeyType(f.kind))
                .map((f) => (
                  <option key={f.source} value={f.source}>
                    {f.name}
                  </option>
                ))}
            </select>
          </label>
        </div>
        <p className="mt-2 text-[11px] text-slate-600">{t("db.rules")}</p>
      </div>
      <div className="max-h-[32rem] space-y-2 overflow-auto">
        {entity.fields.map((field) => {
          const primary = field.source === entity.key;
          const relation = field.kind === "reference" || field.kind === "list";
          return (
            <fieldset
              key={field.source}
              className="min-w-0 rounded-xl border border-slate-200 px-3 pb-3"
            >
              <legend className="max-w-full break-all px-1 font-mono font-bold">
                {field.source}
              </legend>
              <div className="flex flex-wrap items-center justify-between gap-2 py-1">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    disabled={primary}
                    checked={field.included}
                    onChange={(e) =>
                      patchField(field, { included: e.target.checked })
                    }
                  />
                  {t("db.include", { name: field.source })}
                </label>
                {primary && (
                  <span className="rounded bg-violet-100 px-2 py-1 font-bold text-violet-900">
                    PK
                  </span>
                )}
                {field.included && field.kind !== "list" && (
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      disabled={primary}
                      checked={primary || field.required}
                      onChange={(e) =>
                        patchField(field, { required: e.target.checked })
                      }
                    />
                    {t("db.required")}
                  </label>
                )}
              </div>
              {field.included && (
                <div className="grid gap-2 [grid-template-columns:repeat(auto-fit,minmax(min(100%,130px),1fr))]">
                  <label>
                    {t(field.kind === "list" ? "db.linkName" : "db.column")}
                    <input
                      className={input}
                      value={field.name}
                      maxLength={MAX_NAME}
                      spellCheck={false}
                      onChange={(e) =>
                        patchField(field, { name: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    {t("db.storage")}
                    <select
                      className={input}
                      value={field.kind}
                      onChange={(e) =>
                        changeKind(field, e.target.value as StorageKind)
                      }
                    >
                      {kinds.map((kind) => (
                        <option
                          key={kind}
                          value={kind}
                          disabled={primary && !isKeyType(kind)}
                        >
                          {t(`db.type.${kind}`)}
                        </option>
                      ))}
                    </select>
                  </label>
                  {relation && (
                    <label>
                      {t("db.target")}
                      <select
                        className={input}
                        value={field.target}
                        onChange={(e) =>
                          patchField(field, { target: e.target.value })
                        }
                      >
                        {design.entities.map((e) => (
                          <option key={e.source} value={e.source}>
                            {e.source}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  {!primary && field.kind !== "list" && (
                    <label>
                      {t("db.index")}
                      <select
                        className={input}
                        value={field.index}
                        onChange={(e) =>
                          patchField(field, {
                            index: e.target.value as IndexMode,
                          })
                        }
                      >
                        {indexes.map((mode) => (
                          <option key={mode} value={mode}>
                            {t(`db.index.${mode}`)}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
              )}
              {field.included && field.kind === "list" && (
                <p className="mt-2 text-slate-600">{t("db.listHelp")}</p>
              )}
            </fieldset>
          );
        })}
      </div>
      <button
        type="button"
        className={action}
        disabled={
          entity.fields.length >= MAX_FIELDS || fieldCount >= MAX_TOTAL_FIELDS
        }
        onClick={addColumn}
      >
        + {t("db.newColumn")}
      </button>
    </div>
  );
}
