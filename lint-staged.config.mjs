// Checks only: nothing here rewrites files.
const checkPackage = folder => () => [
  `pnpm --dir ${folder} typecheck`,
  `pnpm --dir ${folder} lint`,
  `pnpm --dir ${folder} test`,
];

export default {
  '*': 'prettier --ignore-unknown --check',
  'server/**/*.{ts,json}': checkPackage('server'),
  'client/**/*.{ts,tsx,json}': checkPackage('client'),
};
