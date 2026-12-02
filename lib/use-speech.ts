"use client"

import { useEffect, useState } from "react"

/** Read text aloud with the device's own voice (speechSynthesis): no download, no vendor. */
export function useSpeech() {
  const [supported, setSupported] = useState(false)
  useEffect(() => setSupported(typeof window !== "undefined" && "speechSynthesis" in window), [])
  useEffect(() => () => (supported ? window.speechSynthesis.cancel() : undefined), [supported])
  const speak = (text: string) => {
    if (!supported) return
    window.speechSynthesis.cancel()
    // ponytail: questions are English only, so read them with an English voice; pass a language in when questions are translated.
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = "en"
    window.speechSynthesis.speak(utterance)
  }
  return { supported, speak }
}
