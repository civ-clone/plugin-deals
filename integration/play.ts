// One game, as a worker plays it, for `run.js`, through the worker's own receivers as the page drives them. Each is a
//  process of its own, as plugins can't be unloaded.
//
//   plain|ticked <file>  play with the add-on unticked or ticked, and save to <file>
//   silent <file>        as ticked, with no trading: the game must go as it does unticked
//   load <file>          load <file> and play on
//   ask <file>           as ticked, then the person asks each computer player what would make many deals work, and puts
//                        what they say would
//
// DEALS_SET, DEALS_ADDONS (besides this one, comma separated), DEALS_TURNS, DEALS_SEED and DEALS_SEATS say what is
//  played. For `ask`, DEALS_PURSE is the person's gold, and DEALS_EMBASSY=0 leaves them without any embassy.
import { readFileSync, writeFileSync } from 'fs';
import Deal from '@civ-clone/core-deal/Deal';
import Game from '@civ-clone/ui-worker-client/Game';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import Accept from '@civ-clone/core-diplomacy/Proposal/Accept';
import Decline from '@civ-clone/core-diplomacy/Proposal/Decline';
import Initiate from '@civ-clone/core-diplomacy/Negotiation/Initiate';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import OpenedTalks from '@civ-clone/base-diplomacy/OpenedTalks';
import Resolution from '@civ-clone/core-diplomacy/Proposal/Resolution';
import Terminate from '@civ-clone/core-diplomacy/Negotiation/Terminate';
import HasEmbassy from '@civ-clone/base-diplomacy/Rules/HasEmbassy';
import isHuman from '@civ-clone/civ1-difficulty/isHuman';
import { patience } from '@civ-clone/base-diplomacy/lib/patience';
import { askedOn, putOn, tableOf } from '@civ-clone/deals/rows';
import { blankIn } from '@civ-clone/deals/reply';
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

// As its last turn began: a look taken some time later may be before or after others have moved.
let asEnded: { end: any; turn: number } | null = null,
  lastTurn = TURNS,
  atSave: any = null,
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

    if (last >= lastTurn && asEnded === null) {
      asEnded = { end: state(), turn: last };
    }
  }
});

