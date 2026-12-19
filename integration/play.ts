// One game, as a worker plays it, for `run.js`, through the worker's own receivers as the page drives them. Each is a
//  process of its own, as plugins can't be unloaded.
//
//   plain|ticked <file>  play with the add-on unticked or ticked, and save to <file>
//   silent <file>        as ticked, with no trading: the game must go as it does unticked
//   load <file>          load <file> and play on
//
// DEALS_SET, DEALS_ADDONS (besides this one, comma separated), DEALS_TURNS, DEALS_SEED and DEALS_SEATS say what is
//  played.
import { readFileSync, writeFileSync } from 'fs';
import Deal from '@civ-clone/core-deal/Deal';
import Game from '@civ-clone/ui-worker-client/Game';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import { agreements } from '@civ-clone/core-agreement/Agreement';
import { brokenAgreements } from '@civ-clone/core-agreement/BrokenAgreement';
import Effect from '@civ-clone/core-rule/Effect';
import MayTrade from '@civ-clone/deals/Rules/MayTrade';
import { defaultGame } from '@civ-clone/core-game/defaultGame';
import { instance as engine } from '@civ-clone/core-engine/Engine';
import isBarbarian from '@civ-clone/base-civilization-barbarian/isBarbarian';
import { dealBetween, mayTrade } from '@civ-clone/deals/trade';
import pluginSets from 'web-renderer/src/js/pluginSets';
import { pluginsFrom } from '@civ-clone/ui-worker-client/Plugins';
import { typeNameOf } from '@civ-clone/core-data-object/DataObject';

const [scenario, file] = process.argv.slice(2),
  env = process.env,
  TURNS = Number(env.DEALS_TURNS ?? 150),
  ticked = scenario !== 'plain',
  receivers = new Map<string, (data: any, meta?: any) => void>(),
  sent: { channel: string; data: any }[] = [],
  replies: number[] = [],
  trades: { [what: string]: number } = {},
  ended: { [reason: string]: number } = {},
  history: { [turn: number]: any } = {},
  errors: string[] = [],
  nameOf = (thing: any): string => typeNameOf(thing.constructor as never),
  turn = (): number => defaultGame.turn.value(),
  players = (): any[] =>
    defaultGame.players.entries().filter((player: any) => !isBarbarian(player)),
  state = (): any =>
    players().map((player) => ({
      advances: defaultGame.playerResearch.getByPlayer(player).complete()
        .length,
      cities: defaultGame.cities.getByPlayer(player).length,
      gold: defaultGame.playerTreasuries
        .getByPlayerAndType(player, Gold)
        .value(),
      units: defaultGame.units.getByPlayer(player).length,
      ...(ticked
        ? {
            agreements: defaultGame
              .extension(agreements)
              .getByPlayer(player)
              .map((agreement) => agreement.left(player))
              .sort(),
            broken: defaultGame.extension(brokenAgreements).brokenBy(player)
              .length,
          }
        : {}),
    })),
  report = (what: object): void => {
    process.stdout.write(`\n${JSON.stringify(what)}\n`);
    process.exit(0);
  },
  transport: any = {
    receive: (channel: string, handler: any) => {
      receivers.set(channel, handler);

      return () => {};
    },
    receiveOnce: () => () => {},
    reply: (_: string, data: any, id: number) => replies.push(id),
    request: () => new Promise(() => {}),
    send: (channel: string, data: any) => {
      if (
        ['workerError', 'loadFailed', 'requestFailed', 'saveGame'].includes(
          channel
        )
      ) {
        sent.push({ channel, data });

        if (channel === 'saveGame') {
          atSave = state();
        }
      }
    },
  },
  // A game that does nothing for this long is waiting for somebody.
  STALLED = 60_000,
  until = async (done: () => boolean): Promise<void> => {
    let at = turn(),
      since = Date.now();

    while (!done()) {
      if (turn() !== at) {
        at = turn();
        since = Date.now();
      } else if (Date.now() - since > STALLED) {
        report({ stalled: at, scenario, sent: sent.slice(-3) });
      }

      await new Promise((resolve) => setTimeout(resolve, 5));
    }
  };

let atSave: any = null,
  atLoad: any = null,
  over = false,
  last = -1,
  looked = 0;

