import type { VirtualDirectory, VirtualNode } from './content'
import {
  HOME,
  MAX_SCROLLBACK,
  RED_ROULETTE_NUMBERS,
  STARTING_CREDITS,
  type CommandResult,
  type ParsedCommand,
  type Tone,
} from './terminalCatalog'

export function parseCommand(input: string): ParsedCommand {
  const args: string[] = []
  let current = ''
  let quote: "'" | '"' | null = null
  let hasToken = false

  for (let index = 0; index < input.length; index += 1) {
    const character = input[index]

    if (quote) {
      if (character === quote) {
        quote = null
      } else if (
        character === '\\' &&
        quote === '"' &&
        index + 1 < input.length
      ) {
        index += 1
        current += input[index]
      } else {
        current += character
      }
      hasToken = true
      continue
    }

    if (character === "'" || character === '"') {
      quote = character
      hasToken = true
    } else if (/\s/.test(character)) {
      if (hasToken) {
        args.push(current)
        current = ''
        hasToken = false
      }
    } else if ('|><'.includes(character)) {
      return { error: `unsupported shell syntax: ${character}` }
    } else {
      current += character
      hasToken = true
    }
  }

  if (quote) return { error: 'unterminated quoted string' }
  if (hasToken) args.push(current)
  return { args }
}

export function normalizePath(path: string, cwd: string): string {
  const expanded =
    path === '~' ? HOME : path.startsWith('~/') ? HOME + path.slice(1) : path
  const parts = (
    expanded.startsWith('/') ? expanded : `${cwd}/${expanded}`
  ).split('/')
  const normalized: string[] = []

  for (const part of parts) {
    if (!part || part === '.') continue
    if (part === '..') normalized.pop()
    else normalized.push(part)
  }

  return `/${normalized.join('/')}`
}

export function resolveNode(
  filesystem: VirtualDirectory,
  path: string,
): VirtualNode | null {
  if (path === '/') return filesystem
  let node: VirtualNode = filesystem

  for (const part of path.split('/').filter(Boolean)) {
    if (node.type !== 'directory' || !node.children[part]) return null
    node = node.children[part]
  }

  return node
}

export function displayPath(path: string): string {
  if (path === HOME) return '~'
  if (path.startsWith(`${HOME}/`)) return `~${path.slice(HOME.length)}`
  return path
}

export function highlightedInput(value: string) {
  const segments: Array<{
    text: string
    quote: 'matched' | 'unmatched' | null
  }> = []
  let plainStart = 0
  let index = 0

  while (index < value.length) {
    const quote = value[index]
    if (quote !== "'" && quote !== '"') {
      index += 1
      continue
    }

    if (plainStart < index)
      segments.push({ text: value.slice(plainStart, index), quote: null })

    let end = index + 1
    let matched = false
    while (end < value.length) {
      if (value[end] === '\\' && quote === '"' && end + 1 < value.length) {
        end += 2
        continue
      }
      if (value[end] === quote) {
        end += 1
        matched = true
        break
      }
      end += 1
    }
    segments.push({
      text: value.slice(index, end),
      quote: matched ? 'matched' : 'unmatched',
    })
    index = end
    plainStart = end
  }

  if (plainStart < value.length)
    segments.push({ text: value.slice(plainStart), quote: null })

  return segments
}

export function removePaths(
  args: string[],
  directoryOnly = false,
): CommandResult {
  const command = directoryOnly ? 'rmdir' : 'rm'
  const paths = args.filter((argument) => !argument.startsWith('-'))

  if (!paths.length)
    return {
      lines: [
        {
          text: `${command}: nice try lol, this is a read-only file system ;)`,
          tone: 'error',
        },
      ],
    }

  return {
    lines: paths.map((path) => ({
      text: `${command}: cannot remove '${path}': Read-only file system`,
      tone: 'error',
    })),
  }
}

export function removesRoot(args: string[]) {
  const flags = args.filter((argument) => argument.startsWith('-')).join('')
  return args.includes('/') && flags.includes('r') && flags.includes('f')
}

