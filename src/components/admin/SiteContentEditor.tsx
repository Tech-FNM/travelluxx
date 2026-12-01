import React, { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, RotateCcw, Search, X, ExternalLink, ArrowRight } from "lucide-react";
import { CONTENT_PAGES } from "../../content/pageLayout";
import type { ContentField, ContentSection, PageItem } from "../../content/types";

interface Props {
  settings: any;
  setSettings: (updater: (prev: any) => any) => void;
  onSave: () => void;
  saving: boolean;
  /** Opens the media library; the chosen image is written to settings[key]. */
  pickImage: (key: string) => void;
  /** Show only these pages (ids from src/content/pageLayout.ts). Default: every page. */
  pageIds?: string[];
  /** Inside another editor: no page header, no page jump bar. */
  embedded?: boolean;
  /** Opens a dashboard path for sections that have their own manager. */
  onNavigate?: (path: string) => void;
  /** The dashboard path this editor is shown on; links back to it are left out. */
  currentPath?: string;
  /** Extra controls shown inside a section, keyed by section id (e.g. the reviews or FAQ list). */
  extras?: Record<string, React.ReactNode>;
  /** Show the page-order number on each section. Off when embedded in a form that numbers its own sections. */
  numbered?: boolean;
  saveLabel?: string;
}

const matchesField = (f: ContentField, q: string, settings: any) =>
  f.label.toLowerCase().includes(q) ||
  f.key.toLowerCase().includes(q) ||
  String(settings?.[f.key] ?? f.default).toLowerCase().includes(q);

/**
 * Every editable text, link, image and switch on the public site, page by page, with each page's
 * sections numbered in the order the page shows them (src/content/pageLayout.ts). Sections that
 * have their own manager (services, areas, articles, page banners) appear in place as a link.
 */
