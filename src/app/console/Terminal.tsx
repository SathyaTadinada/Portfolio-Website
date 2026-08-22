'use client'

import {
  type FormEvent,
  type KeyboardEvent,
  useEffect,
  useRef,
  useState,
} from 'react'
import { useRouter } from 'next/navigation'

import { getAutosuggestion } from './autosuggestion'
import { dispatchCommand } from './commandDispatcher'
import type { OpenTarget, VirtualDirectory } from './content'
import {
  HOME,
  MAX_SCROLLBACK,
  STARTING_CREDITS,
  commands,
  type OutputLine,
  type ShellInputMode,
  type Tone,
} from './terminalCatalog'
import {
  commonPrefix,
  displayPath,
  highlightedInput,
  parseCommand,
  pathCompletions,
} from './interpreter'
import { useHistorySearch } from './useHistorySearch'
import { useViCommandLine } from './useViCommandLine'
import { VimViewer } from './VimViewer'

const BOOT_SEQUENCE = [
  { prefix: '::', text: 'Portfolio Console BIOS 1.0', tone: 'blue' },
  { prefix: '[ OK ]', text: 'Browser runtime initialized', tone: 'success' },
  {
    prefix: '[ OK ]',
    text: 'Mounted /home/sathya (read-only)',
    tone: 'success',
  },
  { prefix: '[ OK ]', text: 'Virtual filesystem loaded', tone: 'success' },
  { prefix: '[ OK ]', text: 'Command dispatcher ready', tone: 'success' },
  { prefix: '[INFO]', text: 'Network access disabled', tone: 'blue' },
  { prefix: '=>', text: 'Starting interactive session...', tone: 'success' },
] as const

function highlightedHistoryMatch(value: string, query: string) {
  if (!query) return value
  const index = value.toLowerCase().indexOf(query.toLowerCase())
  if (index === -1) return value

  return (
    <>
      {value.slice(0, index)}
      <mark className="bg-[#264f3a] text-[#e7e5df]">
        {value.slice(index, index + query.length)}
      </mark>
      {value.slice(index + query.length)}
    </>
  )
}

function highlightedViInput(value: string, caret: number) {
  const characters = highlightedInput(value).flatMap((segment) =>
    [...segment.text].map((character) => ({
      character,
      quote: segment.quote,
    })),
  )

  return (
    <>
      {characters.map((entry, index) => (
        <span
          key={index}
          className={
            index === caret
              ? 'bg-[#d4d4d0] text-[#0b0d0e]'
              : entry.quote === 'matched'
                ? 'text-[#facc15]'
                : entry.quote === 'unmatched'
                  ? 'text-[#ff7b72]'
                  : undefined
          }
        >
          {entry.character}
        </span>
      ))}
      {caret === value.length && (
        <span className="bg-[#d4d4d0] text-[#0b0d0e]"> </span>
      )}
    </>
  )
}