export function listDirectory(
  filesystem: VirtualDirectory,
  cwd: string,
  args: string[],
): CommandResult {
  let showAll = false
  let long = false
  let path = '.'

  for (const argument of args) {
    if (argument.startsWith('-') && argument !== '-') {
      for (const flag of argument.slice(1)) {
        if (flag === 'a') showAll = true
        else if (flag === 'l') long = true
        else
          return {
            lines: [{ text: `ls: invalid option -- '${flag}'`, tone: 'error' }],
          }
      }
    } else if (path === '.') {
      path = argument
    } else {
      return { lines: [{ text: 'ls: too many paths', tone: 'error' }] }
    }
  }

  const normalized = normalizePath(path, cwd)
  const node = resolveNode(filesystem, normalized)
  if (!node)
    return {
      lines: [
        {
          text: `ls: cannot access '${path}': No such file or directory`,
          tone: 'error',
        },
      ],
    }

  if (node.type === 'file') {
    return {
      lines: [
        {
          text: long
            ? `-r--r--r--  1 sathya  staff  ${node.content.length} ${path}`
            : path,
        },
      ],
    }
  }

  const entries: Array<[string, VirtualNode]> = Object.entries(
    node.children,
  ).sort(([left], [right]) => left.localeCompare(right))
  if (showAll) entries.unshift(['..', node], ['.', node])

  return {
    lines: entries.map(([name, entry]) => ({
      text: long
        ? `${entry.type === 'directory' ? 'dr-xr-xr-x' : '-r--r--r--'}  1 sathya  staff  ${entry.type === 'file' ? String(entry.content.length).padStart(5) : '    -'} ${name}${entry.type === 'directory' ? '/' : ''}`
        : `${name}${entry.type === 'directory' ? '/' : ''}`,
      tone:
        entry.type === 'directory' || (entry.type === 'file' && entry.target)
          ? 'blue'
          : 'default',
    })),
  }
}

export function treeLines(
  node: VirtualNode,
  name: string,
): Array<{ text: string; tone?: Tone }> {
  const lines: Array<{ text: string; tone?: Tone }> = [
    { text: name, tone: node.type === 'directory' ? 'blue' : 'default' },
  ]

  if (node.type !== 'directory') return lines

  function visit(directory: VirtualDirectory, prefix: string) {
    const entries = Object.entries(directory.children).sort(([left], [right]) =>
      left.localeCompare(right),
    )
    entries.forEach(([entryName, entry], index) => {
      const last = index === entries.length - 1
      lines.push({
        text: `${prefix}${last ? '└── ' : '├── '}${entryName}${entry.type === 'directory' ? '/' : ''}`,
        tone:
          entry.type === 'directory' || (entry.type === 'file' && entry.target)
            ? 'blue'
            : 'default',
      })
      if (entry.type === 'directory')
        visit(entry, `${prefix}${last ? '    ' : '│   '}`)
    })
  }

  visit(node, '')
  return lines
}

export function findLines(
  node: VirtualNode,
  path: string,
): Array<{ text: string; tone?: Tone }> {
  const lines: Array<{ text: string; tone?: Tone }> = []

  function visit(entry: VirtualNode, entryPath: string) {
    lines.push({
      text: entryPath,
      tone:
        entry.type === 'directory' || (entry.type === 'file' && entry.target)
          ? 'blue'
          : 'default',
    })

    if (entry.type !== 'directory') return
    for (const [name, child] of Object.entries(entry.children).sort(
      ([left], [right]) => left.localeCompare(right),
    )) {
      const childPath =
        entryPath === '/'
          ? `/${name}`
          : entryPath.endsWith('/')
            ? `${entryPath}${name}`
            : `${entryPath}/${name}`
      visit(child, childPath)
    }
  }

  visit(node, path)
  return lines
}

export function grepFiles(
  filesystem: VirtualDirectory,
  cwd: string,
  args: string[],
): CommandResult {
  let ignoreCase = false
  const operands: string[] = []

  for (const argument of args) {
    if (argument === '-i') ignoreCase = true
    else if (argument.startsWith('-') && !operands.length)
      return {
        lines: [
          { text: `grep: invalid option -- '${argument}'`, tone: 'error' },
        ],
      }
    else operands.push(argument)
  }

  const [pattern, ...paths] = operands
  if (pattern === undefined)
    return { lines: [{ text: 'grep: missing search text', tone: 'error' }] }
  if (!paths.length)
    return { lines: [{ text: 'grep: missing file operand', tone: 'error' }] }

  const output: Array<{ text: string; tone?: Tone }> = []
  const expected = ignoreCase ? pattern.toLocaleLowerCase() : pattern

  for (const path of paths) {
    const node = resolveNode(filesystem, normalizePath(path, cwd))
    if (!node)
      output.push({
        text: `grep: ${path}: No such file or directory`,
        tone: 'error',
      })
    else if (node.type === 'directory')
      output.push({ text: `grep: ${path}: Is a directory`, tone: 'error' })
    else
      node.content.split('\n').forEach((line) => {
        const candidate = ignoreCase ? line.toLocaleLowerCase() : line
        if (candidate.includes(expected))
          output.push({
            text: paths.length > 1 ? `${path}:${line}` : line,
            tone: node.target ? 'blue' : 'default',
          })
      })
  }

  return { lines: output }
}

