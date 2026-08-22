import type { OpenTarget, VirtualDirectory } from './content'
import {
  casino,
  displayPath,
  fileEdges,
  findLines,
  grepFiles,
  listDirectory,
  normalizePath,
  parseCommand,
  randomInteger,
  removePaths,
  removesRoot,
  resolveNode,
  rollDice,
  treeLines,
} from './interpreter'
import {
  commandHelp,
  commands,
  type CommandResult,
  type ShellInputMode,
  type Tone,
} from './terminalCatalog'

export function dispatchCommand({
  rawInput,
  currentHistory,
  filesystem,
  openTargets,
  cwd,
  casinoBalance,
  inputMode,
}: {
  rawInput: string
  currentHistory: string[]
  filesystem: VirtualDirectory
  openTargets: Record<string, OpenTarget>
  cwd: string
  casinoBalance: number
  inputMode: ShellInputMode
}): CommandResult {
  const parsed = parseCommand(rawInput)
  if ('error' in parsed)
    return { lines: [{ text: parsed.error, tone: 'error' }] }
  const [command, ...args] = parsed.args
  if (!command) return {}

  if (command === 'sudo' && args.join(' ') === 'hire-me')
    return {
      lines: [
        {
          text: 'Permission granted: email sathya@tadinada.com to start a conversation.',
          tone: 'success',
        },
      ],
    }

  const sudoRmArgs =
    command === 'sudo' && args[0] === 'rm' ? args.slice(1) : null
  if (
    (command === 'rm' && removesRoot(args)) ||
    (sudoRmArgs && removesRoot(sudoRmArgs))
  )
    return {
      lines: [
        {
          text: 'rm: how dare you. (jk nothing happened, this is read-only)',
          tone: 'success',
        },
      ],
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

  if (!commands.includes(command) && command !== 'vi')
    return {
      lines: [
        {
          text: `${command}: command not found. Type "help" for available commands.`,
          tone: 'error',
        },
      ],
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
      return { lines: treeLines(node, path === '.' ? displayPath(cwd) : path) }
    }
    case 'whoami':
      return { lines: [{ text: 'sathya' }] }
    case 'set':
      if (args.length === 1 && args[0] === '-o')
        return {
          lines: [
            {
              text: `${'emacs'.padEnd(10)}${inputMode === 'emacs' ? 'on' : 'off'}`,
            },
            {
              text: `${'vi'.padEnd(10)}${inputMode === 'vi' ? 'on' : 'off'}`,
            },
          ],
        }
      if (
        args.length === 2 &&
        args[0] === '-o' &&
        (args[1] === 'vi' || args[1] === 'emacs')
      )
        return { inputMode: args[1] }
      if (args.length === 2 && args[0] === '+o' && args[1] === 'vi')
        return { inputMode: 'emacs' }
      return {
        lines: [{ text: 'set: usage: set -o <vi|emacs>', tone: 'error' }],
      }
    case 'which':
      if (!args.length)
        return {
          lines: [{ text: 'which: missing command operand', tone: 'error' }],
        }
      return {
        lines: args.map((entry) =>
          commands.includes(entry) ||
          ['casino', 'vi', 'rm', 'rmdir', 'chmod', 'sudo'].includes(entry)
            ? { text: `${entry}: console built-in`, tone: 'success' }
            : { text: `${entry} not found`, tone: 'error' },
        ),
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
          lines: [{ text: 'random: usage: random <min> <max>', tone: 'error' }],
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
      return {
        lines: [{ text: `Opening ${target.href}`, tone: 'blue' }],
        navigation: target,
      }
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
    case 'vim':
    case 'vi': {
      if (args.length !== 1)
        return {
          lines: [
            { text: `${command}: usage: ${command} <file>`, tone: 'error' },
          ],
        }
      const path = normalizePath(args[0], cwd)
      const node = resolveNode(filesystem, path)
      if (!node)
        return {
          lines: [
            {
              text: `${command}: ${args[0]}: No such file or directory`,
              tone: 'error',
            },
          ],
        }
      if (node.type === 'directory')
        return {
          lines: [
            { text: `${command}: ${args[0]}: Is a directory`, tone: 'error' },
          ],
        }
      return { vim: { path, content: node.content } }
    }
    case 'exit':
      return { navigation: { href: '/', external: false, client: true } }
  }

  return {}
}
