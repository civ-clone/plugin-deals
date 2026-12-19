// Bundles `play.ts` against a web-renderer checkout that has the packages (`install.js`), to the file given.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

module.exports = async (webRenderer, outfile) => {
  const driver = path.join(
    webRenderer,
    'node_modules/@civ-clone/deals/.integration/play.ts'
  );

  require('./install')(webRenderer);
  execFileSync(process.execPath, ['buildPluginList.js'], {
    cwd: webRenderer,
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  fs.mkdirSync(path.dirname(driver), { recursive: true });
  fs.copyFileSync(path.join(__dirname, 'play.ts'), driver);
  await require(path.join(webRenderer, 'node_modules/esbuild')).build({
    entryPoints: [driver],
    bundle: true,
    keepNames: true,
    platform: 'node',
    format: 'cjs',
    target: 'node18',
    outfile,
    logLevel: 'error',
    alias: { 'web-renderer': webRenderer },
  });
};

if (require.main === module) {
  module.exports(path.resolve(process.argv[2]), path.resolve(process.argv[3]));
}