// Talks that the person has opened with `other`, at the table, or `null` if there are none to be had.
const talksWith = async (person: any, other: any): Promise<any> => {
    const { rules } = defaultGame,
      negotiation: any = ['civ1', 'civ3'].includes(env.DEALS_SET ?? '')
        ? new OpenedTalks(person, other, rules)
        : new Negotiation(person, other, rules);

    for (let i = 0; i < 30; i++) {
      const steps: any[] = negotiation.nextSteps();

      if (
        blankIn(steps) !== null &&
        steps.some((step) => step instanceof Terminate)
      ) {
        return negotiation;
      }

      const next =
        steps.find(
          (step) =>
            step instanceof Accept && step.proposal() instanceof Initiate
        ) ??
        steps.find((step) => step instanceof Decline) ??
        steps.find((step) => !(step instanceof Terminate)) ??
        (negotiation.interactions().length === 0
          ? new Initiate(person, negotiation, rules)
          : null);

      if (next === null) {
        return null;
      }

      await saying(negotiation, next);
    }

    return null;
  },
  saying = async (negotiation: any, step: any): Promise<void> => {
    negotiation.proceed(step);

    if (step instanceof Resolution) {
      await (step.proposal() as any).resolve(step);
    }
  },
  choicesIn = (negotiation: any): any[] =>
    negotiation
      .nextSteps()
      .map((step: any, index: number) => ({ id: String(index), step })),
  // What was said to each sort of deal, and what was said would do but was refused when put.
  asking = async (): Promise<object> => {
    const said: { [sort: string]: { [would: string]: number } } = {},
      broken: object[] = [],
      examples: { [key: string]: unknown } = {},
      person = players().find((player) => isHuman(player, defaultGame.clients));
    let slowest = 0,
      without = 0;

    // Out of the game, or with it over, they have nobody to ask.
    if (person === undefined || over) {
      return { said, broken, examples, slowest, without, nobody: true };
    }

    for (const other of players().filter((player) => player !== person)) {
      const probe = await talksWith(person, other);

      if (probe === null) {
        without++;

        continue;
      }

      const table = tableOf(defaultGame, person, choicesIn(probe))!,
        amount = (row: any, of: number) =>
          row.amount === null
            ? { id: row.id }
            : { id: row.id, amount: Math.max(1, Math.min(of, row.most ?? of)) },
        gold = table.own.find(({ kind }) => kind === 'GoldTerm'),
        gift = table.own.find(({ kind }) => kind === 'AdvanceTerm'),
        deals = [
          ...table.other.flatMap((row) => [
            [row.kind, [amount(row, 20)]],
            [
              `${row.kind} for gold`,
              [amount(row, 20), gold && amount(gold, 5)],
            ],
            [
              `${row.kind} for advance`,
              [amount(row, 60), gift && { id: gift.id }],
            ],
          ]),
          ...table.both.map((row) => [row.kind, [{ id: row.id }]]),
          ...table.own.flatMap((row) =>
            [20, 500].map((of) => [`giving ${row.kind}`, [amount(row, of)]])
          ),
          ...table.other
            .slice(1)
            .map((row, index) => [
              'two things',
              [amount(table.other[index], 30), amount(row, 30)],
            ]),
        ] as [string, any[]][];

      for (const [sort, put] of deals) {
        if (put.includes(undefined)) {
          continue;
        }

        // Each in talks of its own, with the same patience, as putting one costs some.
        const negotiation = await talksWith(person, other),
          spent = patienceOf(other, person).spent();

        if (negotiation === null) {
          continue;
        }

        const before = negotiation.interactions().length,
          since = process.hrtime.bigint(),
          reply: any = askedOn(
            defaultGame,
            person,
            choicesIn(negotiation),
            put
          ),
          took = Number(process.hrtime.bigint() - since) / 1e6,
          would = reply.would ?? `failure ${reply.failure}`,
          suggestion =
            would === 'instead'
              ? reply.put
              : ['agreed', 'nothing'].includes(would)
              ? put
              : null;

        slowest = Math.max(slowest, took);
        said[sort] ??= {};
        said[sort][would] = (said[sort][would] ?? 0) + 1;
        examples[`${sort}: ${would}`] ??= { put, reply };

        if (
          negotiation.interactions().length !== before ||
          patienceOf(other, person).spent() !== spent
        ) {
          broken.push({ sort, put, spent: true });
        }

        if (suggestion !== null) {
          const choices = choicesIn(negotiation),
            answer: any = putOn(defaultGame, person, choices, suggestion),
            step = choices.find(({ id }) => id === answer.answer)?.step;

          if (step === undefined) {
            broken.push({ sort, put, reply, answer });
          } else {
            negotiation.proceed(step);

            // What is agreed to isn't carried out, so each is asked of the same game.
            const [response] = negotiation.nextSteps(),
              // Under Civilization II, a yes to a peace or an alliance may begin with a call to its war.
              isCall =
                env.DEALS_SET === 'civ2' &&
                nameOf(response) === 'JoinWar' &&
                ['OfferPeace', 'ProposeAlliance'].includes(nameOf(step));

            if (!(response instanceof Accept) && !isCall) {
              broken.push({
                sort,
                put,
                reply,
                response: nameOf(response),
                as: nameOf(step),
              });
            }
          }
        }

        patienceOf(other, person).spend(
          spent - patienceOf(other, person).spent()
        );
      }
    }

    return { said, broken, examples, slowest, without };
  },
  patienceOf = (other: any, person: any) =>
    patience(
      {
        interactionRegistry: defaultGame.interactions,
        ruleRegistry: defaultGame.rules,
      } as any,
      other,
      person
    );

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
    lastTurn = end;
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

    // Only a person with an embassy may open talks under Civilization.
    if (scenario === 'ask' && env.DEALS_EMBASSY !== '0') {
      defaultGame.rules.register(
        new HasEmbassy(
          new Effect((player: any): boolean =>
            isHuman(player, defaultGame.clients)
          )
        )
      );
    }

    receivers.get('start')!(null);
  }

  await until(() => over || turn() >= end);

  const seconds = (Date.now() - began) / 1000;

  if (scenario === 'ask') {
    // The person's turn is theirs again, and the game waits for them once it comes round.
    receivers.get('setOption')!({ name: 'automateLocalPlayer', value: false });

    for (let at = -1, still = 0; still < 50; ) {
      still = turn() === at ? still + 1 : 0;
      at = turn();
      await new Promise((resolve) => setTimeout(resolve, 20));
    }

    // How much gold the person has to offer, where a game's own is more than most would.
    if (env.DEALS_PURSE !== undefined) {
      players()
        .filter((player) => isHuman(player, defaultGame.clients))
        .forEach((player) =>
          defaultGame.playerTreasuries
            .getByPlayerAndType(player, Gold)
            .set(Number(env.DEALS_PURSE))
        );
    }

    report({
      scenario,
      set: env.DEALS_SET,
      turn: turn(),
      over,
      errors: errors.slice(0, 3),
      ...(await asking()),
    });
  }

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
    turn: asEnded?.turn ?? turn(),
    over,
    seconds,
    looked,
    draws: (defaultGame.rng as any).draws?.() ?? null,
    trades,
    ended,
    // Civilization III keeps agreements of its own.
    mentionsInSave: (
      saved.match(
        env.DEALS_SET === 'civ3' ? /"deals/g : /"deals|core-agreement/g
      ) ?? []
    ).length,
    atLoad,
    atSave,
    history,
    end: asEnded?.end ?? state(),
    failed: sent
      .filter(({ channel }) =>
        ['workerError', 'requestFailed'].includes(channel)
      )
      .map(({ data }) => data)
      .slice(0, 3),
    errors: errors.slice(0, 3).map((error) => error.slice(0, 3000)),
  });
})().catch((error) => report({ error: String(error?.stack ?? error) }));
