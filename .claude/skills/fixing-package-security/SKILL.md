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

Pull requests fail only on high-severity production findings (`pnpm deps:audit`), the weekly audit on high-severity dev ones too. This command also covers dev dependencies and lower severities.

## 2. Patch a finding

In order of preference:

1. Bump the direct dependency, so the patched version arrives without an override.
2. Bump the closest parent that still pins the vulnerable version.
3. Add an override. Scope it to the vulnerable major or range when only that is affected (`effect@3: ^3.22.1`). Above it, note the advisory IDs and when to drop it.

A caret override takes the newest version that is past the release cooldown. If only a fresh one satisfies the range, the install fails and the fix needs a waiver (step 4).

## 3. Re-test the existing overrides

Remove all of them at once and re-add only what the audit names. Don't pick candidates by reading ranges first: every override looks load-bearing that way, and nothing gets tested.

```bash
TRY="$(mktemp -d)"
cp package.json pnpm-lock.yaml pnpm-workspace.yaml "$TRY/"
echo "testing in $TRY"

# Delete the whole `overrides:` block from the copy of pnpm-workspace.yaml, then:
pnpm --dir "$TRY" install --lockfile-only --ignore-scripts
pnpm --dir "$TRY" audit --json | jq '.metadata.vulnerabilities, [.advisories[] | {id, title, module: .module_name, severity, vulnerable_versions}]'
```

In a new shell `$TRY` is empty, so use the printed path: in the repository itself the overrides still apply and the audit is always clean.

Keep an override when the audit names its package, or better, bump the parent that pins the old version. Drop the rest, also when an older version resolves without them: deduplication is a separate decision, not a security one.

Edit `pnpm-workspace.yaml` in the repository to match and run `pnpm install`.

## 4. Cooldown waivers

pnpm refuses releases younger than 7 days or published with weaker provenance than before. Waive that only for a security fix that can't wait, in `minimumReleaseAgeExclude` or `trustPolicyExclude`: an exact version, never a bare name or a glob, which switches the protection off for good. Note above it why, and when to drop it.

Drop an entry once its version has left the lockfile. One in `minimumReleaseAgeExclude` is also spent when the version is more than 7 days old (`curl -s https://registry.npmjs.org/<pkg> | jq -r '.time["<version>"]'`).

## 5. Finish

```bash
pnpm install
pnpm audit
pnpm verify:full
```

Report any finding that is left, with the reason. A clean audit doesn't show that the project still builds, so `verify:full` has to pass too.

When you remove an override, add a one-line commit body saying what made it unnecessary: its comment goes with it, so the diff can't show that.
