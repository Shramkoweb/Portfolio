// PreToolUse hook for Bash: refuses commands that destroy work or write to a
// database by accident, and says what to do instead. Patterns in settings.json
// cannot tell a commit message that mentions `--force` from a forced push, and
// cannot explain. The patterns that remain there are a fallback: they still
// apply when this script cannot run. A guard against slips, not a security
// boundary.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HEREDOC =
  /<<-?\s*(['"]?)([\w-]+)\1([^\n]*)\n(?:[\s\S]*?\n)??[ \t]*\2(?=\n|$)/g;
const WORD = String.raw`(?:\\.|'[^']*'|"(?:\\.|[^"\\])*"|[^\s;&|()<>'"\\${'`'}])+`;
// In order: line continuation, comment, redirection (its target is not an
// argument), word, operator.
const TOKEN = new RegExp(
  String.raw`\\\n|(?<![^\s;&|(])#[^\n]*|\d?[<>]{1,3}\|?(?:&[\d-]+|[ \t]*${WORD})|(${WORD})|([;&|()\n${'`'}])`,
  'gs',
);
const QUOTED = /'([^']*)'|"((?:\\.|[^"\\])*)"|\\(.)/gs;

/** Splits a command line into simple commands, each a list of words. */
function parse(source) {
  const commands = [[]];
  const nested = [];
  // The body of a heredoc is data; the rest of its first line is not.
  for (const [, raw, operator] of source
    .replace(HEREDOC, '$3')
    .matchAll(TOKEN)) {
    if (operator) commands.push([]);
    if (!raw) continue;
    commands.at(-1).push(
      raw.replace(QUOTED, (_, single, double, escaped) => {
        if (double) {
          // Substitutions run inside double quotes, unless escaped.
          for (const [, dollar, tick] of double
            .replace(/\\./gs, '')
            .matchAll(/\$\(([^)]*)\)|`([^`]*)`/g)) {
            nested.push(...parse(dollar ?? tick));
          }
        }
        return single ?? double?.replace(/\\(["\\$`])/g, '$1') ?? escaped;
      }),
    );
  }
  return [...commands, ...nested];
}

const WRAPPERS = new Set(
  'command env exec nohup sudo time timeout xargs npx pnpm npm pnpx dlx exec run mise -- { ! if then else do while until'.split(
    ' ',
  ),
);
const ASSIGNMENT = /^\w+=/;

/** Drops what can stand before the program: assignments, runners, flags. */
function unwrap(words) {
  const start = words.findIndex(
    (word) =>
      !WRAPPERS.has(word) &&
      !ASSIGNMENT.test(word) &&
      // Flags, and the duration `timeout` takes.
      !/^(?:-|\d+[smh]?$)/.test(word),
  );
  if (start === -1) return null;
  return {
    env: words.slice(0, start).filter((word) => ASSIGNMENT.test(word)),
    program: words[start].split('/').at(-1),
    args: words.slice(start + 1),
  };
}

/** `-f` also matches inside a group such as `-fd`. */
function has(args, ...flags) {
  const end = args.indexOf('--');
  return (end === -1 ? args : args.slice(0, end)).some((arg) =>
    flags.some((flag) =>
      flag.startsWith('--')
        ? arg === flag || arg.startsWith(`${flag}=`)
        : /^-[A-Za-z]+$/.test(arg) && arg.includes(flag[1]),
    ),
  );
}

const WHOLE_TREE = /^(?:\.\/?|:\/?|\*|:\/\*)$/;
const KEEP =
  'Set work aside with a WIP commit instead; undo single files by name.';

