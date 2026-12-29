---
name: fixing-package-security
description: Use when running pnpm audit, patching CVEs in dependencies, or after dependency updates — verifies every fix empirically, prunes stale pnpm overrides that updated parents already satisfy, and prunes spent release-cooldown waivers
---

# Fixing Package Security (pnpm)

Three jobs, done together: patch what `pnpm audit` reports, drop `overrides` that updated parents no longer need, and drop spent `minimumReleaseAgeExclude` entries.

**Test, don't reason.** Whether an override is needed depends on the parents' ranges and on the registry today, so semver math and a clean audit with the override in place both prove nothing. Remove it, re-resolve, re-audit.

## 1. Audit

```bash
pnpm audit --json | jq '.metadata.vulnerabilities, [.advisories[] | {id, title, module: .module_name, severity, vulnerable_versions, patched_versions, paths: [.findings[].paths[]]}]'
```

CI fails only on high-severity production findings (`pnpm deps:audit`). This command also covers dev dependencies and lower severities.

## 2. Patch a finding

In order of preference:

1. Bump the direct dependency, so the patched version arrives without an override.
2. Bump the closest parent that still pins the vulnerable version.
3. Add an override. Scope it to the vulnerable major or range when only that is affected (`effect@3: ^3.22.1`). Above it, note the advisory IDs and when to drop it.

A caret override takes the newest version that is past the release cooldown. If only a fresh one satisfies the range, the install fails and the fix needs a waiver (step 4).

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

## 4. Cooldown waivers

pnpm refuses releases younger than 7 days or published with weaker provenance than before. Waive that only for a security fix that can't wait, in `minimumReleaseAgeExclude` or `trustPolicyExclude`: an exact version, never a bare name or a glob, which switches the protection off for good. Note above it why, and when to drop it.

Drop an entry once its version has left the lockfile. One in `minimumReleaseAgeExclude` is also spent when the version is more than 7 days old (`curl -s https://registry.npmjs.org/<pkg> | jq -r '.time["<version>"]'`).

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
