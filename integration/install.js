// Copies `packages/*` into a web-renderer checkout's `node_modules/@civ-clone`, as real directories, so that their
//  imports resolve from the checkout and the game has one copy of each engine package.
const fs = require('fs');
const path = require('path');

const versionOf = (directory) =>
    JSON.parse(fs.readFileSync(path.join(directory, 'package.json'), 'utf8'))
      .version,
  // Whether release `version` came before `other`.
  isOlder = (version, other) =>
    version.localeCompare(other, 'en', { numeric: true }) < 0,
  // Whether `webRenderer` has an older release of anything the package at `source` needs. Newer ones put in by hand wouldn't
  //  do, as the checkout's own packages would go on using their copies of the old.
  needsNewer = (webRenderer, source) =>
    Object.entries(
      JSON.parse(fs.readFileSync(path.join(source, 'package.json'), 'utf8'))
        .peerDependencies ?? {}
    ).some(([name, range]) => {
      const installed = path.join(webRenderer, 'node_modules', name);

      return (
        range.startsWith('^') &&
        fs.existsSync(installed) &&
        isOlder(versionOf(installed), range.slice(1))
      );
    }),
  // Puts `source` at `name`. A link is a release the checkout installed: the link alone is taken out, never what it
  //  points at.
  put = (webRenderer, name, source, leaveOut = []) => {
    const target = path.join(webRenderer, 'node_modules/@civ-clone', name);

    if (fs.lstatSync(target, { throwIfNoEntry: false })?.isSymbolicLink()) {
      fs.unlinkSync(target);
    }

    fs.cpSync(source, target, {
      recursive: true,
      filter: (file) =>
        !['node_modules', '.git', ...leaveOut].includes(path.basename(file)),
    });
  };

// A web-renderer that has yet to offer these with Civilization III says they conflict with it, and won't build with glue
//  that nothing could ever load. This takes that out of its package.json.
const offer = (webRenderer) => {
  const file = path.join(webRenderer, 'package.json'),
    host = JSON.parse(fs.readFileSync(file, 'utf8')),
    conflicts = host['civ-clone']?.conflicts ?? {},
    held = conflicts['@civ-clone/civ3'] ?? [];

  if (held.includes('@civ-clone/deals')) {
    conflicts['@civ-clone/civ3'] = held.filter(
      (name) => name !== '@civ-clone/deals'
    );
    fs.writeFileSync(file, `${JSON.stringify(host, null, 2)}\n`);
  }
};

// `DEALS_WITH`: other plugins' repositories to play with, comma separated, whose `packages/*` are copied in too.
module.exports = (webRenderer) => {
  // Puts the package at `source` in, if the checkout hasn't one as new, and whatever it depends on that isn't there
  //  (Civilization III's are this repository's).
  const bring = (name, source) => {
    const target = path.join(webRenderer, 'node_modules/@civ-clone', name);

    if (
      name !== 'civ3' &&
      fs.existsSync(target) &&
      fs.lstatSync(target).isSymbolicLink() &&
      !isOlder(versionOf(target), versionOf(source))
    ) {
      return;
    }

    put(webRenderer, name, source, ['tests']);

    const { dependencies = {}, peerDependencies = {} } = JSON.parse(
      fs.readFileSync(path.join(source, 'package.json'), 'utf8')
    );

    Object.keys({ ...dependencies, ...peerDependencies })
      .filter((dependency) => dependency.startsWith('@civ-clone/'))
      .map((dependency) => dependency.split('/')[1])
      .filter(
        (dependency) =>
          !fs.existsSync(
            path.join(webRenderer, 'node_modules/@civ-clone', dependency)
          )
      )
      .forEach((dependency) =>
        bring(dependency, fs.realpathSync(path.join(source, '..', dependency)))
      );
  };

  offer(webRenderer);

  // The engine packages a web-renderer hasn't got yet, or has an older release of, as this repository installed them.
  //  Civilization III has no releases to tell apart, and what's here goes with its latest rules, so it's this one, unless
  //  those need newer releases than the checkout has: then it plays with its own.
  [
    'civ3',
    'civ2-diplomacy',
    'core-agreement',
    'base-agreement-ends-at-war',
    'base-deal-term-city',
    'base-deal-term-contact',
    'base-deal-term-embassy',
    'base-deal-term-gold-each-turn',
    'base-deal-term-joint-research',
    'base-deal-term-against',
    'base-deal-term-alliance-against',
    'base-deal-term-embargo',
    'base-deal-term-mutual-protection',
    'base-deal-term-resource',
    'base-deal-term-right-of-passage',
    ...(process.env.DEALS_ENGINE ?? '').split(',').filter(Boolean),
  ].forEach((name) => {
    const source = fs.realpathSync(
      path.resolve(__dirname, '../node_modules/@civ-clone', name)
    );

    if (name !== 'civ3' || !needsNewer(webRenderer, source)) {
      bring(name, source);
    }
  });

  [
    path.resolve(__dirname, '..'),
    ...(process.env.DEALS_WITH ?? '').split(',').filter(Boolean),
  ].forEach((repository) => {
    const packages = path.join(repository, 'packages');

    fs.readdirSync(packages).forEach((name) =>
      put(webRenderer, name, path.join(packages, name), ['tests'])
    );
  });
};

if (require.main === module) {
  module.exports(path.resolve(process.argv[2]));
}
