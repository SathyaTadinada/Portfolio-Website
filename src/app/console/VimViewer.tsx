import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react'

type VimMode = 'normal' | 'search' | 'command'
type Cursor = { line: number; column: number }
type SearchMatch = Cursor
type WordMotion = 'w' | 'b' | 'e'

function samePosition(left: Cursor, right: Cursor) {
  return left.line === right.line && left.column === right.column
}

function clampCursor(lines: string[], cursor: Cursor): Cursor {
  const line = Math.max(0, Math.min(lines.length - 1, cursor.line))
  return {
    line,
    column: Math.max(0, Math.min(lines[line].length, cursor.column)),
  }
}

function cursorOffset(lines: string[], cursor: Cursor) {
  let offset = cursor.column
  for (let line = 0; line < cursor.line; line += 1)
    offset += lines[line].length + 1
  return offset
}

function offsetCursor(lines: string[], requestedOffset: number): Cursor {
  let offset = Math.max(0, requestedOffset)

  for (let line = 0; line < lines.length; line += 1) {
    if (offset <= lines[line].length) return { line, column: offset }
    offset -= lines[line].length + 1
  }

  const line = lines.length - 1
  return { line, column: lines[line].length }
}

function wordRanges(text: string) {
  const ranges: Array<{ start: number; end: number }> = []
  const expression = /[A-Za-z0-9_]+/g
  let match: RegExpExecArray | null

  while ((match = expression.exec(text)))
    ranges.push({ start: match.index, end: match.index + match[0].length - 1 })

  return ranges
}

function moveByWords(
  lines: string[],
  cursor: Cursor,
  motion: WordMotion,
  count: number,
) {
  const documentText = lines.join('\n')
  const ranges = wordRanges(documentText)
  let offset = cursorOffset(lines, cursor)

  for (let step = 0; step < count; step += 1) {
    if (motion === 'w') {
      const next = ranges.find((range) => range.start > offset)
      offset = next?.start ?? documentText.length
    } else if (motion === 'b') {
      const previous = ranges.findLast((range) => range.start < offset)
      offset = previous?.start ?? 0
    } else {
      const nextEnd = ranges.find((range) => range.end > offset)
      offset = nextEnd?.end ?? documentText.length
    }
  }

  return offsetCursor(lines, offset)
}

function searchMatches(lines: string[], search: string): SearchMatch[] {
  if (!search) return []
  const normalizedSearch = search.toLowerCase()
  const matches: SearchMatch[] = []

  lines.forEach((line, lineIndex) => {
    const normalizedLine = line.toLowerCase()
    let column = 0

    while (column <= normalizedLine.length - normalizedSearch.length) {
      const match = normalizedLine.indexOf(normalizedSearch, column)
      if (match === -1) break
      matches.push({ line: lineIndex, column: match })
      column = match + Math.max(1, normalizedSearch.length)
    }
  })

  return matches
}

function nextSearchMatch(
  lines: string[],
  matches: SearchMatch[],
  cursor: Cursor,
  direction: 1 | -1,
  count: number,
) {
  if (!matches.length) return null
  const currentOffset = cursorOffset(lines, cursor)
  let index =
    direction === 1
      ? matches.findIndex((match) => cursorOffset(lines, match) > currentOffset)
      : matches.findLastIndex(
          (match) => cursorOffset(lines, match) < currentOffset,
        )

  if (index === -1) index = direction === 1 ? 0 : matches.length - 1
  index =
    (index + direction * (Math.max(1, count) - 1) + matches.length * count) %
    matches.length
  return matches[index]
}

function wordUnderCursor(line: string, column: number) {
  if (!/[A-Za-z0-9_]/.test(line[column] ?? '')) return ''
  let start = column
  let end = column + 1
  while (start > 0 && /[A-Za-z0-9_]/.test(line[start - 1])) start -= 1
  while (end < line.length && /[A-Za-z0-9_]/.test(line[end])) end += 1
  return line.slice(start, end)
}

