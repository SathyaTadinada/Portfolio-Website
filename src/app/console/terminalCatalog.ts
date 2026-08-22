export type Tone =
  | 'default'
  | 'muted'
  | 'blue'
  | 'error'
  | 'success'
  | 'command'

export type OutputLine = {
  id: number
  text: string
  tone?: Tone
}

export type ParsedCommand = { args: string[] } | { error: string }
export type ShellInputMode = 'emacs' | 'vi'

export type CommandResult = {
  lines?: Array<{ text: string; tone?: Tone }>
  cwd?: string
  clear?: boolean
  casinoBalance?: number
  vim?: { path: string; content: string }
  navigation?: { href: string; external: boolean; client?: boolean }
  inputMode?: ShellInputMode
}

export const HOME = '/home/sathya'
export const MAX_SCROLLBACK = 500
export const STARTING_CREDITS = 100
export const RED_ROULETTE_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
])

export const commands = [
  'help',
  'man',
  'pwd',
  'ls',
  'cd',
  'cat',
  'grep',
  'find',
  'head',
  'tail',
  'tree',
  'which',
  'set',
  'whoami',
  'echo',
  'flip',
  'roll',
  'random',
  'date',
  'history',
  'clear',
  'open',
  'fastfetch',
  'vim',
  'exit',
]

export const commandHelp: Record<string, string[]> = {
  help: [
    'help [command]',
    'List commands or show detailed help for one command.',
  ],
  man: ['man <command>', 'Show detailed help for a command.'],
  pwd: ['pwd', 'Print the current directory.'],
  ls: ['ls [-a] [-l] [path]', 'List entries in a virtual directory.'],
  cd: ['cd [path]', 'Change directory. No path returns to ~.'],
  rm: [
    'rm [-r] [-f] <path...>',
    'Validate a removal request against the read-only virtual filesystem.',
  ],
  rmdir: [
    'rmdir <directory...>',
    'Validate a directory removal request against the read-only virtual filesystem.',
  ],
  cat: ['cat <file...>', 'Print one or more plain-text virtual files.'],
  grep: [
    'grep [-i] <text> <file...>',
    'Print lines containing text. Use -i for a case-insensitive search.',
  ],
  find: ['find [path]', 'Recursively list entries below a virtual path.'],
  head: ['head [-n count] <file...>', 'Print the first lines of files.'],
  tail: ['tail [-n count] <file...>', 'Print the last lines of files.'],
  tree: ['tree [path]', 'Display a virtual directory hierarchy.'],
  which: ['which <command...>', 'Identify supported console built-ins.'],
  set: [
    'set -o <vi|emacs>',
    'Select Vi or Emacs-style command-line editing for this visit.',
    'Vi mode: Escape enters [N]; i/a/I/A insert; h/l/w/b/e move; j/k browse history.',
    'Use x/X/D/C/s/r to edit, u to undo, and p/P to paste deleted text.',
  ],
  whoami: ['whoami', 'Print the current virtual user.'],
  echo: ['echo [text]', 'Print parsed arguments separated by spaces.'],
  flip: ['flip', 'Flip a coin without placing a wager.'],
  roll: [
    'roll [NdN]',
    'Roll dice without placing a wager. Defaults to one twenty-sided die.',
  ],
  random: [
    'random <min> <max>',
    'Pick a random integer in an inclusive range.',
  ],
  date: ['date', 'Print your local date and time.'],
  history: ['history', 'Show commands entered during this visit.'],
  clear: ['clear', 'Clear scrollback without clearing command history.'],
  open: [
    'open <target>',
    'Open an allowlisted route or link: home, about, projects, blog, contact, website, github, linkedin, x, twitter, instagram, mastodon, email, or resume-pdf.',
  ],
  fastfetch: ['fastfetch', 'Display a small portfolio system profile.'],
  vim: [
    'vim <file>',
    'Open a virtual text file in a read-only Vim viewer.',
    'Inside Vim, press ? to see navigation and search controls.',
  ],
  vi: ['vi <file>', 'Alias for vim.'],
  exit: ['exit', 'Return to the portfolio home page.'],
  casino: [
    'casino [balance|bet <credits> coin <heads|tails>|bet <credits> roulette <red|black|green|0-36>|reset]',
    'Play with session-only fictional credits. Refreshing or leaving resets the balance.',
    'Coin and red/black bets pay 1:1; green and number bets pay 35:1.',
  ],
}
