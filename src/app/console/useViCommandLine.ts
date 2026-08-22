import {
  type Dispatch,
  type KeyboardEvent,
  type SetStateAction,
  useEffect,
  useRef,
  useState,
} from 'react'

export type ViPromptMode = 'insert' | 'normal'

function wordRanges(value: string) {
  const ranges: Array<{ start: number; end: number }> = []
  const expression = /[A-Za-z0-9_]+/g
  let match: RegExpExecArray | null

  while ((match = expression.exec(value)))
    ranges.push({ start: match.index, end: match.index + match[0].length - 1 })

  return ranges
}

function wordPosition(
  value: string,
  caret: number,
  motion: 'w' | 'b' | 'e',
  count: number,
) {
  const ranges = wordRanges(value)
  let position = caret

  for (let step = 0; step < count; step += 1) {
    if (motion === 'w')
      position =
        ranges.find((range) => range.start > position)?.start ?? value.length
    else if (motion === 'b')
      position = ranges.findLast((range) => range.start < position)?.start ?? 0
    else
      position =
        ranges.find((range) => range.end > position)?.end ?? value.length
  }

  return position
}

export function useViCommandLine({
  enabled,
  input,
  caret,
  setInput,
  placeCaret,
  navigateHistory,
}: {
  enabled: boolean
  input: string
  caret: number
  setInput: Dispatch<SetStateAction<string>>
  placeCaret: (position: number) => void
  navigateHistory: (direction: 'previous' | 'next') => void
}) {
  const [mode, setMode] = useState<ViPromptMode>('insert')
  const [countBuffer, setCountBuffer] = useState('')
  const [pending, setPending] = useState('')
  const [register, setRegister] = useState('')
  const undoValue = useRef('')
  const hasUndo = useRef(false)
  const insertStartValue = useRef('')

  useEffect(() => {
    if (!enabled) {
      setMode('insert')
      setCountBuffer('')
      setPending('')
    }
  }, [enabled])

  function count(defaultCount = 1) {
    const value = countBuffer ? Number(countBuffer) : defaultCount
    setCountBuffer('')
    return Math.max(1, Math.min(value, 9999))
  }

  function replace(nextInput: string, nextCaret: number) {
    undoValue.current = input
    hasUndo.current = true
    setInput(nextInput)
    placeCaret(Math.max(0, Math.min(nextInput.length, nextCaret)))
  }

  function enterInsert(nextCaret = caret) {
    insertStartValue.current = input
    setMode('insert')
    setCountBuffer('')
    setPending('')
    placeCaret(nextCaret)
  }

  function deleteForward(amount: number, enterInsertAfter = false) {
    setCountBuffer('')
    const removed = input.slice(caret, caret + amount)
    if (removed) setRegister(removed)
    replace(`${input.slice(0, caret)}${input.slice(caret + amount)}`, caret)
    if (enterInsertAfter) enterInsert(caret)
  }

  function deleteBackward(amount: number) {
    setCountBuffer('')
    const start = Math.max(0, caret - amount)
    const removed = input.slice(start, caret)
    if (removed) setRegister(removed)
    replace(`${input.slice(0, start)}${input.slice(caret)}`, start)
  }

  function handleNormalKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.ctrlKey || event.metaKey || event.altKey) return false
    if (event.key === 'Enter' || event.key === 'Tab') return false

    event.preventDefault()

    if (pending === 'r') {
      if (event.key === 'Escape') {
        setPending('')
        setCountBuffer('')
      } else if (event.key.length === 1 && caret < input.length) {
        const amount = Math.min(count(), input.length - caret)
        replace(
          `${input.slice(0, caret)}${event.key.repeat(amount)}${input.slice(caret + amount)}`,
          caret,
        )
        setPending('')
      }
      return true
    }

    if (/^\d$/.test(event.key)) {
      if (event.key === '0' && !countBuffer) placeCaret(0)
      else if (countBuffer.length < 4)
        setCountBuffer((current) => current + event.key)
      return true
    }

    if (event.key === 'Escape') {
      setCountBuffer('')
      setPending('')
    } else if (event.key === 'h' || event.key === 'ArrowLeft') {
      placeCaret(Math.max(0, caret - count()))
    } else if (event.key === 'l' || event.key === 'ArrowRight') {
      placeCaret(Math.min(input.length, caret + count()))
    } else if (event.key === '^' || event.key === 'Home') {
      const firstText = input.search(/\S/)
      placeCaret(firstText === -1 ? 0 : firstText)
      setCountBuffer('')
    } else if (event.key === '$' || event.key === 'End') {
      placeCaret(input.length)
      setCountBuffer('')
    } else if (['w', 'b', 'e'].includes(event.key)) {
      placeCaret(
        wordPosition(input, caret, event.key as 'w' | 'b' | 'e', count()),
      )
    } else if (event.key === 'k' || event.key === 'ArrowUp') {
      setCountBuffer('')
      navigateHistory('previous')
    } else if (event.key === 'j' || event.key === 'ArrowDown') {
      setCountBuffer('')
      navigateHistory('next')
    } else if (event.key === 'i') enterInsert()
    else if (event.key === 'a') enterInsert(Math.min(input.length, caret + 1))
    else if (event.key === 'I') {
      const firstText = input.search(/\S/)
      enterInsert(firstText === -1 ? 0 : firstText)
    } else if (event.key === 'A') enterInsert(input.length)
    else if (event.key === 'x' || event.key === 'Delete') deleteForward(count())
    else if (event.key === 'X' || event.key === 'Backspace')
      deleteBackward(count())
    else if (event.key === 'D') deleteForward(input.length - caret)
    else if (event.key === 'C') deleteForward(input.length - caret, true)
    else if (event.key === 's') deleteForward(count(), true)
    else if (event.key === 'r') setPending('r')
    else if (event.key === 'p' && register) {
      const pasted = register.repeat(count())
      const position = Math.min(input.length, caret + 1)
      replace(
        `${input.slice(0, position)}${pasted}${input.slice(position)}`,
        position + pasted.length - 1,
      )
    } else if (event.key === 'P' && register) {
      const pasted = register.repeat(count())
      replace(
        `${input.slice(0, caret)}${pasted}${input.slice(caret)}`,
        caret + pasted.length - 1,
      )
    } else if (event.key === 'u' && hasUndo.current) {
      const previous = undoValue.current
      undoValue.current = input
      setInput(previous)
      placeCaret(Math.min(caret, previous.length))
      setCountBuffer('')
    } else setCountBuffer('')

    return true
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!enabled) return false

    if (mode === 'insert') {
      if (event.key !== 'Escape') return false
      event.preventDefault()
      if (input !== insertStartValue.current) {
        undoValue.current = insertStartValue.current
        hasUndo.current = true
      }
      setMode('normal')
      setCountBuffer('')
      setPending('')
      placeCaret(Math.max(0, (event.currentTarget.selectionStart ?? caret) - 1))
      return true
    }

    return handleNormalKey(event)
  }

  function resetAfterSubmit() {
    hasUndo.current = false
    insertStartValue.current = ''
    setMode('insert')
    setCountBuffer('')
    setPending('')
    placeCaret(0)
  }

  return {
    mode,
    commandBuffer: `${countBuffer}${pending}`,
    handleKeyDown,
    resetAfterSubmit,
  }
}
