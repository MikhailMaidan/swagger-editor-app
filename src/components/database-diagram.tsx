"use client";

import { useRef, useState } from "react";
import type { DbTable } from "@/lib/relational-design";
import { useI18n } from "./i18n-provider";

const rowHeight = 24;
const cardWidth = 288;
const width = 744;
const short = (text: string, max: number) =>
  text.length > max ? text.slice(0, max - 1) + "…" : text;

function neighborhood(tables: DbTable[], focus: string) {
  const names = new Set([focus]);
  for (const table of tables) {
    const targets = table.columns.flatMap((col) =>
      col.reference ? [col.reference.table] : [],
    );
    if (table.name === focus || targets.includes(focus)) {
      names.add(table.name);
      if (table.bridge || table.name === focus)
        for (const target of targets) names.add(target);
    }
  }
  return tables.filter((table) => names.has(table.name));
}

function layout(tables: DbTable[]) {
  const bottom = [16, 16];
  const cards = tables.map((table) => {
    const side = bottom[0] <= bottom[1] ? 0 : 1;
    const x = side === 0 ? 16 : width - cardWidth - 16,
      y = bottom[side];
    const height = 44 + rowHeight * table.columns.length;
    bottom[side] += height + 22;
    return { table, x, y, height, side };
  });
  const byName = new Map(cards.map((card) => [card.table.name, card]));
  const edges = cards.flatMap(({ table, x, y, side }) =>
    table.columns.flatMap((column, index) => {
      const ref = column.reference;
      if (!ref) return [];
      const target = byName.get(ref.table);
      if (!target) return [];
      const pk = target.table.columns.findIndex((c) => c.name === ref.column);
      return [
        {
          from: table.name,
          to: ref.table,
          field: column.name,
          key: ref.column,
          startX: x + (side === 0 ? cardWidth : 0),
          startY: y + 48 + rowHeight * index,
          endX: target.x + (target.side === 0 ? cardWidth : 0),
          endY: target.y + 48 + rowHeight * pk,
        },
      ];
    }),
  );
  return { cards, edges, height: Math.max(...bottom) };
}

