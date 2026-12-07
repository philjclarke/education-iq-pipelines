import { Moon, Sun } from 'lucide-react'
import { useState } from 'react'

/** Same storage key and default as the main EdIQ prototype's colour mode (dark). */
const KEY = 'nuxt-color-mode'

export function currentMode(): 'light' | 'dark' {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

export function setMode(mode: 'light' | 'dark') {
  document.documentElement.classList.toggle('dark', mode === 'dark')
  try {
    localStorage.setItem(KEY, mode)
  } catch {
    /* storage unavailable: the choice lasts for this page view */
  }
}

export function ThemeToggle() {
  const [mode, setLocal] = useState(currentMode)
  const dark = mode === 'dark'
  return (
    <button
      type="button"
      aria-label="Toggle colour mode"
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={() => {
        const next = dark ? 'light' : 'dark'
        setMode(next)
        setLocal(next)
      }}
      className="flex size-8 items-center justify-center rounded-[6px] text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
    >
      {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  )
}

/** Education IQ brand mark: colour "iQ" ring on light, ring-only on dark. */
export function EdcoMark({ className = 'size-8' }: { className?: string }) {
  return (
    <span className={`relative inline-block shrink-0 ${className}`} role="img" aria-label="Education IQ">
      <img src="/eiq-logo.png" alt="" className="h-full w-full object-contain dark:hidden" />
      <img src="/eiq-ro.png" alt="" className="hidden h-full w-full object-contain dark:block" />
    </span>
  )
}