function renderedLine({
  line,
  lineIndex,
  cursor,
  search,
  matches,
}: {
  line: string
  lineIndex: number
  cursor: Cursor
  search: string
  matches: SearchMatch[]
}) {
  const lineMatches = matches.filter((match) => match.line === lineIndex)
  const boundaries = new Set([0, line.length])

  lineMatches.forEach((match) => {
    boundaries.add(match.column)
    boundaries.add(Math.min(line.length, match.column + search.length))
  })
  if (cursor.line === lineIndex && cursor.column < line.length) {
    boundaries.add(cursor.column)
    boundaries.add(cursor.column + 1)
  }

  const points = [...boundaries].sort((left, right) => left - right)
  const segments = points.slice(0, -1).map((start, index) => {
    const end = points[index + 1]
    const match = lineMatches.find(
      (candidate) =>
        start >= candidate.column && start < candidate.column + search.length,
    )
    const isCursor = cursor.line === lineIndex && cursor.column === start
    const isActiveMatch = match && samePosition(match, cursor)
    const className = isCursor
      ? 'bg-[#d4d4d0] text-[#0b0d0e]'
      : isActiveMatch
        ? 'bg-[#fb923c] text-[#0b0d0e]'
        : match
          ? 'bg-[#facc15] text-[#0b0d0e]'
          : undefined

    return (
      <span
        key={`${start}-${end}`}
        data-vim-cursor={isCursor ? true : undefined}
        className={className}
      >
        {line.slice(start, end)}
      </span>
    )
  })

  if (cursor.line === lineIndex && cursor.column === line.length)
    segments.push(
      <span
        key="cursor"
        data-vim-cursor
        className="bg-[#d4d4d0] text-[#0b0d0e]"
      >
        {' '}
      </span>,
    )

  return segments.length ? segments : '\u00a0'
}