export function fileEdges(
  filesystem: VirtualDirectory,
  cwd: string,
  args: string[],
  mode: 'head' | 'tail',
): CommandResult {
  let count = 10
  const paths: string[] = []

  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index]
    if (argument === '-n' || argument.startsWith('-n')) {
      const value = argument === '-n' ? args[++index] : argument.slice(2)
      if (!value || !/^\d+$/.test(value) || Number(value) < 1)
        return {
          lines: [{ text: `${mode}: invalid line count`, tone: 'error' }],
        }
      count = Math.min(Number(value), MAX_SCROLLBACK)
    } else {
      paths.push(argument)
    }
  }

  if (!paths.length)
    return { lines: [{ text: `${mode}: missing file operand`, tone: 'error' }] }

  const output: Array<{ text: string; tone?: Tone }> = []
  for (const path of paths) {
    const node = resolveNode(filesystem, normalizePath(path, cwd))
    if (!node)
      output.push({
        text: `${mode}: ${path}: No such file or directory`,
        tone: 'error',
      })
    else if (node.type === 'directory')
      output.push({ text: `${mode}: ${path}: Is a directory`, tone: 'error' })
    else {
      if (paths.length > 1) {
        if (output.length) output.push({ text: '' })
        output.push({ text: `==> ${path} <==`, tone: 'success' })
      }
      const fileLines = node.content.split('\n')
      output.push(
        ...(mode === 'head'
          ? fileLines.slice(0, count)
          : fileLines.slice(-count)
        ).map<{ text: string; tone?: Tone }>((text) => ({
          text,
          tone: node.target ? 'blue' : 'default',
        })),
      )
    }
  }

  return { lines: output }
}

export function randomInteger(minimum: number, maximum: number) {
  return Math.floor(Math.random() * (maximum - minimum + 1)) + minimum
}

export function rollDice(notation = 'd20'): CommandResult {
  const dice = notation.toLocaleLowerCase().match(/^(\d*)d(\d+)$/)
  if (!dice)
    return {
      lines: [{ text: 'roll: usage: roll [NdN]', tone: 'error' }],
    }

  const count = dice[1] ? Number(dice[1]) : 1
  const sides = Number(dice[2])
  if (count < 1 || count > 20 || sides < 2 || sides > 1000)
    return {
      lines: [
        {
          text: 'roll: use 1-20 dice with 2-1000 sides',
          tone: 'error',
        },
      ],
    }

  const rolls = Array.from({ length: count }, () => randomInteger(1, sides))
  const total = rolls.reduce((sum, roll) => sum + roll, 0)
  return {
    lines: [
      {
        text: `Rolled ${count === 1 ? `d${sides}` : `${count}d${sides}`}: ${rolls.join(' + ')}${count > 1 ? ` = ${total}` : ''}`,
        tone: 'success',
      },
    ],
  }
}

export function spinRoulette() {
  const number = randomInteger(0, 36)
  const color =
    number === 0
      ? ('green' as const)
      : RED_ROULETTE_NUMBERS.has(number)
        ? ('red' as const)
        : ('black' as const)
  return { number, color }
}