export function Terminal({
  filesystem,
  openTargets,
}: {
  filesystem: VirtualDirectory
  openTargets: Record<string, OpenTarget>
}) {
  const router = useRouter()
  const [cwd, setCwd] = useState(HOME)
  const [input, setInput] = useState('')
  const [history, setHistory] = useState<string[]>([])
  const [historyIndex, setHistoryIndex] = useState<number | null>(null)
  const [historyDraft, setHistoryDraft] = useState('')
  const [casinoBalance, setCasinoBalance] = useState(STARTING_CREDITS)
  const [inputScrollLeft, setInputScrollLeft] = useState(0)
  const [inputCaret, setInputCaret] = useState(0)
  const [completionCandidates, setCompletionCandidates] = useState<string[]>([])
  const [inputMode, setInputMode] = useState<ShellInputMode>('emacs')
  const [isBooting, setIsBooting] = useState(true)
  const [bootLineCount, setBootLineCount] = useState(1)
  const [showBootOutput, setShowBootOutput] = useState(true)
  const [vimFile, setVimFile] = useState<{
    path: string
    content: string
  } | null>(null)
  const [lines, setLines] = useState<OutputLine[]>([
    { id: 1, text: "Welcome to Sathya's portfolio console.", tone: 'success' },
    { id: 2, text: 'Type "help" for available commands.' },
  ])
  const inputRef = useRef<HTMLInputElement>(null)
  const transcriptRef = useRef<HTMLDivElement>(null)
  const nextId = useRef(4)
  const {
    search: historySearch,
    match: historySearchMatch,
    failed: historySearchFailed,
    handleSearchKeyDown,
  } = useHistorySearch({
    history,
    input,
    setInput,
    placeCaret,
    submitInput: executeInput,
  })
  const viCommandLine = useViCommandLine({
    enabled: inputMode === 'vi',
    input,
    caret: inputCaret,
    setInput,
    placeCaret,
    navigateHistory,
  })
  const autosuggestion = getAutosuggestion(input, history, commands)
  const autosuggestionSuffix =
    !historySearch && !(inputMode === 'vi' && viCommandLine.mode === 'normal')
      ? autosuggestion.slice(input.length)
      : ''

  function append(newLines: Array<{ text: string; tone?: Tone }>) {
    setLines((current) =>
      [
        ...current,
        ...newLines.map((line) => ({ ...line, id: nextId.current++ })),
      ].slice(-MAX_SCROLLBACK),
    )
  }

  useEffect(() => {
    const elements = Array.from(
      document.querySelectorAll<HTMLElement>('header, footer'),
    )
    const previous = elements.map((element) => ({
      element,
      inert: element.inert,
      ariaHidden: element.getAttribute('aria-hidden'),
    }))
    const previousBodyOverflow = document.body.style.overflow
    const previousHtmlOverflow = document.documentElement.style.overflow

    elements.forEach((element) => {
      element.inert = true
      element.setAttribute('aria-hidden', 'true')
    })
    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'
    inputRef.current?.focus()

    return () => {
      previous.forEach(({ element, inert, ariaHidden }) => {
        element.inert = inert
        if (ariaHidden === null) element.removeAttribute('aria-hidden')
        else element.setAttribute('aria-hidden', ariaHidden)
      })
      document.body.style.overflow = previousBodyOverflow
      document.documentElement.style.overflow = previousHtmlOverflow
    }
  }, [])

  useEffect(() => {
    if (!isBooting) {
      inputRef.current?.focus()
      return
    }

    function finishBoot(event?: Event) {
      if (event instanceof KeyboardEvent) event.preventDefault()
      setBootLineCount(BOOT_SEQUENCE.length)
      setIsBooting(false)
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finishBoot()
      return
    }

    const timers = BOOT_SEQUENCE.slice(1).map((_, index) =>
      window.setTimeout(() => setBootLineCount(index + 2), (index + 1) * 120),
    )
    const completionTimer = window.setTimeout(
      finishBoot,
      BOOT_SEQUENCE.length * 120 + 180,
    )

    window.addEventListener('keydown', finishBoot)
    window.addEventListener('pointerdown', finishBoot)

    return () => {
      timers.forEach(window.clearTimeout)
      window.clearTimeout(completionTimer)
      window.removeEventListener('keydown', finishBoot)
      window.removeEventListener('pointerdown', finishBoot)
    }
  }, [isBooting])

  useEffect(() => {
    const transcript = transcriptRef.current
    if (transcript) transcript.scrollTop = transcript.scrollHeight
  }, [completionCandidates, lines])

  function executeInput(value: string) {
    setCompletionCandidates([])
    const rawInput = value.trim()
    if (!rawInput) {
      setInput('')
      viCommandLine.resetAfterSubmit()
      return
    }

    append([
      {
        text: `sathya@tadinada:${displayPath(cwd)}$ ${rawInput}`,
        tone: 'command',
      },
    ])
    const nextHistory = [...history, rawInput]
    setHistory(nextHistory)
    setHistoryIndex(null)
    setHistoryDraft('')
    setInput('')
    setInputScrollLeft(0)

    const result = dispatchCommand({
      rawInput,
      currentHistory: nextHistory,
      filesystem,
      openTargets,
      cwd,
      casinoBalance,
      inputMode,
    })
    if (result.clear) {
      setLines([])
      setShowBootOutput(false)
    } else if (result.lines?.length) append(result.lines)
    if (result.cwd) setCwd(result.cwd)
    if (result.casinoBalance !== undefined)
      setCasinoBalance(result.casinoBalance)
    if (result.vim) setVimFile(result.vim)
    if (result.inputMode) setInputMode(result.inputMode)
    if (result.navigation?.external)
      window.open(result.navigation.href, '_blank', 'noopener,noreferrer')
    else if (result.navigation?.client) router.push(result.navigation.href)
    else if (result.navigation) window.location.assign(result.navigation.href)
    viCommandLine.resetAfterSubmit()
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    executeInput(input)
  }

  function completeInput() {
    const match = input.match(/(?:^|\s)([^\s]*)$/)
    const partial = match?.[1] ?? ''
    const prefix = input.slice(0, input.length - partial.length)
    const parsedPrefix = parseCommand(
      input.slice(0, input.length - partial.length).trim(),
    )
    const prefixArgs = 'args' in parsedPrefix ? parsedPrefix.args : []
    const command = prefixArgs[0]
    let candidates: string[]

    if (!command)
      candidates = commands.filter((entry) => entry.startsWith(partial))
    else if (command === 'help' || command === 'man')
      candidates = commands.filter((entry) => entry.startsWith(partial))
    else if (command === 'open')
      candidates = Object.keys(openTargets).filter((entry) =>
        entry.startsWith(partial),
      )
    else if (command === 'which')
      candidates = commands.filter((entry) => entry.startsWith(partial))
    else if (command === 'set')
      candidates = ['-o', '+o', 'vi', 'emacs'].filter((entry) =>
        entry.startsWith(partial),
      )
    else
      candidates = pathCompletions(
        filesystem,
        cwd,
        partial,
        command === 'cd' || command === 'rmdir',
      )

    if (!candidates.length) {
      setCompletionCandidates([])
      return
    }
    if (candidates.length === 1) {
      setCompletionCandidates([])
      const nextInput = `${prefix}${candidates[0]}${candidates[0].endsWith('/') ? '' : ' '}`
      setInput(nextInput)
      placeCaret(nextInput.length)
      return
    }

    const shared = commonPrefix(candidates)
    if (shared.length > partial.length) {
      const nextInput = `${prefix}${shared}`
      setInput(nextInput)
      placeCaret(nextInput.length)
    }
    setCompletionCandidates((current) =>
      current.length === candidates.length &&
      current.every((entry, index) => entry === candidates[index])
        ? current
        : candidates,
    )
  }

  function placeCaret(position: number) {
    const next = Math.max(0, position)
    setInputCaret(next)
    window.requestAnimationFrame(() => {
      inputRef.current?.focus()
      inputRef.current?.setSelectionRange(next, next)
    })
  }

  function replaceInput(nextInput: string, caret: number) {
    setInput(nextInput)
    setHistoryIndex(null)
    placeCaret(caret)
  }

  function acceptAutosuggestion() {
    if (!autosuggestionSuffix) return false
    setInput(autosuggestion)
    setHistoryIndex(null)
    placeCaret(autosuggestion.length)
    return true
  }

  function navigateHistory(direction: 'previous' | 'next') {
    if (direction === 'previous') {
      if (!history.length) return
      const next =
        historyIndex === null
          ? history.length - 1
          : Math.max(0, historyIndex - 1)
      if (historyIndex === null) setHistoryDraft(input)
      setHistoryIndex(next)
      setInput(history[next])
      placeCaret(history[next].length)
      return
    }

    if (historyIndex === null) return
    const next = historyIndex + 1
    const nextInput = next >= history.length ? historyDraft : history[next]
    if (next >= history.length) setHistoryIndex(null)
    else setHistoryIndex(next)
    setInput(nextInput)
    placeCaret(nextInput.length)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Tab') setCompletionCandidates([])
    if (handleSearchKeyDown(event)) return

    const selectionStart = event.currentTarget.selectionStart ?? input.length
    const selectionEnd = event.currentTarget.selectionEnd ?? selectionStart
    const caretIsAtEnd =
      selectionStart === input.length && selectionEnd === input.length
    const isViNormal = inputMode === 'vi' && viCommandLine.mode === 'normal'

    if (
      !isViNormal &&
      caretIsAtEnd &&
      autosuggestionSuffix &&
      (event.key === 'ArrowRight' || event.key === 'End') &&
      !event.ctrlKey &&
      !event.altKey &&
      !event.metaKey &&
      !event.shiftKey
    ) {
      event.preventDefault()
      acceptAutosuggestion()
      return
    }

    if (viCommandLine.handleKeyDown(event)) return

    const controlKey = event.key.toLowerCase()
    const isReadlineControl =
      event.ctrlKey && !event.altKey && !event.metaKey && !event.shiftKey

    if (isReadlineControl && controlKey === 'l') {
      event.preventDefault()
      setLines([])
      setShowBootOutput(false)
      return
    }
    if (isReadlineControl && controlKey === 'c') {
      event.preventDefault()
      append([
        {
          text: `sathya@tadinada:${displayPath(cwd)}$ ${input}^C`,
          tone: 'command',
        },
      ])
      setInput('')
      setInputScrollLeft(0)
      setHistoryIndex(null)
      viCommandLine.resetAfterSubmit()
      return
    }
    if (isReadlineControl && controlKey === 'd') {
      event.preventDefault()
      if (!input) {
        router.push('/')
        return
      }

      const start = event.currentTarget.selectionStart ?? input.length
      const end = event.currentTarget.selectionEnd ?? start
      if (start === input.length && end === start) return
      replaceInput(
        `${input.slice(0, start)}${input.slice(end > start ? end : start + 1)}`,
        start,
      )
      return
    }
    if (isReadlineControl && controlKey === 'a') {
      event.preventDefault()
      placeCaret(0)
      return
    }
    if (isReadlineControl && controlKey === 'e') {
      event.preventDefault()
      if (!caretIsAtEnd || !acceptAutosuggestion()) placeCaret(input.length)
      return
    }
    if (isReadlineControl && controlKey === 'u') {
      event.preventDefault()
      const caret = event.currentTarget.selectionStart ?? input.length
      replaceInput(input.slice(caret), 0)
      return
    }
    if (isReadlineControl && controlKey === 'k') {
      event.preventDefault()
      const caret = event.currentTarget.selectionStart ?? input.length
      replaceInput(input.slice(0, caret), caret)
      return
    }
    if (isReadlineControl && controlKey === 'w') {
      event.preventDefault()
      const caret = event.currentTarget.selectionStart ?? input.length
      const beforeCaret = input.slice(0, caret)
      const match = beforeCaret.match(/\S+\s*$/)
      const wordStart = match?.index ?? 0
      replaceInput(
        `${beforeCaret.slice(0, wordStart)}${input.slice(caret)}`,
        wordStart,
      )
      return
    }
    if (isReadlineControl && controlKey === 'p') {
      event.preventDefault()
      navigateHistory('previous')
      return
    }
    if (isReadlineControl && controlKey === 'n') {
      event.preventDefault()
      navigateHistory('next')
      return
    }
    if (event.key === 'Tab') {
      event.preventDefault()
      completeInput()
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      navigateHistory('previous')
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      navigateHistory('next')
    }
  }

  const toneClasses: Record<Tone, string> = {
    default: 'text-[#e7e5df]',
    muted: 'text-[#a8a8a2]',
    blue: 'text-[#60a5fa]',
    error: 'text-[#ff7b72]',
    success: 'text-[#63d48b]',
    command: 'text-[#e7e5df]',
  }

  return (
    <section
      aria-label="Portfolio console"
      className="fixed inset-0 z-100 flex h-dvh flex-col overflow-hidden bg-[#0b0d0e] px-[max(1rem,env(safe-area-inset-left))] pt-[max(1rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] font-mono text-[clamp(0.82rem,1.4vw,1rem)] leading-relaxed text-[#e7e5df]"
      onClick={() => {
        if (!vimFile) inputRef.current?.focus()
      }}
    >
      {vimFile ? (
        <VimViewer
          path={vimFile.path}
          content={vimFile.content}
          onExit={() => {
            setVimFile(null)
            placeCaret(input.length)
          }}
        />
      ) : (
        <div
          ref={transcriptRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4 wrap-break-word whitespace-pre-wrap"
        >
          {showBootOutput && (
            <div
              aria-live="polite"
              aria-label="Console boot sequence"
              className={isBooting ? undefined : 'mb-3'}
            >
              {BOOT_SEQUENCE.slice(0, bootLineCount).map((line) => (
                <div key={line.text}>
                  <span
                    className={
                      line.tone === 'success'
                        ? 'text-[#63d48b]'
                        : 'text-[#60a5fa]'
                    }
                  >
                    {line.prefix}
                  </span>{' '}
                  {line.text}
                </div>
              ))}
              {isBooting && (
                <div className="mt-3 text-[#a8a8a2]">
                  Press any key, click, or tap to skip.
                </div>
              )}
            </div>
          )}
          <div role="log" aria-live="polite" aria-relevant="additions text">
            {!isBooting &&
              lines.map((line) => {
                const commandMatch =
                  line.tone === 'command'
                    ? line.text.match(/^sathya@tadinada:(.+)\$ (.*)$/)
                    : null

                return (
                  <div
                    key={line.id}
                    className={toneClasses[line.tone ?? 'default']}
                    style={
                      line.tone === 'command'
                        ? { marginTop: '0.75rem' }
                        : undefined
                    }
                  >
                    {commandMatch ? (
                      <>
                        <span className="text-[#d4d4d0]">sathya@tadinada:</span>
                        <span className="text-[#60a5fa]">
                          {commandMatch[1]}
                        </span>
                        <span className="text-[#63d48b]">$ </span>
                        {highlightedInput(commandMatch[2]).map(
                          (segment, index) => (
                            <span
                              key={index}
                              className={
                                segment.quote === 'matched'
                                  ? 'text-[#facc15]'
                                  : segment.quote === 'unmatched'
                                    ? 'text-[#ff7b72]'
                                    : undefined
                              }
                            >
                              {segment.text}
                            </span>
                          ),
                        )}
                      </>
                    ) : (
                      line.text || '\u00a0'
                    )}
                  </div>
                )
              })}
          </div>
          {!isBooting && (
            <>
              <form
                onSubmit={submit}
                className="mt-3 flex min-w-0 items-baseline text-base sm:text-inherit"
              >
                <label htmlFor="console-input" className="sr-only">
                  Terminal command
                </label>
                {historySearch ? (
                  <span className="shrink-0">
                    <span
                      className={
                        historySearchFailed
                          ? 'text-[#ff7b72]'
                          : 'text-[#a8a8a2]'
                      }
                    >
                      {historySearchFailed
                        ? '(failed reverse-i-search)'
                        : '(reverse-i-search)'}
                    </span>
                    <span className="text-[#e7e5df]">`</span>
                    <span className="text-[#63d48b]">
                      {historySearch.query}
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-[#63d48b] motion-safe:animate-pulse"
                    >
                      ▌
                    </span>
                    <span className="text-[#e7e5df]">&apos;: </span>
                  </span>
                ) : (
                  <span className="shrink-0 text-[#63d48b]">
                    {inputMode === 'vi' && (
                      <span
                        className={
                          viCommandLine.mode === 'insert'
                            ? 'text-[#60a5fa]'
                            : 'text-[#fb923c]'
                        }
                      >
                        [
                        {viCommandLine.mode === 'insert'
                          ? 'I'
                          : `N${viCommandLine.commandBuffer ? ` ${viCommandLine.commandBuffer}` : ''}`}
                        ]{' '}
                      </span>
                    )}
                    <span className="text-[#d4d4d0]">sathya@tadinada:</span>
                    <span className="text-[#60a5fa]">{displayPath(cwd)}</span>
                    $&nbsp;
                  </span>
                )}
                <div className="relative min-w-16 flex-1 overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 overflow-hidden whitespace-pre text-[#e7e5df]"
                  >
                    <span
                      className="inline-block"
                      style={{
                        transform: `translateX(-${historySearch ? 0 : inputScrollLeft}px)`,
                      }}
                    >
                      {historySearch ? (
                        highlightedHistoryMatch(
                          historySearchMatch,
                          historySearch.query,
                        )
                      ) : inputMode === 'vi' &&
                        viCommandLine.mode === 'normal' ? (
                        highlightedViInput(input, inputCaret)
                      ) : (
                        <>
                          {highlightedInput(input).map((segment, index) => (
                            <span
                              key={index}
                              className={
                                segment.quote === 'matched'
                                  ? 'text-[#facc15]'
                                  : segment.quote === 'unmatched'
                                    ? 'text-[#ff7b72]'
                                    : undefined
                              }
                            >
                              {segment.text}
                            </span>
                          ))}
                          {autosuggestionSuffix && (
                            <span className="text-[#666b70]">
                              {autosuggestionSuffix}
                            </span>
                          )}
                        </>
                      )}
                    </span>
                  </div>
                  <input
                    ref={inputRef}
                    id="console-input"
                    value={input}
                    onChange={(event) => {
                      if (historySearch) return
                      setCompletionCandidates([])
                      setInput(event.target.value)
                      setInputCaret(
                        event.target.selectionStart ??
                          event.target.value.length,
                      )
                      setHistoryIndex(null)
                      if (!event.target.value) setInputScrollLeft(0)
                    }}
                    onScroll={(event) =>
                      setInputScrollLeft(event.currentTarget.scrollLeft)
                    }
                    onSelect={(event) =>
                      setInputCaret(
                        event.currentTarget.selectionStart ?? input.length,
                      )
                    }
                    onKeyDown={handleKeyDown}
                    autoComplete="off"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint="send"
                    aria-label={
                      inputMode === 'vi'
                        ? `Terminal command, Vi ${viCommandLine.mode} mode`
                        : 'Terminal command'
                    }
                    className={`relative w-full border-0 bg-transparent p-0 text-transparent outline-none selection:bg-blue-500/40 selection:text-transparent ${historySearch || (inputMode === 'vi' && viCommandLine.mode === 'normal') ? 'caret-transparent' : 'caret-[#63d48b]'}`}
                  />
                </div>
              </form>
              {completionCandidates.length > 1 && (
                <div
                  role="status"
                  aria-label="Completion candidates"
                  className="mt-1 grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-x-8 text-[#60a5fa]"
                >
                  {completionCandidates.map((candidate) => (
                    <span key={candidate}>{candidate}</span>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  )
}