export function DatabaseDiagram({
  tables,
  initial,
  edit,
  download,
}: {
  tables: DbTable[];
  initial: string;
  edit: (source: string) => void;
  download: (svg: string) => void;
}) {
  const { t } = useI18n();
  const [picked, setPicked] = useState(initial);
  const [near, setNear] = useState(false);
  const [zoom, setZoom] = useState(90);
  const svg = useRef<SVGSVGElement>(null);
  const focus = tables.find((table) => table.name === picked) ?? tables[0];
  const { cards, edges, height } = layout(
    near ? neighborhood(tables, focus.name) : tables,
  );
  const connected = (edge: (typeof edges)[number]) =>
    edge.from === focus.name || edge.to === focus.name;

  function exportSvg() {
    if (!svg.current) return;
    const snapshot = svg.current.cloneNode(true) as SVGSVGElement;
    snapshot.setAttribute("width", String(width));
    snapshot.setAttribute("height", String(height));
    for (const node of snapshot.querySelectorAll('[role="button"]')) {
      node.removeAttribute("role");
      node.removeAttribute("tabindex");
      node.removeAttribute("cursor");
      node.removeAttribute("aria-pressed");
    }
    download(new XMLSerializer().serializeToString(snapshot));
  }
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-1">
          <input
            type="checkbox"
            checked={near}
            onChange={(e) => setNear(e.target.checked)}
          />
          {t("db.near")}
        </label>
        <label className="flex items-center gap-1">
          {t("db.zoom")}{" "}
          <input
            className="w-20"
            type="range"
            min="45"
            max="150"
            step="5"
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
          />
          {zoom}%
        </label>
        <button
          type="button"
          className="rounded-lg bg-violet-100 px-3 py-2 font-bold text-violet-900"
          onClick={exportSvg}
        >
          {t("db.svg")}
        </button>
      </div>
      <p>{t("db.legend")}</p>
      <div className="max-h-[32rem] overflow-auto rounded-xl border border-violet-100 bg-[#f8f8fc]">
        <svg
          ref={svg}
          role="group"
          aria-label={t("db.diagram")}
          width={(width * zoom) / 100}
          height={(height * zoom) / 100}
          viewBox={"0 0 " + width + " " + height}
          style={{ maxWidth: "none" }}
          fontFamily="ui-monospace,monospace"
          fontSize="12"
        >
          <rect width={width} height={height} fill="#f8f8fc" />
          {edges
            .sort((a, b) => Number(connected(a)) - Number(connected(b)))
            .map((edge, index) => {
              const { startX: sx, startY: sy, endX: ex, endY: ey } = edge;
              const active = connected(edge);
              const lane = width / 2 + ((index % 13) - 6) * 8;
              const stroke = active ? "#7342c6" : "#c1bbd6";
              const direction = ex > width / 2 ? 1 : -1;
              return (
                <g key={edge.from + "." + edge.field}>
                  <title>
                    {edge.from +
                      "." +
                      edge.field +
                      " → " +
                      edge.to +
                      "." +
                      edge.key}
                  </title>
                  <path
                    d={
                      "M " +
                      sx +
                      " " +
                      sy +
                      " H " +
                      lane +
                      " V " +
                      ey +
                      " H " +
                      ex
                    }
                    stroke={stroke}
                    strokeWidth={active ? 2 : 1}
                    fill="none"
                    strokeLinejoin="round"
                  />
                  <circle
                    cx={sx + (sx < width / 2 ? 5 : -5)}
                    cy={sy}
                    r="3"
                    fill={stroke}
                  />
                  <path
                    d={
                      "M " +
                      ex +
                      " " +
                      ey +
                      " l " +
                      -8 * direction +
                      " -5 v 10 Z"
                    }
                    fill={stroke}
                  />
                </g>
              );
            })}
          {cards.map(({ table, x, y, height }) => {
            const selected = table === focus;
            const select = () => setPicked(table.name);
            return (
              <g
                key={table.name}
                transform={"translate(" + x + " " + y + ")"}
                role="button"
                tabIndex={0}
                aria-label={table.name}
                aria-pressed={selected}
                cursor="pointer"
                onClick={select}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    select();
                  }
                }}
              >
                <title>{table.name}</title>
                <rect
                  width={cardWidth}
                  height={height}
                  rx="9"
                  fill="white"
                  stroke={selected ? "#7342c6" : "#d3d1e3"}
                  strokeWidth={selected ? 2 : 1}
                />
                <rect
                  width={cardWidth}
                  height="33"
                  rx="8"
                  fill={
                    selected ? "#6134aa" : table.bridge ? "#106559" : "#252348"
                  }
                />
                <text x="12" y="21" fontWeight="bold" fill="white">
                  {short(table.name, 35)}
                </text>
                {table.columns.map((col, i) => {
                  const key = table.primary.includes(col.name),
                    fk = col.reference;
                  return (
                    <g
                      key={col.name}
                      transform={"translate(0 " + (52 + i * rowHeight) + ")"}
                    >
                      <title>
                        {col.name +
                          (fk ? " → " + fk.table + "." + fk.column : "")}
                      </title>
                      <text
                        x="10"
                        fill={key ? "#6934ac" : "#106559"}
                        fontSize="10"
                        fontWeight="bold"
                      >
                        {key ? "PK" : ""}
                        {fk ? "FK" : ""}
                      </text>
                      <text x="42" fill="#252348">
                        {short(col.name, 20)}
                        {col.required ? "*" : ""}
                      </text>
                      <text
                        x="277"
                        textAnchor="end"
                        fill="#645f7c"
                        fontSize="11"
                      >
                        {col.type}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <code className="break-all font-bold">{focus.name}</code>
        {!focus.bridge && (
          <button
            type="button"
            className="font-bold text-violet-800 underline"
            onClick={() => edit(focus.source)}
          >
            {t("db.edit", { name: focus.name })}
          </button>
        )}
      </div>
      <ul className="max-h-36 space-y-1 overflow-auto font-mono">
        {edges.filter(connected).map((edge) => (
          <li key={edge.from + "." + edge.field} className="break-all">
            <button
              type="button"
              className="text-left text-violet-800 hover:underline"
              onClick={() =>
                setPicked(edge.from === focus.name ? edge.to : edge.from)
              }
            >
              {edge.from + "." + edge.field + " → " + edge.to + "." + edge.key}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
