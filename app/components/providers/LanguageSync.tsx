"use client";

import { useEffect } from "react";

import { useAuth } from "@/app/context/AuthContext";
import { translateText } from "@/app/lib/i18n";
import type { LanguagePreference } from "@/app/types";

const originalText = new WeakMap<Text, string>();
const translatedText = new WeakMap<Text, string>();
const originalAttributes = new WeakMap<Element, Map<string, string>>();
const translatedAttributes = new WeakMap<Element, Map<string, string>>();
const TRANSLATABLE_ATTRIBUTES = ["placeholder", "title", "aria-label"] as const;

function shouldSkip(element: Element | null) {
  return Boolean(element?.closest('[data-no-translate="true"]'));
}

function translateValue(value: string, language: LanguagePreference) {
  const trimmed = value.trim();
  if (!trimmed) return value;
  const translated = translateText(trimmed, language);
  if (translated === trimmed) return value;
  const start = value.indexOf(trimmed);
  return `${value.slice(0, start)}${translated}${value.slice(start + trimmed.length)}`;
}

function applyText(node: Text, language: LanguagePreference) {
  if (shouldSkip(node.parentElement)) return;
  const current = node.nodeValue ?? "";
  const lastApplied = translatedText.get(node);

  if (language === "en") {
    const source = originalText.get(node) ?? current;
    const translated = translateValue(source, language);
    if (current !== translated) node.nodeValue = translated;
    translatedText.delete(node);
    return;
  }

  if (lastApplied === current) return;
  if (!originalText.has(node) || (lastApplied !== undefined && current !== lastApplied)) {
    originalText.set(node, current);
  }

  const source = originalText.get(node) ?? current;
  const translated = translateValue(source, language);
  translatedText.set(node, translated);
  if (current !== translated) node.nodeValue = translated;
}

function applyAttribute(
  element: Element,
  attribute: (typeof TRANSLATABLE_ATTRIBUTES)[number],
  language: LanguagePreference
) {
  if (shouldSkip(element)) return;
  if (!element.hasAttribute(attribute)) return;
  const current = element.getAttribute(attribute) ?? "";
  let originals = originalAttributes.get(element);
  let applied = translatedAttributes.get(element);
  if (!originals) {
    originals = new Map();
    originalAttributes.set(element, originals);
  }
  if (!applied) {
    applied = new Map();
    translatedAttributes.set(element, applied);
  }

  if (language === "en") {
    const source = originals.get(attribute) ?? current;
    const translated = translateValue(source, language);
    if (current !== translated) element.setAttribute(attribute, translated);
    applied.delete(attribute);
    return;
  }

  const lastApplied = applied.get(attribute);
  if (lastApplied === current) return;
  if (!originals.has(attribute) || (lastApplied !== undefined && current !== lastApplied)) {
    originals.set(attribute, current);
  }
  const translated = translateValue(originals.get(attribute) ?? current, language);
  applied.set(attribute, translated);
  if (current !== translated) element.setAttribute(attribute, translated);
}

function applyElement(element: Element, language: LanguagePreference) {
  if (element.matches("script, style, noscript") || shouldSkip(element)) return;
  for (const attribute of TRANSLATABLE_ATTRIBUTES) {
    applyAttribute(element, attribute, language);
  }
  for (const node of element.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      applyText(node as Text, language);
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      applyElement(node as Element, language);
    }
  }
}

export function LanguageSync() {
  const { user, ready } = useAuth();
  const language: LanguagePreference = user?.settings.language === "th" ? "th" : "en";

  useEffect(() => {
    if (!ready) return;
    document.documentElement.lang = language;
    applyElement(document.body, language);

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === "characterData") {
          applyText(mutation.target as Text, language);
          continue;
        }
        if (mutation.type === "attributes") {
          const attribute = mutation.attributeName;
          if (
            attribute &&
            TRANSLATABLE_ATTRIBUTES.includes(
              attribute as (typeof TRANSLATABLE_ATTRIBUTES)[number]
            )
          ) {
            applyAttribute(
              mutation.target as Element,
              attribute as (typeof TRANSLATABLE_ATTRIBUTES)[number],
              language
            );
          }
          continue;
        }
        for (const node of mutation.addedNodes) {
          if (node.nodeType === Node.TEXT_NODE) {
            applyText(node as Text, language);
          } else if (node.nodeType === Node.ELEMENT_NODE) {
            applyElement(node as Element, language);
          }
        }
      }
    });

    observer.observe(document.body, {
      attributes: true,
      attributeFilter: [...TRANSLATABLE_ATTRIBUTES],
      childList: true,
      characterData: true,
      subtree: true,
    });
    return () => observer.disconnect();
  }, [language, ready]);

  return null;
}

