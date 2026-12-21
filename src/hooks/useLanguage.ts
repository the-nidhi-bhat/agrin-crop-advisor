import { useCallback, useEffect, useState } from "react"
import { getLanguageById, type Language } from "../lib/languages"

const STORAGE_KEY = "agrin_language"

function readStored(): Language {
  if (typeof window === "undefined") return getLanguageById("en")
  try {
    // getLanguageById falls back to English for unknown/stale ids.
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return getLanguageById(raw ?? "en")
  } catch {
    return getLanguageById("en")
  }
}

export function useLanguage() {
  const [language, setLanguageState] = useState<Language>(readStored)

  useEffect(() => {
    const refresh = (event: Event) => {
      const id = (event as CustomEvent<string>).detail
      setLanguageState(id ? getLanguageById(id) : readStored())
    }
    window.addEventListener("agrin-language", refresh)
    window.addEventListener("storage", refresh)
    return () => {
      window.removeEventListener("agrin-language", refresh)
      window.removeEventListener("storage", refresh)
    }
  }, [])

  useEffect(() => {
    document.documentElement.lang = language.id
  }, [language.id])

  const setLanguage = useCallback((id: string) => {
    const next = getLanguageById(id)
    window.dispatchEvent(new CustomEvent("agrin-language", { detail: next.id }))
    try {
      window.localStorage.setItem(STORAGE_KEY, next.id)
    } catch {
      // storage unavailable — selection still applies for this visit
    }
  }, [])

  return { language, setLanguage }
}