export default function SiteContentEditor({
  settings,
  setSettings,
  onSave,
  saving,
  pickImage,
  pageIds,
  embedded = false,
  onNavigate,
  currentPath,
  extras = {},
  numbered = true,
  saveLabel = "Save all changes",
}: Props) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Record<string, boolean>>({});

  const pages = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CONTENT_PAGES.filter((p) => !pageIds || pageIds.includes(p.id))
      .map((page) => {
        const items = page.items
          // Number by the page's own order, before filtering, so "Section 7" always means the 7th on the page.
          .map((item, index) => ({ item, number: index + 1 }))
          .filter(({ item }) => item.kind !== "link" || item.link.href !== currentPath)
          .filter(({ item }) => {
            if (!q) return true;
            if (item.kind === "link") return item.link.title.toLowerCase().includes(q);
            const s = item.section;
            return s.title.toLowerCase().includes(q) || s.fields.some((f) => matchesField(f, q, settings));
          });
        return { ...page, items };
      })
      .filter((page) => page.items.length > 0);
  }, [query, settings, pageIds, currentPath]);

  const set = (key: string, value: any) => setSettings((prev: any) => ({ ...prev, [key]: value }));
  const reset = (key: string) => setSettings((prev: any) => ({ ...prev, [key]: "" }));
  const isCustom = (f: ContentField) => {
    const v = settings?.[f.key];
    if (f.type === "toggle") return v === true || v === false || v === "true" || v === "false";
    return v !== undefined && v !== null && String(v).trim() !== "";
  };
  const sectionKey = (pageId: string, sectionId: string) => `${pageId}:${sectionId}`;
  const setPageOpen = (pageId: string, items: { item: PageItem }[], value: boolean) =>
    setOpen((o) => {
      const next = { ...o };
      for (const { item } of items) if (item.kind === "section") next[sectionKey(pageId, item.section.id)] = value;
      return next;
    });

  const totalFields = CONTENT_PAGES.filter((p) => !pageIds || pageIds.includes(p.id)).reduce(
    (n, p) => n + p.items.reduce((m, it) => m + (it.kind === "section" ? it.section.fields.length : 0), 0),
    0
  );

  const inputClass =
    "w-full border border-[#8c8f94] bg-white rounded px-2.5 py-1.5 text-xs text-[#1d2327] focus:outline-none focus:border-[#2271b1] placeholder:text-[#a7aaad]";

  const renderField = (f: ContentField) => {
    const value = settings?.[f.key];
    const str = value === undefined || value === null || typeof value === "object" ? "" : String(value);

    let control: React.ReactNode;
    if (f.type === "toggle") {
      const on = value === true || value === "true" ? true : value === false || value === "false" ? false : f.default !== "false";
      control = (
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs">
          <input type="checkbox" checked={on} onChange={(e) => set(f.key, e.target.checked)} className="h-4 w-4" />
          <span className={on ? "font-semibold text-emerald-700" : "text-[#646970]"}>{on ? "Shown on the website" : "Hidden"}</span>
        </label>
      );
    } else if (f.type === "image") {
      const src = str || f.default;
      control = (
        <div className="flex flex-wrap items-center gap-3">
          {src ? (
            <div className="relative flex h-16 w-28 items-center justify-center overflow-hidden rounded border border-[#c3c4c7] bg-[#f6f7f7]">
              <img src={src} alt="" className="max-h-full max-w-full object-cover" />
              {!str && <span className="absolute bottom-0 left-0 right-0 bg-black/50 text-center text-[9px] text-white">default</span>}
            </div>
          ) : null}
          <button type="button" onClick={() => pickImage(f.key)} className="rounded border border-[#c3c4c7] bg-[#f6f7f7] px-3 py-1 text-xs text-[#2271b1] hover:bg-[#f0f0f1]">
            {str ? "Change image" : "Select image"}
          </button>
          <input type="text" value={str} onChange={(e) => set(f.key, e.target.value)} placeholder="or paste an image URL" className={`${inputClass} max-w-xs`} />
        </div>
      );
    } else if (f.type === "textarea" || f.type === "lines") {
      control = (
        <textarea
          rows={f.type === "lines" ? Math.min(10, Math.max(3, f.default.split("\n").length + 1)) : 3}
          value={str}
          onChange={(e) => set(f.key, e.target.value)}
          placeholder={f.default}
          className={inputClass}
        />
      );
    } else {
      control = <input type="text" value={str} onChange={(e) => set(f.key, e.target.value)} placeholder={f.default} className={inputClass} />;
    }

    return (
      <div key={f.key} className="grid grid-cols-1 gap-1.5 border-b border-[#f0f0f1] py-3 last:border-b-0 md:grid-cols-[220px_1fr] md:gap-4">
        <div>
          <span className="block text-xs font-semibold text-[#1d2327]">{f.label}</span>
          {f.type === "lines" && <span className="block text-[10px] text-[#646970]">One item per line</span>}
          {f.type === "url" && <span className="block text-[10px] text-[#646970]">/page, #section, https://, tel:, mailto:</span>}
          {f.help && <span className="block text-[10px] text-[#646970]">{f.help}</span>}
        </div>
        <div className="space-y-1">
          {control}
          <div className="flex items-center gap-3 text-[10px] text-[#646970]">
            {isCustom(f) ? (
              <button type="button" onClick={() => reset(f.key)} className="inline-flex items-center gap-1 text-[#2271b1] hover:underline">
                <RotateCcw className="h-3 w-3" /> Reset to default
              </button>
            ) : (
              f.type !== "toggle" && <span>Using the default text</span>
            )}
            <code className="text-[#a7aaad]">{f.key}</code>
          </div>
        </div>
      </div>
    );
  };

  const renderSection = (pageId: string, section: ContentSection, number: number) => {
    const k = sectionKey(pageId, section.id);
    const expanded = query ? true : !!open[k];
    const custom = section.fields.filter(isCustom).length;
    const q = query.trim().toLowerCase();
    const fields = q && !section.title.toLowerCase().includes(q) ? section.fields.filter((f) => matchesField(f, q, settings)) : section.fields;
    return (
      <div key={k} id={`content-${k}`} className="rounded-sm border border-[#c3c4c7] bg-white">
        <button
          type="button"
          onClick={() => setOpen((o) => ({ ...o, [k]: !expanded }))}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[#f6f7f7]"
        >
          <span className="flex items-center gap-2.5">
            {expanded ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}
            {numbered && (
              <span className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-[#2271b1] px-1.5 text-[11px] font-bold text-white">
                {number}
              </span>
            )}
            <span className="text-sm font-semibold text-[#1d2327]">{section.title}</span>
          </span>
          <span className="shrink-0 text-[11px] text-[#646970]">
            {section.fields.length} fields{custom ? ` · ${custom} edited` : ""}
          </span>
        </button>
        {expanded && (
          <div className="border-t border-[#f0f0f1] px-4 pb-3">
            {section.description && <p className="pt-3 text-xs text-[#646970]">{section.description}</p>}
            {fields.map(renderField)}
            {extras[section.id] && <div className="mt-3 border-t border-[#f0f0f1] pt-3">{extras[section.id]}</div>}
          </div>
        )}
      </div>
    );
  };

  const renderLink = (pageId: string, item: Extract<PageItem, { kind: "link" }>["link"], number: number) => (
    <div key={`${pageId}:${item.id}`} className="flex flex-col gap-2 rounded-sm border border-dashed border-[#c3c4c7] bg-[#f6f7f7] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <span className={`flex items-start gap-2.5 ${numbered ? "" : "pl-6"}`}>
        {numbered && (
          <span className="ml-6 flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full border border-[#2271b1] px-1.5 text-[11px] font-bold text-[#2271b1]">
            {number}
          </span>
        )}
        <span>
          <span className="block text-sm font-semibold text-[#1d2327]">{item.title}</span>
          {item.description && <span className="block text-[11px] text-[#646970]">{item.description}</span>}
        </span>
      </span>
      {onNavigate ? (
        <button
          type="button"
          onClick={() => onNavigate(item.href)}
          className="inline-flex shrink-0 items-center gap-1.5 self-start rounded border border-[#2271b1] bg-white px-3 py-1 text-xs font-semibold text-[#2271b1] hover:bg-[#f0f6fc] sm:self-auto"
        >
          {item.linkLabel} <ArrowRight className="h-3 w-3" />
        </button>
      ) : (
        <span className="text-xs text-[#646970]">{item.linkLabel}</span>
      )}
    </div>
  );

  const saveButton = (
    <button type="button" onClick={onSave} disabled={saving} className="rounded bg-[#2271b1] px-4 py-2 text-xs font-semibold text-white hover:bg-[#135e96] disabled:opacity-60">
      {saving ? "Saving..." : saveLabel}
    </button>
  );

  return (
    <div className="space-y-4">
      {!embedded && (
        <div className="flex flex-col gap-3 rounded-sm border border-[#c3c4c7] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#1d2327]">Site Content</h2>
            <p className="text-xs text-[#646970]">
              Every page of the website, section by section in the order the page shows them ({totalFields} fields). Leave a field empty to use the default shown in grey.
            </p>
          </div>
          {saveButton}
        </div>
      )}

      {embedded && (
        <div className="flex flex-col gap-2 rounded-sm border border-[#c3c4c7] border-l-4 border-l-[#2271b1] bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[#2c3338]">
            {numbered
              ? "Every section of this page, numbered in the order it appears on the website. Open a section to edit it."
              : "Open a section to edit it."}
          </p>
          {saveButton}
        </div>
      )}

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8c8f94]" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search any text on the website, e.g. 'Get a quote'"
          className="w-full rounded-sm border border-[#8c8f94] bg-white py-2 pl-9 pr-9 text-sm focus:border-[#2271b1] focus:outline-none"
        />
        {query && (
          <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8c8f94]">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {!embedded && !query && (
        <nav aria-label="Pages" className="flex flex-wrap gap-2">
          {pages.map((page) => (
            <a
              key={page.id}
              href={`#content-page-${page.id}`}
              className="rounded-full border border-[#c3c4c7] bg-white px-3 py-1 text-xs font-semibold text-[#2271b1] hover:border-[#2271b1]"
            >
              {page.name} <span className="font-normal text-[#646970]">· {page.items.length}</span>
            </a>
          ))}
        </nav>
      )}

      {pages.length === 0 && <p className="text-xs text-[#646970]">Nothing matches "{query}".</p>}

      {pages.map((page) => (
        <div key={page.id} id={`content-page-${page.id}`} className="scroll-mt-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <h3 className="text-sm font-bold uppercase tracking-wide text-[#1d2327]">
              {page.name} <span className="font-normal normal-case text-[#646970]">· {page.items.length} sections</span>
            </h3>
            <div className="flex items-center gap-3 text-xs">
              {!query && (
                <>
                  <button type="button" onClick={() => setPageOpen(page.id, page.items, true)} className="text-[#2271b1] hover:underline">
                    Open all
                  </button>
                  <button type="button" onClick={() => setPageOpen(page.id, page.items, false)} className="text-[#2271b1] hover:underline">
                    Close all
                  </button>
                </>
              )}
              {page.preview && (
                <a href={page.preview} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#2271b1] hover:underline">
                  View page <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
          {page.items.map(({ item, number }) =>
            item.kind === "section" ? renderSection(page.id, item.section, number) : renderLink(page.id, item.link, number)
          )}
        </div>
      ))}

      <div className="flex justify-end">{saveButton}</div>
    </div>
  );
}
