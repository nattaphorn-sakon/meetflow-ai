"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search } from "lucide-react";

export type SearchableSelectOption = {
  value: string;
  label: string;
  description?: string;
  leading?: ReactNode;
};

type SearchableSelectProps = {
  value: string;
  options: SearchableSelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  searchable?: boolean;
};

export default function SearchableSelect({
  value,
  options,
  onChange,
  placeholder = "Select",
  searchPlaceholder = "Search...",
  disabled = false,
  searchable = true,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(0);
  const [menuRect, setMenuRect] = useState<DOMRect | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const selected = options.find((item) => item.value === value);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.description ?? "").toLowerCase().includes(q)
    );
  }, [options, query]);

  const updateRect = () => {
    const node = triggerRef.current;
    if (!node) return;
    setMenuRect(node.getBoundingClientRect());
  };

  useEffect(() => {
    if (!open) return;
    updateRect();
    setHighlight(Math.max(0, filtered.findIndex((item) => item.value === value)));
    const onReposition = () => updateRect();
    window.addEventListener("resize", onReposition);
    window.addEventListener("scroll", onReposition, true);
    return () => {
      window.removeEventListener("resize", onReposition);
      window.removeEventListener("scroll", onReposition, true);
    };
  }, [open, filtered, value]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => searchRef.current?.focus(), 0);
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
      setQuery("");
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const choose = (next: string) => {
    onChange(next);
    setOpen(false);
    setQuery("");
  };

  const onTriggerKey = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setOpen(true);
    }
  };

  const onMenuKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlight((index) => Math.min(filtered.length - 1, index + 1));
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlight((index) => Math.max(0, index - 1));
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const item = filtered[highlight];
      if (item) choose(item.value);
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          setOpen((current) => !current);
        }}
        onKeyDown={onTriggerKey}
        className="box-border flex h-[52px] min-h-[52px] w-full shrink-0 items-center gap-2.5 rounded-xl border border-[var(--mf-border)] bg-[var(--mf-card)] px-3.5 text-left disabled:cursor-default disabled:opacity-80"
      >
        <span className="min-w-0 flex-1">
          {selected ? (
            <span className="flex items-center gap-2.5">
              {selected.leading}
              <span className="block truncate text-[15px] font-semibold">{selected.label}</span>
            </span>
          ) : (
            <span className="text-[15px] text-gray-400">{placeholder}</span>
          )}
        </span>
        <ChevronDown size={16} className="shrink-0 text-gray-400" />
      </button>

      {open && menuRect && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={menuRef}
              id={listId}
              role="listbox"
              tabIndex={-1}
              onKeyDown={onMenuKey}
              className="fixed z-[80] overflow-hidden rounded-2xl border border-[var(--mf-border)] bg-[var(--mf-card)] shadow-xl"
              style={{
                top: menuRect.bottom + 6,
                left: menuRect.left,
                width: menuRect.width,
              }}
            >
              {searchable ? (
                <div className="relative border-b border-[var(--mf-border)] p-2">
                  <Search size={15} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    ref={searchRef}
                    value={query}
                    onChange={(event) => {
                      setQuery(event.target.value);
                      setHighlight(0);
                    }}
                    placeholder={searchPlaceholder}
                    className="h-11 w-full rounded-xl border border-transparent bg-transparent pl-8 pr-3 text-[15px] outline-none"
                  />
                </div>
              ) : null}
              <div className="max-h-56 overflow-y-auto p-1">
                {filtered.length === 0 ? (
                  <p className="px-3 py-2 text-sm text-gray-500">No results</p>
                ) : (
                  filtered.map((item, index) => {
                    const isSelected = item.value === value;
                    const isActive = index === highlight;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onMouseEnter={() => setHighlight(index)}
                        onClick={() => choose(item.value)}
                        className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left ${
                          isActive ? "bg-blue-50" : ""
                        }`}
                      >
                        {item.leading}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[15px] font-semibold">{item.label}</span>
                          {item.description ? (
                            <span className="block truncate text-[13px] text-gray-500">
                              {item.description}
                            </span>
                          ) : null}
                        </span>
                        {isSelected ? <Check size={16} className="shrink-0 text-blue-600" /> : null}
                      </button>
                    );
                  })
                )}
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
