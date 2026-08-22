'use client'

import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'

function isEditableTarget(target: EventTarget | null) {
  return (
    target instanceof Element &&
    Boolean(target.closest('input, textarea, select, [contenteditable="true"]'))
  )
}

export function ConsoleShortcut() {
  let pathname = usePathname()
  let router = useRouter()

  useEffect(() => {
    if (pathname === '/console') {
      return
    }

    function openConsole() {
      router.push('/console')
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (
        event.repeat ||
        !event.altKey ||
        !event.shiftKey ||
        !(event.metaKey || event.ctrlKey) ||
        event.code !== 'KeyT' ||
        isEditableTarget(event.target)
      ) {
        return
      }

      event.preventDefault()
      openConsole()
    }

    function handleClick(event: MouseEvent) {
      if (
        !event.altKey ||
        !(event.metaKey || event.ctrlKey) ||
        event.button !== 0 ||
        !(event.target instanceof Element) ||
        !event.target.closest('[data-console-trigger]')
      ) {
        return
      }

      event.preventDefault()
      openConsole()
    }

    window.addEventListener('keydown', handleKeyDown)
    document.addEventListener('click', handleClick, true)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('click', handleClick, true)
    }
  }, [pathname, router])

  return null
}
