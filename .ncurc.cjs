/** @type {import('npm-check-updates').RunOptions} */
module.exports = {
  // Days. Matches minimumReleaseAge in pnpm-workspace.yaml.
  cooldown: 7,
  // Prisma 8 is a different product, with its own schema format, CLI and query
  // API, and @prisma/client has no 8.x: moving to it is a migration, not a bump.
  target: (name) =>
    name === 'prisma' || name.startsWith('@prisma/') ? 'minor' : 'latest',
};
