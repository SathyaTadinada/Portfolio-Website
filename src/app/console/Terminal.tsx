'use client'

import {
  type FormEvent,
  type KeyboardEvent,
  useEffect,
  useRef,
  useState,
} from 'react'
import { useRouter } from 'next/navigation'

import type { OpenTarget, VirtualDirectory } from './content'
import {
  HOME,
  MAX_SCROLLBACK,
  STARTING_CREDITS,
  commandHelp,
  commands,
  type CommandResult,
  type OutputLine,
  type Tone,
} from './terminalCatalog'
import {
  casino,
  commonPrefix,
  displayPath,
  fileEdges,
  findLines,
  grepFiles,
  highlightedInput,
  listDirectory,
  normalizePath,
  parseCommand,
  pathCompletions,
  randomInteger,
  removePaths,
  removesRoot,
  resolveNode,
  rollDice,
  treeLines,
} from './interpreter'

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
  const [lines, setLines] = useState<OutputLine[]>([
    { id: 1, text: "Welcome to Sathya's portfolio console.", tone: 'success' },
    { id: 2, text: 'Type "help" for available commands.' },
  ])
  const inputRef = useRef<HTMLInputElement>(null)
  const transcriptRef = useRef<HTMLDivElement>(null)
  const nextId = useRef(4)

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
    const transcript = transcriptRef.current
    if (transcript) transcript.scrollTop = transcript.scrollHeight
  }, [lines])

  function run(rawInput: string, currentHistory: string[]): CommandResult {
    const parsed = parseCommand(rawInput)
    if ('error' in parsed)
      return { lines: [{ text: parsed.error, tone: 'error' }] }
    const [command, ...args] = parsed.args
    if (!command) return {}

    if (command === 'sudo' && args.join(' ') === 'hire-me') {
      return {
        lines: [
          {
            text: 'Permission granted: email sathya@tadinada.com to start a conversation.',
            tone: 'success',
          },
        ],
      }
    }
    const sudoRmArgs =
      command === 'sudo' && args[0] === 'rm' ? args.slice(1) : null
    if (
      (command === 'rm' && removesRoot(args)) ||
      (sudoRmArgs && removesRoot(sudoRmArgs))
    ) {
      return {
        lines: [
          {
            text: 'rm: how dare you. (jk nothing happened, this is read-only)',
            tone: 'success',
          },
        ],
      }
    }
    if (sudoRmArgs) return removePaths(sudoRmArgs)
    if (command === 'sudo' && args[0] === 'rmdir')
      return removePaths(args.slice(1), true)
    if (command === 'sudo')
      return {
        lines: [
          {
            text: 'sudo: sathya is not in the sudoers file. This incident has been reported to nobody.',
            tone: 'error',
          },
        ],
      }
    if (command === 'chmod')
      return {
        lines: [
          {
            text: "chmod: you don't have permission to change permissions smh.",
            tone: 'error',
          },
        ],
      }
    if (command === 'rm') return removePaths(args)
    if (command === 'rmdir') return removePaths(args, true)
    if (command === 'casino') return casino(args, casinoBalance)

    if (!commands.includes(command)) {
      return {
        lines: [
          {
            text: `${command}: command not found. Type "help" for available commands.`,
            tone: 'error',
          },
        ],
      }
    }

    switch (command) {
      case 'help':
      case 'man': {
        const target = args[0]
        if (command === 'man' && !target)
          return { lines: [{ text: 'man: missing command', tone: 'error' }] }
        if (target) {
          const help = commandHelp[target]
          return help
            ? {
                lines: help.map((text, index) => ({
                  text,
                  tone: index === 0 ? 'success' : 'default',
                })),
              }
            : {
                lines: [
                  {
                    text: `${command}: no help for '${target}'`,
                    tone: 'error',
                  },
                ],
              }
        }
        return {
          lines: [
            { text: 'Available commands:', tone: 'success' },
            { text: commands.join('  ') },
            {
              text: 'Use "help <command>" or "man <command>" for details.',
              tone: 'muted',
            },
          ],
        }
      }
      case 'pwd':
        return { lines: [{ text: cwd }] }
      case 'ls':
        return listDirectory(filesystem, cwd, args)
      case 'cd': {
        if (args.length > 1)
          return { lines: [{ text: 'cd: too many arguments', tone: 'error' }] }
        const path = args[0] ?? '~'
        const normalized = normalizePath(path, cwd)
        const node = resolveNode(filesystem, normalized)
        if (!node)
          return {
            lines: [
              { text: `cd: ${path}: No such file or directory`, tone: 'error' },
            ],
          }
        if (node.type !== 'directory')
          return {
            lines: [{ text: `cd: ${path}: Not a directory`, tone: 'error' }],
          }
        return { cwd: normalized }
      }
      case 'cat': {
        if (!args.length)
          return {
            lines: [{ text: 'cat: missing file operand', tone: 'error' }],
          }
        const output: Array<{ text: string; tone?: Tone }> = []
        for (const path of args) {
          const node = resolveNode(filesystem, normalizePath(path, cwd))
          if (!node)
            output.push({
              text: `cat: ${path}: No such file or directory`,
              tone: 'error',
            })
          else if (node.type === 'directory')
            output.push({ text: `cat: ${path}: Is a directory`, tone: 'error' })
          else
            output.push(
              ...node.content
                .split('\n')
                .map<{ text: string; tone?: Tone }>((text) => ({
                  text,
                  tone: node.target ? 'blue' : 'default',
                })),
            )
        }
        return { lines: output }
      }
      case 'grep':
        return grepFiles(filesystem, cwd, args)
      case 'find': {
        if (args.length > 1)
          return {
            lines: [{ text: 'find: too many arguments', tone: 'error' }],
          }
        const path = args[0] ?? '.'
        const node = resolveNode(filesystem, normalizePath(path, cwd))
        if (!node)
          return {
            lines: [
              {
                text: `find: ${path}: No such file or directory`,
                tone: 'error',
              },
            ],
          }
        return { lines: findLines(node, path) }
      }
      case 'head':
      case 'tail':
        return fileEdges(filesystem, cwd, args, command)
      case 'tree': {
        if (args.length > 1)
          return {
            lines: [{ text: 'tree: too many arguments', tone: 'error' }],
          }
        const path = args[0] ?? '.'
        const normalized = normalizePath(path, cwd)
        const node = resolveNode(filesystem, normalized)
        if (!node)
          return {
            lines: [
              {
                text: `tree: ${path}: No such file or directory`,
                tone: 'error',
              },
            ],
          }
        return {
          lines: treeLines(node, path === '.' ? displayPath(cwd) : path),
        }
      }
      case 'whoami':
        return { lines: [{ text: 'sathya' }] }
      case 'which': {
        if (!args.length)
          return {
            lines: [{ text: 'which: missing command operand', tone: 'error' }],
          }
        return {
          lines: args.map((entry) =>
            commands.includes(entry) ||
            ['casino', 'rm', 'rmdir', 'chmod', 'sudo'].includes(entry)
              ? { text: `${entry}: console built-in`, tone: 'success' }
              : { text: `${entry} not found`, tone: 'error' },
          ),
        }
      }
      case 'echo':
        return { lines: [{ text: args.join(' ') }] }
      case 'flip':
        return args.length
          ? { lines: [{ text: 'flip: no arguments expected', tone: 'error' }] }
          : {
              lines: [
                {
                  text: `Coin flip: ${Math.random() < 0.5 ? 'heads' : 'tails'}`,
                  tone: 'success',
                },
              ],
            }
      case 'roll':
        return args.length > 1
          ? { lines: [{ text: 'roll: too many arguments', tone: 'error' }] }
          : rollDice(args[0])
      case 'random': {
        const minimum = Number(args[0])
        const maximum = Number(args[1])
        if (
          args.length !== 2 ||
          !Number.isSafeInteger(minimum) ||
          !Number.isSafeInteger(maximum) ||
          minimum > maximum ||
          maximum - minimum > 1_000_000_000
        )
          return {
            lines: [
              { text: 'random: usage: random <min> <max>', tone: 'error' },
            ],
          }
        return {
          lines: [
            {
              text: `Random number: ${randomInteger(minimum, maximum)}`,
              tone: 'success',
            },
          ],
        }
      }
      case 'date':
        return { lines: [{ text: new Date().toString() }] }
      case 'history':
        return {
          lines: currentHistory.map((entry, index) => ({
            text: `${String(index + 1).padStart(4)}  ${entry}`,
          })),
        }
      case 'clear':
        return { clear: true }
      case 'open': {
        if (args.length !== 1)
          return {
            lines: [{ text: 'open: expected one target', tone: 'error' }],
          }
        const requested = args[0]
        let target: OpenTarget | undefined = openTargets[requested]
        const node = resolveNode(filesystem, normalizePath(requested, cwd))
        if (!target && node?.type === 'file' && node.target)
          target = openTargets[node.target]
        if (!target)
          target = Object.values(openTargets).find(
            ({ href }) => href === requested,
          )
        if (!target)
          return {
            lines: [
              {
                text: `open: '${requested}' is not an allowlisted target`,
                tone: 'error',
              },
            ],
          }
        if (target.external)
          window.open(target.href, '_blank', 'noopener,noreferrer')
        else window.location.assign(target.href)
        return { lines: [{ text: `Opening ${target.href}`, tone: 'blue' }] }
      }
      case 'neofetch':
        return {
          lines: [
            { text: '       /\\        sathya@tadinada', tone: 'success' },
            { text: '      /  \\       ----------------' },
            { text: '     / /\\ \\      OS: Portfolio Console' },
            { text: '    / ____ \\     Role: M.S. CS Student' },
            { text: '   /_/    \\_\\    Location: Salt Lake City, UT' },
            { text: '                 Shell: read-only web terminal' },
          ],
        }
      case 'exit':
        router.push('/')
        return {}
    }

    return {}
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const rawInput = input.trim()
    if (!rawInput) {
      setInput('')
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

    const result = run(rawInput, nextHistory)
    if (result.clear) setLines([])
    else if (result.lines?.length) append(result.lines)
    if (result.cwd) setCwd(result.cwd)
    if (result.casinoBalance !== undefined)
      setCasinoBalance(result.casinoBalance)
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
    else
      candidates = pathCompletions(
        filesystem,
        cwd,
        partial,
        command === 'cd' || command === 'rmdir',
      )

    if (!candidates.length) return
    if (candidates.length === 1) {
      setInput(
        `${prefix}${candidates[0]}${candidates[0].endsWith('/') ? '' : ' '}`,
      )
      return
    }

    const shared = commonPrefix(candidates)
    if (shared.length > partial.length) setInput(`${prefix}${shared}`)
    append([{ text: candidates.join('  '), tone: 'blue' }])
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.ctrlKey && event.key.toLowerCase() === 'l') {
      event.preventDefault()
      setLines([])
      return
    }
    if (event.ctrlKey && event.key.toLowerCase() === 'c') {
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
      return
    }
    if (event.key === 'Tab') {
      event.preventDefault()
      completeInput()
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (!history.length) return
      const next =
        historyIndex === null
          ? history.length - 1
          : Math.max(0, historyIndex - 1)
      if (historyIndex === null) setHistoryDraft(input)
      setHistoryIndex(next)
      setInput(history[next])
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (historyIndex === null) return
      const next = historyIndex + 1
      if (next >= history.length) {
        setHistoryIndex(null)
        setInput(historyDraft)
      } else {
        setHistoryIndex(next)
        setInput(history[next])
      }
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
      onClick={() => inputRef.current?.focus()}
    >
      <div
        ref={transcriptRef}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4 wrap-break-word whitespace-pre-wrap"
      >
        <div role="log" aria-live="polite" aria-relevant="additions text">
          {lines.map((line) => {
            const commandMatch =
              line.tone === 'command'
                ? line.text.match(/^sathya@tadinada:(.+)\$ (.*)$/)
                : null

            return (
              <div
                key={line.id}
                className={toneClasses[line.tone ?? 'default']}
                style={
                  line.tone === 'command' ? { marginTop: '0.75rem' } : undefined
                }
              >
                {commandMatch ? (
                  <>
                    <span className="text-[#d4d4d0]">sathya@tadinada:</span>
                    <span className="text-[#60a5fa]">{commandMatch[1]}</span>
                    <span className="text-[#63d48b]">$ </span>
                    {highlightedInput(commandMatch[2]).map((segment, index) => (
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
                  </>
                ) : (
                  line.text || '\u00a0'
                )}
              </div>
            )
          })}
        </div>
        <form
          onSubmit={submit}
          className="mt-3 flex min-w-0 items-baseline text-base sm:text-inherit"
        >
          <label htmlFor="console-input" className="sr-only">
            Terminal command
          </label>
          <span className="shrink-0 text-[#63d48b]">
            <span className="text-[#d4d4d0]">sathya@tadinada:</span>
            <span className="text-[#60a5fa]">{displayPath(cwd)}</span>$&nbsp;
          </span>
          <div className="relative min-w-16 flex-1 overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden whitespace-pre text-[#e7e5df]"
            >
              <span
                className="inline-block"
                style={{ transform: `translateX(-${inputScrollLeft}px)` }}
              >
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
              </span>
            </div>
            <input
              ref={inputRef}
              id="console-input"
              value={input}
              onChange={(event) => {
                setInput(event.target.value)
                setHistoryIndex(null)
                if (!event.target.value) setInputScrollLeft(0)
              }}
              onScroll={(event) =>
                setInputScrollLeft(event.currentTarget.scrollLeft)
              }
              onKeyDown={handleKeyDown}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="send"
              className="relative w-full border-0 bg-transparent p-0 text-transparent caret-[#63d48b] outline-none selection:bg-blue-500/40 selection:text-transparent"
            />
          </div>
        </form>
      </div>
    </section>
  )
}