console.warn = () => {};
console.error = (...what: unknown[]) => {
  errors.push(what.map((one) => String((one as any)?.stack ?? one)).join(' '));
};

engine.on('game:loaded', () => {
  atLoad = state();
});
engine.on('game:over', () => {
  over = true;
});
engine.on('deals:traded', (deal: Deal) => {
  const side = (player: any): string =>
      deal
        .terms(player)
        .map((term) => nameOf(term).replace('Term', ''))
        .sort()
        .join(' and '),
    what = `${side(deal.by())} for ${side(deal.other())}`;

  trades[what] = (trades[what] ?? 0) + 1;
});
engine.on('agreement:ended', (_: unknown, { reason }: { reason: string }) => {
  ended[reason] = (ended[reason] ?? 0) + 1;
});
engine.on('turn:start', () => {
  if (turn() !== last) {
    last = turn();

    if (last % 25 === 0) {
      history[last] = state();
    }
  }
});

new Game(transport, pluginsFrom(pluginSets as never));

(async () => {
  receivers.get('setOption')!({ name: 'automateLocalPlayer', value: true });

  const began = Date.now();
  let end = TURNS;

  if (scenario === 'load') {
    receivers.get('load')!({ data: readFileSync(file, 'utf8') });
    await until(
      () => turn() > 1 || sent.some(({ channel }) => channel === 'loadFailed')
    );

    const failed = sent.find(({ channel }) => channel === 'loadFailed');

    if (failed) {
      report({ loadFailed: failed.data });
    }

    end = turn() + 35;
  } else {
    const others = (env.DEALS_ADDONS ?? '').split(',').filter(Boolean);

    receivers.get('choosePluginSet')!(
      {
        id: env.DEALS_SET ?? 'civ2',
        addOns: ticked ? ['deals', ...others] : others,
      },
      { id: 1 }
    );
    await until(
      () =>
        replies.includes(1) ||
        sent.some(({ channel }) => channel === 'requestFailed')
    );
    Object.entries({
      width: 60,
      height: 40,
      difficulty: 'Chieftain',
      seats: [
        { kind: 'human' },
        ...Array(Number(env.DEALS_SEATS ?? 5) - 1).fill({ kind: 'computer' }),
      ],
    }).forEach(([name, value]) => receivers.get('setOption')!({ name, value }));
    defaultGame.rng.restore(Number(env.DEALS_SEED ?? 1), 0);

    if (scenario === 'silent') {
      defaultGame.rules.register(
        new MayTrade(new Effect((): boolean => false))
      );
    }

    receivers.get('start')!(null);
  }

  await until(() => over || turn() >= end);

  const seconds = (Date.now() - began) / 1000;

  // What it costs for each two to look at each other once, which is spread over `EVERY` turns, with the game as it
  //  ended.
  if (scenario === 'ticked' && !over) {
    const since = process.hrtime.bigint();

    players().forEach((player) =>
      players()
        .filter(
          (other) => other !== player && mayTrade(defaultGame, player, other)
        )
        .forEach((other) => dealBetween(defaultGame, player, other))
    );

    looked = Number(process.hrtime.bigint() - since) / 1e6;
  }

  receivers.get('save')!({ name: 'integration' });
  await until(() => sent.some(({ channel }) => channel === 'saveGame'));

  const saved = [...sent]
    .reverse()
    .find(({ channel }) => channel === 'saveGame')!.data.data;

  if (scenario !== 'load') {
    writeFileSync(file, saved);
  }

  report({
    scenario,
    set: env.DEALS_SET,
    seed: env.DEALS_SEED,
    turn: turn(),
    over,
    seconds,
    looked,
    draws: (defaultGame.rng as any).draws?.() ?? null,
    trades,
    ended,
    mentionsInSave: (saved.match(/"deals|core-agreement/g) ?? []).length,
    atLoad,
    atSave,
    history,
    end: state(),
    failed: sent
      .filter(({ channel }) =>
        ['workerError', 'requestFailed'].includes(channel)
      )
      .map(({ data }) => data)
      .slice(0, 3),
    errors: errors.slice(0, 3).map((error) => error.slice(0, 3000)),
  });
})().catch((error) => report({ error: String(error?.stack ?? error) }));
