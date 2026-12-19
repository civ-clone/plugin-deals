// Tests the table's window in a web-renderer checkout with the packages in it, and checks their types there, as the page's
//  packages aren't on npm for this repository to have:
//
//   node integration/window.js <web-renderer>
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const webRenderer = path.resolve(process.argv[2]),
  suite = path.join(webRenderer, 'tests/ui/dealsWindow.ts'),
  run = (...args) =>
    execFileSync(process.execPath, args, {
      cwd: webRenderer,
      stdio: ['ignore', 'inherit', 'inherit'],
    });

require('./install')(webRenderer);
fs.copyFileSync(path.join(__dirname, 'window.test.ts'), suite);

try {
  run('tools/run-suite.js', 'ui', 'dealsWindow');
} finally {
  fs.unlinkSync(suite);
}

// Lists the checkout makes as it's built, which its types need.
execFileSync('npm', ['run', 'build:generate-translations-ts'], {
  cwd: webRenderer,
  stdio: ['ignore', 'ignore', 'inherit'],
});
run('buildPluginList.js');
run('node_modules/typescript/bin/tsc', '--build', 'tsconfig.json');
console.log('ok   types');
