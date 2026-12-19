// Plays games in a web-renderer checkout with the packages in it, and checks what must hold in all of them:
//
//   node integration/run.js <web-renderer> [set …]
//
// DEALS_SEEDS (how many games each way), DEALS_JOBS (how many at once) and DEALS_TURNS change how much is played.
const { execFile } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const [webRenderer, ...sets] = process.argv.slice(2),
  SEEDS = Number(process.env.DEALS_SEEDS ?? 3),
  JOBS = Number(process.env.DEALS_JOBS ?? 2),
  directory = fs.mkdtempSync(path.join(os.tmpdir(), 'deals-')),
  bundle = path.join(directory, 'play.js'),
  problems = [];

const check = (what, holds, detail = '') => {
    console.log(
      `${holds ? 'ok  ' : 'FAIL'} ${what}${holds ? '' : ` ${detail}`}`
    );

    if (!holds) {
      problems.push(what);
    }
  },
  play = (scenario, file, env) =>
    new Promise((resolve) =>
      execFile(
        process.execPath,
        [bundle, scenario, file],
        { env: { ...process.env, ...env }, maxBuffer: 1e9 },
        (error, stdout) => {
          try {
            resolve(JSON.parse(stdout.trim().split('\n').pop()));
          } catch (e) {
            resolve({ error: String(error ?? e).slice(0, 400) });
          }
        }
      )
    ),
  // Runs `jobs`, `JOBS` at a time, and gives their results in order.
  all = async (jobs) => {
    const results = [],
      waiting = jobs.map((job, index) => [job, index]);

    await Promise.all(
      Array.from({ length: JOBS }, async () => {
        for (let next = waiting.shift(); next; next = waiting.shift()) {
          results[next[1]] = await next[0]();
        }
      })
    );

    return results;
  },
  sum = (values) => values.reduce((total, value) => total + value, 0),
  advancesIn = (game) =>
    game.end ? sum(game.end.map(({ advances }) => advances)) : 0;

(async () => {
  await require('./build')(path.resolve(webRenderer), bundle);

  for (const set of sets.length > 0 ? sets : ['civ2']) {
    const seeds = Array.from({ length: SEEDS }, (_, index) => index + 1),
      games = await all(
        seeds.flatMap((seed) =>
          ['plain', 'ticked', 'silent'].map((scenario) => async () => {
            const file = path.join(
                directory,
                `${set}-${scenario}-${seed}.json`
              ),
              env = { DEALS_SET: set, DEALS_SEED: String(seed) },
              game = await play(scenario, file, env);

            return {
              ...game,
              seed,
              ...(scenario === 'ticked' &&
              !game.error &&
              !game.stalled &&
              !game.over
                ? { loaded: await play('load', file, env) }
                : {}),
            };
          })
        )
      ),
      plain = games.filter(({ scenario }) => scenario === 'plain'),
      ticked = games.filter(({ scenario }) => scenario === 'ticked'),
      silent = games.filter(({ scenario }) => scenario === 'silent');

    games.forEach((game, index) => {
      const name = `${set} seed ${game.seed} ${
        ['plain', 'ticked', 'silent'][index % 3]
      }`;

      check(
        `${name}: plays to the end with nothing going wrong`,
        !game.error &&
          game.stalled === undefined &&
          game.errors.length === 0 &&
          game.failed.length === 0,
        JSON.stringify([
          game.error,
          game.stalled,
          game.errors,
          game.failed,
          game.sent,
        ])
      );
    });
    plain.forEach(({ seed, mentionsInSave }) =>
      check(
        `${set} seed ${seed}: a save without it doesn't mention it`,
        mentionsInSave === 0,
        mentionsInSave
      )
    );
    // With it ticked and nobody trading, nothing may be different: its rules are all in the talks, unasked for.
    silent.forEach((game, index) => {
      const played = ({ end, history, over, turn }) =>
        JSON.stringify({ end, history, over, turn }, (key, value) =>
          ['agreements', 'broken'].includes(key) ? undefined : value
        );

      check(
        `${set} seed ${game.seed}: goes the same with it ticked and nothing traded`,
        game.end !== undefined && played(game) === played(plain[index] ?? {})
      );
    });
    ticked.forEach(({ atSave, loaded, over, seed }) => {
      // Nothing carries on from a game that was won before the save.
      if (over) {
        console.log(`     ${set} seed ${seed}: over, so not loaded again`);

        return;
      }

      check(
        `${set} seed ${seed}: loads as it was saved`,
        JSON.stringify(loaded?.atLoad) === JSON.stringify(atSave),
        JSON.stringify([loaded?.loadFailed, loaded?.atLoad, atSave])
      );
      check(
        `${set} seed ${seed}: plays on once loaded`,
        loaded !== undefined &&
          !loaded.error &&
          loaded.stalled === undefined &&
          loaded.errors?.length === 0,
        JSON.stringify([loaded?.error, loaded?.stalled, loaded?.errors])
      );
    });

    // What a computer player says would make a deal work must be agreed to when it is put, and cost nothing to hear.
    const asked = await all(
      seeds.flatMap((seed) =>
        [
          { DEALS_PURSE: '40' },
          { DEALS_PURSE: '1000', DEALS_EMBASSY: '0' },
        ].map((more) => async () => ({
          seed,
          ...(await play('ask', path.join(directory, 'asked.json'), {
            DEALS_SET: set,
            DEALS_SEED: String(seed),
            ...more,
          })),
        }))
      )
    );

    asked.forEach(({ broken, error, errors, nobody, said, seed, stalled }) => {
      if (nobody) {
        console.log(`     ${set} seed ${seed}: over, so nobody to ask`);

        return;
      }

      check(
        `${set} seed ${seed}: what would make a deal work does`,
        !error &&
          stalled === undefined &&
          errors.length === 0 &&
          broken.length === 0,
        JSON.stringify([error, stalled, errors, broken?.slice(0, 3)])
      );
      console.log(`     asked: ${JSON.stringify(said)}`);
    });

    ticked.forEach(({ ended, looked, seed, seconds, trades, turn }, index) =>
      console.log(
        `     seed ${seed}, ${turn} turns: ${JSON.stringify(
          trades
        )}; agreements ended ${JSON.stringify(ended)}; advances ${advancesIn(
          plain[index] ?? {}
        )} without, ${advancesIn(ticked[index])} with; ${
          plain[index]?.seconds
        }s, ${seconds}s`
      )
    );
    console.log(
      `     ${set} advances in all: ${sum(
        plain.map(advancesIn)
      )} without, ${sum(ticked.map(advancesIn))} with`
    );
  }

  console.log(
    problems.length === 0 ? 'All hold.' : `${problems.length} FAILED`
  );
  process.exit(problems.length === 0 ? 0 : 1);
})();