export function VimViewer({
  path,
  content,
  onExit,
}: {
  path: string
  content: string
  onExit: () => void
}) {
  const lines = useMemo(() => content.split('\n'), [content])
  const [cursor, setCursor] = useState<Cursor>({ line: 0, column: 0 })
  const [mode, setMode] = useState<VimMode>('normal')
  const [entry, setEntry] = useState('')
  const [search, setSearch] = useState('')
  const [countBuffer, setCountBuffer] = useState('')
  const [pendingKey, setPendingKey] = useState('')
  const [message, setMessage] = useState(
    'VIM - Vi IMproved (read-only) · Press ? for help',
  )
  const [showHelp, setShowHelp] = useState(false)
  const matches = useMemo(() => searchMatches(lines, search), [lines, search])
  const viewportRef = useRef<HTMLDivElement>(null)
  const viewerRef = useRef<HTMLDivElement>(null)
  const lineRefs = useRef<Array<HTMLDivElement | null>>([])

  useEffect(() => {
    viewerRef.current?.focus()
  }, [])

  function count(defaultCount = 1) {
    const value = countBuffer ? Number(countBuffer) : defaultCount
    setCountBuffer('')
    return Math.max(1, Math.min(value, 9999))
  }

  function moveTo(
    nextCursor: Cursor,
    block: ScrollLogicalPosition = 'nearest',
  ) {
    const next = clampCursor(lines, nextCursor)
    setCursor(next)
    setMessage('')
    window.requestAnimationFrame(() => {
      const cursorElement =
        viewerRef.current?.querySelector('[data-vim-cursor]')
      if (cursorElement)
        cursorElement.scrollIntoView({ block, inline: 'nearest' })
      else
        lineRefs.current[next.line]?.scrollIntoView({
          block,
          inline: 'nearest',
        })
    })
  }

  function repeatSearch(
    searchTerm: string,
    direction: 1 | -1,
    repetitions = 1,
  ) {
    if (!searchTerm) return
    const availableMatches = searchMatches(lines, searchTerm)
    const match = nextSearchMatch(
      lines,
      availableMatches,
      cursor,
      direction,
      repetitions,
    )
    if (match) moveTo(match, 'center')
    else setMessage(`E486: Pattern not found: ${searchTerm}`)
  }

  function finishEntry() {
    if (mode === 'search') {
      const searchTerm = entry || search
      if (entry) setSearch(entry)
      repeatSearch(searchTerm, 1, count())
    } else if (['q', 'q!', 'qa', 'qa!'].includes(entry)) {
      onExit()
      return
    } else if (['w', 'wq', 'x'].includes(entry)) {
      setMessage("E45: 'readonly' option is set")
    } else if (entry === 'help') {
      setShowHelp(true)
    } else if (/^\d+$/.test(entry)) {
      moveTo({ line: Number(entry) - 1, column: cursor.column }, 'center')
    } else if (entry) {
      setMessage(`E492: Not an editor command: ${entry}`)
    }

    setMode('normal')
    setEntry('')
    setPendingKey('')
  }

  function handleEntryKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault()
      setMode('normal')
      setEntry('')
      setCountBuffer('')
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      finishEntry()
      return
    }
    if (event.key === 'Backspace') {
      event.preventDefault()
      setEntry((current) => current.slice(0, -1))
      return
    }
    if (
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      event.key.length === 1
    ) {
      event.preventDefault()
      setEntry((current) => current + event.key)
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (mode !== 'normal') {
      handleEntryKey(event)
      return
    }

    if (event.key === 'Escape') {
      event.preventDefault()
      setShowHelp(false)
      setCountBuffer('')
      setPendingKey('')
      return
    }

    if (event.ctrlKey && !event.altKey && !event.metaKey) {
      const key = event.key.toLowerCase()
      if (key === 'd' || key === 'u') {
        event.preventDefault()
        const distance = count(countBuffer ? 1 : 12)
        moveTo({
          line: cursor.line + (key === 'd' ? distance : -distance),
          column: cursor.column,
        })
      } else if (key === 'f' || key === 'b') {
        event.preventDefault()
        moveTo(
          {
            line: cursor.line + (key === 'f' ? 24 : -24) * count(),
            column: cursor.column,
          },
          'center',
        )
      } else if (key === 'g') {
        event.preventDefault()
        setCountBuffer('')
        setMessage(
          `"${path}" ${lines.length} lines -- ${Math.round(((cursor.line + 1) / lines.length) * 100)}% --`,
        )
      }
      return
    }

    if (/^\d$/.test(event.key)) {
      event.preventDefault()
      if (event.key === '0' && !countBuffer) {
        moveTo({ ...cursor, column: 0 })
      } else if (countBuffer.length < 4) {
        setCountBuffer((current) => current + event.key)
      }
      return
    }

    if (event.key === 'g') {
      event.preventDefault()
      if (pendingKey === 'g') {
        const targetLine = countBuffer ? count() - 1 : 0
        setPendingKey('')
        moveTo({ line: targetLine, column: cursor.column }, 'center')
      } else setPendingKey('g')
      return
    }

    if (event.key === 'Z') {
      event.preventDefault()
      if (pendingKey === 'Z') onExit()
      else setPendingKey('Z')
      return
    }

    if (pendingKey) {
      setPendingKey('')
      setCountBuffer('')
    }

    if (event.key === 'G') {
      event.preventDefault()
      const targetLine = countBuffer ? count() - 1 : lines.length - 1
      moveTo({ line: targetLine, column: cursor.column }, 'center')
    } else if (event.key === 'j' || event.key === 'ArrowDown') {
      event.preventDefault()
      moveTo({ line: cursor.line + count(), column: cursor.column })
    } else if (event.key === 'k' || event.key === 'ArrowUp') {
      event.preventDefault()
      moveTo({ line: cursor.line - count(), column: cursor.column })
    } else if (event.key === 'h' || event.key === 'ArrowLeft') {
      event.preventDefault()
      moveTo({ ...cursor, column: cursor.column - count() })
    } else if (event.key === 'l' || event.key === 'ArrowRight') {
      event.preventDefault()
      moveTo({ ...cursor, column: cursor.column + count() })
    } else if (event.key === '^') {
      event.preventDefault()
      const targetLine = Math.min(lines.length - 1, cursor.line + count() - 1)
      const firstText = lines[targetLine].search(/\S/)
      moveTo({ line: targetLine, column: firstText === -1 ? 0 : firstText })
    } else if (event.key === '$') {
      event.preventDefault()
      const targetLine = Math.min(lines.length - 1, cursor.line + count() - 1)
      moveTo({
        line: targetLine,
        column: Math.max(0, lines[targetLine].length - 1),
      })
    } else if (['w', 'b', 'e'].includes(event.key)) {
      event.preventDefault()
      moveTo(
        moveByWords(lines, cursor, event.key as WordMotion, count()),
        'center',
      )
    } else if (event.key === 'PageDown' || event.key === 'PageUp') {
      event.preventDefault()
      moveTo(
        {
          line: cursor.line + (event.key === 'PageDown' ? 24 : -24) * count(),
          column: cursor.column,
        },
        'center',
      )
    } else if (event.key === '/') {
      event.preventDefault()
      setMode('search')
      setEntry('')
    } else if (event.key === ':') {
      event.preventDefault()
      setCountBuffer('')
      setMode('command')
      setEntry('')
    } else if (event.key === 'n' || event.key === 'N') {
      event.preventDefault()
      repeatSearch(search, event.key === 'n' ? 1 : -1, count())
    } else if (event.key === '*' || event.key === '#') {
      event.preventDefault()
      const word = wordUnderCursor(lines[cursor.line], cursor.column)
      if (word) {
        setSearch(word)
        repeatSearch(word, event.key === '*' ? 1 : -1, count())
      } else setCountBuffer('')
    } else if (event.key === 'q') {
      event.preventDefault()
      onExit()
    } else if (event.key === '?') {
      event.preventDefault()
      setShowHelp((current) => !current)
    } else if (/^[aicodxprs]$/i.test(event.key)) {
      event.preventDefault()
      setMessage("E45: 'readonly' option is set")
      setCountBuffer('')
    } else setCountBuffer('')
  }

  const progress = Math.round(((cursor.line + 1) / lines.length) * 100)

  return (
    <div
      ref={viewerRef}
      role="application"
      aria-label={`Read-only Vim viewer for ${path}`}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="relative flex min-h-0 flex-1 flex-col outline-none"
    >
      <div
        ref={viewportRef}
        className="min-h-0 flex-1 overflow-auto overscroll-contain"
      >
        <div className="min-w-max pb-4">
          {lines.map((line, index) => (
            <div
              key={index}
              ref={(element) => {
                lineRefs.current[index] = element
              }}
              onClick={() =>
                moveTo({
                  line: index,
                  column: Math.min(cursor.column, line.length),
                })
              }
              className={
                index === cursor.line
                  ? 'bg-[#1a2024] text-[#e7e5df]'
                  : 'text-[#e7e5df]'
              }
            >
              <span className="mr-4 inline-block w-8 text-right text-[#666b70] select-none">
                {index + 1}
              </span>
              {renderedLine({
                line,
                lineIndex: index,
                cursor,
                search,
                matches,
              })}
            </div>
          ))}
        </div>
      </div>

      {showHelp && (
        <div className="absolute inset-x-4 top-4 z-10 border border-[#3b444b] bg-[#111416] p-4 shadow-xl">
          <div className="mb-2 text-[#63d48b]">Read-only Vim controls</div>
          <div>count + h/j/k/l · w/b/e · 0/^/$ · gg/G · :line</div>
          <div>/ search · n/N · */# word search · Ctrl+U/D/F/B · Page keys</div>
          <div>q, :q, or ZZ exits · ? or Escape closes help</div>
        </div>
      )}

      <div className="flex shrink-0 items-center justify-between gap-4 bg-[#d4d4d0] px-2 text-[#0b0d0e]">
        <span className="truncate">{path} [readonly]</span>
        <span className="flex shrink-0 items-center gap-3">
          <button
            type="button"
            onClick={() => setShowHelp((current) => !current)}
            className="underline decoration-dotted underline-offset-2"
          >
            ? help
          </button>
          <button
            type="button"
            onClick={onExit}
            className="underline decoration-dotted underline-offset-2"
          >
            q exit
          </button>
          <span>
            {cursor.line + 1},{cursor.column + 1} {progress}%
          </span>
        </span>
      </div>
      <div className="h-[1.75em] shrink-0 truncate text-[#e7e5df]">
        {mode === 'search'
          ? `/${entry}`
          : mode === 'command'
            ? `:${entry}`
            : countBuffer || pendingKey
              ? `${countBuffer}${pendingKey}`
              : message}
      </div>
    </div>
  )
}
