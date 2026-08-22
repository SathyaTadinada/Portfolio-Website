export function getAutosuggestion(
  input: string,
  history: string[],
  commands: string[],
) {
  if (!input) return ''

  for (let index = history.length - 1; index >= 0; index -= 1) {
    const entry = history[index]
    if (entry !== input && entry.startsWith(input)) return entry
  }

  if (/\s/.test(input)) return ''
  return (
    commands.find((entry) => entry !== input && entry.startsWith(input)) ?? ''
  )
}