export function casino(args: string[], balance: number): CommandResult {
  const [action, ...actionArgs] = args.map((argument) =>
    argument.toLocaleLowerCase(),
  )
  const usage = [
    { text: `Casino balance: ${balance} credits`, tone: 'success' as const },
    { text: 'casino bet <credits> coin <heads|tails>' },
    {
      text: 'casino bet <credits> roulette <red|black|green|0-36>',
    },
    { text: 'casino balance  |  casino reset', tone: 'muted' as const },
    {
      text: 'Coin and red/black pay 1:1; green and numbers pay 35:1.',
      tone: 'muted' as const,
    },
  ]

  if (!action || action === 'help') return { lines: usage }
  if (action === 'balance' && !actionArgs.length)
    return {
      lines: [{ text: `Casino balance: ${balance} credits`, tone: 'success' }],
    }
  if (action === 'reset' && !actionArgs.length)
    return {
      casinoBalance: STARTING_CREDITS,
      lines: [
        {
          text: `Casino balance reset to ${STARTING_CREDITS} credits.`,
          tone: 'success',
        },
      ],
    }

  if (action !== 'bet' || actionArgs.length !== 3)
    return {
      lines: [{ text: 'casino: invalid command', tone: 'error' }, ...usage],
    }

  const amount = Number(actionArgs[0])
  const game = actionArgs[1]
  const choice = actionArgs[2]
  if (!Number.isSafeInteger(amount) || amount < 1)
    return {
      lines: [
        {
          text: 'casino: bet a positive whole number of credits',
          tone: 'error',
        },
      ],
    }
  if (amount > balance)
    return {
      lines: [
        {
          text: `casino: insufficient credits (${balance} available)`,
          tone: 'error',
        },
        ...(balance === 0
          ? [
              {
                text: 'Use "casino reset" for a fresh balance.',
                tone: 'muted' as const,
              },
            ]
          : []),
      ],
    }

  let won = false
  let payout = amount
  let resultLine: { text: string; tone?: Tone }

  if (game === 'coin' && (choice === 'heads' || choice === 'tails')) {
    const result = Math.random() < 0.5 ? 'heads' : 'tails'
    won = result === choice
    resultLine = { text: `Coin flip: ${result}.` }
  } else if (game === 'roulette') {
    const result = spinRoulette()
    const chosenNumber = /^\d+$/.test(choice) ? Number(choice) : null
    const validChoice =
      choice === 'red' ||
      choice === 'black' ||
      choice === 'green' ||
      (chosenNumber !== null && chosenNumber >= 0 && chosenNumber <= 36)
    if (!validChoice)
      return {
        lines: [
          {
            text: 'casino: roulette choice must be red, black, green, or 0-36',
            tone: 'error',
          },
        ],
      }
    won =
      chosenNumber === null
        ? result.color === choice
        : result.number === chosenNumber
    payout = choice === 'red' || choice === 'black' ? amount : amount * 35
    resultLine = {
      text: `Roulette: ${result.number} (${result.color}).`,
      tone:
        result.color === 'red'
          ? 'error'
          : result.color === 'green'
            ? 'success'
            : 'default',
    }
  } else {
    return {
      lines: [
        {
          text: 'casino: choose coin <heads|tails> or roulette <red|black|green|0-36>',
          tone: 'error',
        },
      ],
    }
  }

  const nextBalance = won ? balance + payout : balance - amount
  return {
    casinoBalance: nextBalance,
    lines: [
      resultLine,
      {
        text: `${won ? `Won ${payout}` : `Lost ${amount}`} credits. Balance: ${nextBalance}.`,
        tone: won ? 'success' : 'error',
      },
      ...(nextBalance === 0
        ? [
            {
              text: 'Out of credits. Use "casino reset" to play again.',
              tone: 'muted' as const,
            },
          ]
        : []),
    ],
  }
}

export function pathCompletions(
  filesystem: VirtualDirectory,
  cwd: string,
  partial: string,
  directoriesOnly: boolean,
): string[] {
  const slashIndex = partial.lastIndexOf('/')
  const directoryPart = slashIndex >= 0 ? partial.slice(0, slashIndex + 1) : ''
  const namePart = slashIndex >= 0 ? partial.slice(slashIndex + 1) : partial
  const basePath = normalizePath(directoryPart || '.', cwd)
  const base = resolveNode(filesystem, basePath)
  if (!base || base.type !== 'directory') return []

  return Object.entries(base.children)
    .filter(
      ([name, node]) =>
        name.startsWith(namePart) &&
        (!directoriesOnly || node.type === 'directory'),
    )
    .map(
      ([name, node]) =>
        `${directoryPart}${name}${node.type === 'directory' ? '/' : ''}`,
    )
    .sort()
}

export function commonPrefix(values: string[]): string {
  if (!values.length) return ''
  let prefix = values[0]
  for (const value of values.slice(1)) {
    while (!value.startsWith(prefix)) prefix = prefix.slice(0, -1)
  }
  return prefix
}