function checkGit(all) {
  // Options before the subcommand: `git -C dir -c key=value push`.
  let index = 0;
  while (all[index]?.startsWith('-')) {
    index += /^-[Cc]$|^--(?:git-dir|work-tree)$/.test(all[index]) ? 2 : 1;
  }
  const [subcommand, ...args] = all.slice(index);
  const operands = args.filter((arg) => !arg.startsWith('-'));

  if (
    has(args, '--no-verify') ||
    // Letters after `m` in a group are the message.
    (subcommand === 'commit' &&
      args.some((arg) => /^-[a-lo-zA-Z]*n/.test(arg))) ||
    all.slice(0, index).some((arg) => /^core\.hookspath=/i.test(arg))
  ) {
    return 'The git hooks are the checks this repo relies on. Fix what they report.';
  }
  switch (subcommand) {
    case 'push':
      if (
        has(args, '--force', '-f', '--mirror') ||
        operands.some((ref) => ref.startsWith('+'))
      ) {
        return 'A forced push can drop commits you have not seen. On your own branch use `--force-with-lease`; never rewrite main.';
      }
      if (
        has(args, '--force-with-lease') &&
        operands.some((ref) => /(?:^|[:/])main$/.test(ref))
      ) {
        return 'Never rewrite main.';
      }
      break;
    case 'reset':
      if (has(args, '--hard'))
        return `\`git reset --hard\` discards uncommitted work. ${KEEP}`;
      break;
    case 'clean':
      if (!has(args, '-n', '--dry-run'))
        return '`git clean` deletes untracked files for good. List them with `git clean -n` and remove the ones you made by name.';
      break;
    case 'restore':
      if (has(args, '--staged', '-S') && !has(args, '--worktree', '-W')) break;
      if (operands.some((path) => WHOLE_TREE.test(path)))
        return `This discards every uncommitted change. ${KEEP}`;
      break;
    case 'checkout':
    case 'switch':
      if (
        has(args, '--force', '-f', '--discard-changes') ||
        (subcommand === 'checkout' &&
          operands.some((path) => WHOLE_TREE.test(path)))
      )
        return `This discards every uncommitted change. ${KEEP}`;
      break;
    case 'stash': {
      // After `--` come paths: `git stash -- file` is an unnamed push.
      const end = args.indexOf('--');
      const [action = 'push', entry] = (
        end === -1 ? args : args.slice(0, end)
      ).filter((arg) => !arg.startsWith('-'));
      const unnamed =
        (/^(?:push|save)$/.test(action) &&
          !has(args, '-m', '--message') &&
          !(action === 'save' && entry)) ||
        (/^(?:pop|drop)$/.test(action) && !entry) ||
        action === 'clear';
      if (unnamed)
        return 'All worktrees share one stash, so this can take or delete an entry another session made. Use a WIP commit, or `git stash push -m <name>` and `git stash apply <sha>`.';
    }
  }
}

function isLocalDatabase(env) {
  const url = env.findLast((word) => word.startsWith('DATABASE_URL='));
  try {
    return /^(?:localhost|127\.0\.0\.1|\[::1\])$/.test(
      new URL(url.slice('DATABASE_URL='.length)).hostname,
    );
  } catch {
    return false;
  }
}

function checkPrisma(args, env) {
  const [group, action] = args.filter((arg) => !arg.startsWith('-'));
  const writes =
    (group === 'migrate' && /^(?:deploy|dev|reset|resolve)$/.test(action)) ||
    (group === 'db' && /^(?:push|execute|seed)$/.test(action));
  if (writes && !isLocalDatabase(env)) {
    return `\`prisma ${group} ${action}\` writes to whatever DATABASE_URL points at, which can be production. Name a local database in the command: \`DATABASE_URL=postgres://…@localhost/… pnpm exec prisma ${group} ${action}\`. \`pnpm test:db\` checks migrations in a throwaway container.`;
  }
}

/** The reason to refuse `command`, or undefined. */
export function refusal(command) {
  for (const words of parse(command)) {
    const simple = unwrap(words);
    if (!simple) continue;
    const { env, program, args } = simple;
    let reason;
    if (program === 'git') reason = checkGit(args);
    else if (program === 'prisma') reason = checkPrisma(args, env);
    else if (/^(?:playwright|test:visual:native)$/.test(program)) {
      if (has(args, '--update-snapshots', '-u') && !has(args, '--list'))
        reason =
          'Baselines only match the fonts of the pinned Linux image. Run `pnpm test:visual:update <file>` (Docker).';
    } else if (/^(?:ba|z|da)?sh$/.test(program) && has(args, '-c')) {
      reason = refusal(args.find((arg) => !arg.startsWith('-')) ?? '');
    } else if (program === 'eval') reason = refusal(args.join(' '));
    if (reason) return reason;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { tool_input: input } = JSON.parse(readFileSync(0, 'utf8'));
  const reason = refusal(input.command);
  if (reason) {
    console.log(
      JSON.stringify({
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          permissionDecision: 'deny',
          permissionDecisionReason: reason,
        },
      }),
    );
  }
}
