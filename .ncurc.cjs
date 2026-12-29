/** @type {import('npm-check-updates').RunOptions} */
module.exports = {
  cooldown: 7,
  // Prisma 8 is a different product and @prisma/client has no 8.x: https://www.npmjs.com/package/@prisma/client?activeTab=versions
  target: (name) =>
    name === 'prisma' || name.startsWith('@prisma/') ? 'minor' : 'latest',
};
