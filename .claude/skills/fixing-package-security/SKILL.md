---
name: fixing-package-security
description: Use when running pnpm audit, patching CVEs in dependencies, or after dependency updates — verifies every fix empirically, prunes stale pnpm overrides that updated parents already satisfy, and prunes spent release-cooldown waivers
---

# Fixing Package Security (pnpm)

Three jobs, done together: patch what `pnpm audit` reports, drop `overrides` that updated parents no longer need, and drop spent `minimumReleaseAgeExclude` entries.

**Test, don't reason.** Whether an override is needed depends on the parents' ranges and on the registry today, so semver math and a clean audit with the override in place both prove nothing. Remove it, re-resolve, re-audit.

`overrides`, `allowBuilds` and `minimumReleaseAgeExclude` live in `pnpm-workspace.yaml`. pnpm ignores a `pnpm` field in `package.json`.

## 1. Audit

```bash
pnpm audit --json | jq '.metadata.vulnerabilities, [.advisories[] | {id, title, module: .module_name, severity, vulnerable_versions, patched_versions, paths: [.findings[].paths[]]}]'
```

CI fails only on high-severity production findings (`pnpm deps:audit`). This command also covers dev dependencies and lower severities.

## 2. Patch a finding

In order of preference:

1. Bump the direct dependency, so the patched version arrives without an override.
2. Bump the closest parent that still pins the vulnerable version.
3. Add an override. Scope it to the vulnerable major or range when only that is affected (`effect@3: ^3.22.1`).

Put a comment above each override, in the style already in the file: advisory ID, severity and vulnerability class, the parent that pins the bad version, and a drop condition (`# Drop when satori pins fflate >=0.7.5 on its own`). Take the class from the current audit output, not from an older comment. The next pass relies on this comment.

A caret override takes the newest version that is past the release cooldown. If only a fresh one satisfies the range, pnpm takes it and adds a waiver by itself (step 4).

## 3. Re-test the existing overrides

Remove all of them at once and re-add only what the audit names. Don't pick candidates by reading ranges first: every override looks load-bearing that way, and nothing gets tested.

```bash
BAK="$(mktemp -d)"
cp pnpm-workspace.yaml pnpm-lock.yaml "$BAK/"
echo "backups in $BAK"

# Delete the whole `overrides:` block from pnpm-workspace.yaml, then:
pnpm install --lockfile-only
grep -E "^  '?<pkg>@" pnpm-lock.yaml | sort -u
pnpm audit --json | jq '.metadata.vulnerabilities, [.advisories[] | {id, title, module: .module_name, severity, vulnerable_versions}]'

# Restore whatever the result: the re-resolve rewrote the lockfile.
cp "$BAK/pnpm-workspace.yaml" "$BAK/pnpm-lock.yaml" .
```

In a new shell `$BAK` is empty, so use the printed path.

Keep the `'?` in the grep. The lockfile quotes scoped names (`'@types/node@26.6.1':`), so without it a scoped package matches nothing and looks as if it is no longer resolved.

| Without the override                             | Verdict                                                           |
| ------------------------------------------------ | ----------------------------------------------------------------- |
| Audit names the package                          | Keep it                                                           |
| Several versions resolve, one of them vulnerable | Keep it, or better, bump the parent that pins the old one         |
| Audit is clean, same or newer version            | Drop it                                                           |
| Audit is clean, older version                    | Drop it. Deduplication is a separate decision, not a security one |

Edit `pnpm-workspace.yaml` to match the verdicts, then run `pnpm install`.

## 4. Prune cooldown waivers

pnpm 11+ has a one-day release cooldown (`minimumReleaseAge`, 1440 minutes by default) against compromised releases, which are usually caught within hours. This repo doesn't set it explicitly, so it doesn't block an exact pin: `pnpm install` exits 0, installs the fresh version and adds it to `minimumReleaseAgeExclude` itself. After every install, check `git diff pnpm-workspace.yaml` for entries you didn't write.

- **Prefer waiting.** For a routine bump, go back to the previous version until the window has passed instead of keeping the entry. `curl -s https://registry.npmjs.org/<pkg> | jq -r '.time["<version>"]'` prints the publish time.
- **Name exact versions only** (`'@types/node@26.6.1'`). They go inert once the pin moves on. A bare name or a glob (`'@types/*'`) switches the protection off for good.
- **Note the publish time** in a comment next to the entry.

An entry is spent when its version has left the lockfile or is more than a day old. Find the ones that left:

```bash
pnpm config get minimumReleaseAgeExclude --json | jq -r '.[]' \
  | while read -r e; do
      if grep -qF -e "  '$e':" -e "  $e:" pnpm-lock.yaml; then
        echo "LIVE   $e"
      else
        echo "STALE  $e"
      fi
    done
```

It reads the list through pnpm because pnpm writes its own entries inline (`[ '…' ]`), and it matches the whole lockfile key on purpose: as a substring, `postcss@8.5.3` would match `postcss@8.5.34` and a dead entry would look live. Check the publish time of the `LIVE` ones.

Pruning must not change resolution. Compare with a copy taken just before it, because git's version of the lockfile predates step 3:

```bash
PRE="$(mktemp)"; cp pnpm-lock.yaml "$PRE"; echo "copy in $PRE"
# drop the spent entries, then:
pnpm install --lockfile-only
diff -q "$PRE" pnpm-lock.yaml
```

## 5. Finish

```bash
pnpm install
pnpm audit
pnpm verify:full
```

Report any finding that is left, with the reason. A clean audit doesn't show that the project still builds, so `verify:full` has to pass too.

Commit as [AGENTS.md](../../../AGENTS.md) says, for example `fix: patch <pkg> advisory`, `chore: drop stale pnpm overrides` or `chore: prune spent cooldown waivers`. When you remove an override, add a one-line body saying what made it unnecessary: its comment goes with it, so the diff can't show that.
