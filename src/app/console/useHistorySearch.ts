import {
  type Dispatch,
  type KeyboardEvent,
  type SetStateAction,
  useState,
} from 'react'

export type HistorySearchState = {
  query: string
  matchIndex: number | null
  draft: string
}

function findMatch(
  history: string[],
  query: string,
  before: number = history.length,
) {
  const normalizedQuery = query.toLowerCase()

  for (let index = Math.min(before, history.length) - 1; index >= 0; index -= 1)
    if (history[index].toLowerCase().includes(normalizedQuery)) return index

  return null
}

export function useHistorySearch({
  history,
  input,
  setInput,
  placeCaret,
  submitInput,
}: {
  history: string[]
  input: string
  setInput: Dispatch<SetStateAction<string>>
  placeCaret: (position: number) => void
  submitInput: (value: string) => void
}) {
  const [search, setSearch] = useState<HistorySearchState | null>(null)
  const match =
    search?.matchIndex === null || search?.matchIndex === undefined
      ? ''
      : history[search.matchIndex]
  const failed = Boolean(search?.query && search.matchIndex === null)

  function finishSearch(value: string) {
    setInput(value)
    setSearch(null)
    placeCaret(value.length)
  }

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    const key = event.key.toLowerCase()
    const controlOnly =
      event.ctrlKey && !event.altKey && !event.metaKey && !event.shiftKey

    if (controlOnly && key === 'r') {
      event.preventDefault()
      setSearch((current) => {
        if (!current)
          return {
            query: '',
            matchIndex: findMatch(history, ''),
            draft: input,
          }

        return {
          ...current,
          matchIndex: findMatch(
            history,
            current.query,
            current.matchIndex ?? history.length,
          ),
        }
      })
      return true
    }

    if (!search) return false

    if (event.key === 'Escape' || (controlOnly && key === 'g')) {
      event.preventDefault()
      finishSearch(search.draft)
      return true
    }

    if (controlOnly && ['c', 'd', 'l'].includes(key)) {
      setSearch(null)
      return false
    }

    if (event.key === 'Enter') {
      event.preventDefault()
      setSearch(null)
      submitInput(match || search.draft)
      return true
    }

    if (event.key === 'Tab' || event.key === 'ArrowRight') {
      event.preventDefault()
      finishSearch(match || search.draft)
      return true
    }

    if (event.key === 'Backspace') {
      event.preventDefault()
      const query = search.query.slice(0, -1)
      setSearch({ ...search, query, matchIndex: findMatch(history, query) })
      return true
    }

    if (
      !event.ctrlKey &&
      !event.altKey &&
      !event.metaKey &&
      event.key.length === 1
    ) {
      event.preventDefault()
      const query = search.query + event.key
      setSearch({ ...search, query, matchIndex: findMatch(history, query) })
      return true
    }

    event.preventDefault()
    return true
  }

  return { search, match, failed, handleSearchKeyDown }
}
