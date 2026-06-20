"use client";

import { useState } from "react";
import { Loader2, Plus, Tag } from "lucide-react";

import {
  CUSTOM_BASE_CATEGORY_OPTIONS,
  CUSTOM_CATEGORY_SUGGESTIONS,
  CategoriesResponseLike,
  getCategoryColor,
  getCustomCategoryNames,
} from "@/lib/categories";
import { toastError, toastSuccess } from "@/lib/toast";
import { api, isSessionExpired } from "@/services/api";

const ADD_CATEGORY_VALUE = "__add_category__";

type CategorySelectProps = {
  token: string;
  value: string;
  categories: CategoriesResponseLike;
  onChange: (category: string) => void;
  onCategoriesChange: (categories: CategoriesResponseLike) => void;
  disabled?: boolean;
  showTagIcon?: boolean;
  className?: string;
};

export function CategorySelect({
  token,
  value,
  categories,
  onChange,
  onCategoriesChange,
  disabled = false,
  showTagIcon = true,
  className = "",
}: CategorySelectProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [baseCategory, setBaseCategory] = useState<string>(CUSTOM_BASE_CATEGORY_OPTIONS[0]);
  const [creating, setCreating] = useState(false);

  const customNames = getCustomCategoryNames(categories);
  const colorClass = getCategoryColor(value, categories.custom);

  const handleSelectChange = (nextValue: string) => {
    if (nextValue === ADD_CATEGORY_VALUE) {
      setShowAddForm(true);
      return;
    }
    setShowAddForm(false);
    onChange(nextValue);
  };

  const handleCreateCategory = async (name: string, base?: string) => {
    const trimmed = name.trim().replace(/\s+/g, " ");
    if (!trimmed) return;

    setCreating(true);
    try {
      const created = await api.createCustomCategory(token, trimmed, base);
      const nextCategories: CategoriesResponseLike = {
        default: categories.default,
        custom: [...categories.custom.filter((entry) => entry.name !== created.name), created].sort((a, b) =>
          a.name.localeCompare(b.name),
        ),
        all: categories.all.includes(created.name)
          ? categories.all
          : [...categories.all, created.name].sort((a, b) => a.localeCompare(b)),
      };
      onCategoriesChange(nextCategories);
      setShowAddForm(false);
      setNewName("");
      onChange(created.name);
      toastSuccess(`Category added: ${created.name}`);
    } catch (err) {
      if (isSessionExpired(err)) return;
      toastError(err instanceof Error ? err.message : "Failed to add category");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="relative">
        <select
          value={value}
          onChange={(e) => handleSelectChange(e.target.value)}
          disabled={disabled || creating}
          className={`rounded-full border-0 py-1.5 pl-3 pr-8 text-xs font-semibold outline-none ring-1 ring-inset ring-transparent focus:ring-indigo-300 ${colorClass} ${className}`}
        >
          <optgroup label="Standard categories">
            {categories.default.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </optgroup>
          {customNames.length > 0 && (
            <optgroup label="Your categories">
              {customNames.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </optgroup>
          )}
          <option value={ADD_CATEGORY_VALUE}>+ Add category...</option>
        </select>
        {showTagIcon && (
          <Tag className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 opacity-50" />
        )}
        {creating && (
          <Loader2 className="absolute -left-6 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-indigo-500" />
        )}
      </div>

      {showAddForm && (
        <div className="w-full min-w-[220px] rounded-xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <p className="mb-2 text-xs font-medium text-slate-600 dark:text-slate-300">Add a custom category</p>
          <div className="flex flex-wrap gap-1.5">
            {CUSTOM_CATEGORY_SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => {
                  setNewName(suggestion);
                  void handleCreateCategory(suggestion, baseCategory);
                }}
                disabled={creating}
                className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:bg-indigo-100 hover:text-indigo-700 disabled:opacity-50 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-indigo-500/20 dark:hover:text-indigo-300"
              >
                {suggestion}
              </button>
            ))}
          </div>
          <div className="mt-3 space-y-2">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Credit card bill"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-950"
            />
            <select
              value={baseCategory}
              onChange={(e) => setBaseCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-950"
            >
              {CUSTOM_BASE_CATEGORY_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  Group under {option}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void handleCreateCategory(newName, baseCategory)}
              disabled={creating || !newName.trim()}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
            >
              {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              Add category
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
