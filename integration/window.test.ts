// The table's window on the page, in a web-renderer checkout that has the packages: run by `window.js`, which puts it
//  among that checkout's own suites. The worker is answered by hand, as `deals:table` and `deals:put` would.

// Must stay first: `Window.ts` reads `document.body` as it loads.
import { document } from './lib/dom';
import './lib/interfaces';
import './lib/artPacks';
import i18nOptions from '@civ-clone/ui-game/app/i18nOptions';
import i18next from 'i18next';

const failures: string[] = [];
let checks = 0,
  finished = false;

const expect = (description: string, actual: unknown, expected: unknown) => {
  checks++;

  const [is, was] = [actual, expected].map((value) => JSON.stringify(value));

  if (is !== was) {
    failures.push(`${description}\n    expected: ${was}\n    actual:   ${is}`);
  }
};

process.on('exit', (code: number): void => {
  if (code === 0 && !finished) {
    process.stderr.write(`FAIL dealsWindow: stopped after ${checks} checks\n`);
    process.exitCode = 1;
  }
});

const settled = () => new Promise((resolve) => setTimeout(resolve, 0)),
  row = (kind: string, from: string, more: object = {}) => ({
    id: `${kind}:${from}`,
    kind,
    from,
    about: {},
    amount: null,
    most: null,
    ...more,
  }),
  player = (id: string, _: string, leader: string) => ({
    id,
    civilization: {
      _,
      __: [_, 'Civilization'],
      leader: { _: leader },
    },
  }),
  us = player('Player-1', 'Mongol', 'GenghisKhan'),
  them = player('Player-2', 'German', 'FrederickTheGreat');

(async () => {
  await i18next.init(i18nOptions);
  await import('./lib/strings');
  await import('@civ-clone/ui-deals/translations/en');
  // As the rule set's packages name them.
  i18next.addResources('en', 'civilization', {
    'Greek.plural': 'Greeks',
    'Leader.FrederickTheGreat.name': 'Frederick',
  });

  const { TableWindow } = await import('@civ-clone/ui-deals/TableWindow'),
    { offerSession, talksSession } = await import(
      '@civ-clone/ui-deals/session'
    ),
    { dealWords, offeredWords } = await import('@civ-clone/ui-deals/words');

  // linkedom's `focus` does nothing: what was asked for last is what counts.
  let focused: any = null;

  (Object.getPrototypeOf(document.createElement('dialog')) as any).focus =
    function (this: unknown) {
      focused = this;
    };
  (window as any).HTMLElement.prototype.focus = function (this: unknown) {
    focused = this;
  };

  const data = {
      own: [
        row('GoldTerm', 'own', { amount: 1, most: 300 }),
        row('MapsTerm', 'own'),
      ],
      other: [row('GoldTerm', 'other', { amount: 1 })],
      both: [row('PeaceTerm', 'both')],
      start: [],
      standing: null,
      others: ['war'],
    },
    step = (id: string, _: string) => ({ id, value: { _, __: [_] } }),
    opened: any[] = [],
    open = ({
      choiceId = 'table',
      leads = true,
      replies = [] as unknown[],
      table = data as unknown,
      kept = undefined as any,
    } = {}) => {
      const asked: any[] = [],
        answered: string[] = [],
        shown = new TableWindow(
          talksSession({
            choice: step(choiceId, 'TableDeal'),
            choices: [
              step(choiceId, 'TableDeal'),
              ...(leads ? [step('leave', 'Terminate')] : []),
              step('war', 'JoinWar'),
              step('no', 'Decline'),
              step('yes', 'Accept'),
            ],
            negotiation: { players: [us, them], interactions: [] },
            us,
            transport: {
              request: async (request: any) => {
                asked.push(request.args()[0]);

                const reply = asked.length === 1 ? table : replies.shift();

                if (reply instanceof Error) {
                  throw reply;
                }

                return reply;
              },
            },
            answer: (id: string) => {
              answered.push(id);
              shown.close();
            },
          } as any),
          kept
        ),
        element = shown.element(),
        find = (text: string): HTMLButtonElement =>
          [...element.querySelectorAll('button')].find((button) =>
            (button.getAttribute('aria-label') ?? button.textContent)!.includes(
              text
            )
          ) as HTMLButtonElement;

      opened.push(shown);

      return {
        answered,
        asked,
        element,
        find,
        shown,
        press: (text: string) => {
          const button = find(text);

          if (button === undefined) {
            throw new Error(
              `No button '${text}' in ${[
                ...element.querySelectorAll('button'),
              ].map((one) => one.textContent)}`
            );
          }

          button.dispatchEvent(new Event('click', { bubbles: true }));
        },
        input: () => element.querySelector('input') as HTMLInputElement,
        type: (value: string) => {
          const input = element.querySelector('input') as HTMLInputElement;

          input.value = value;
          Object.defineProperty(input, 'valueAsNumber', {
            configurable: true,
            get: () => (value === '' ? NaN : Number(value)),
          });
          input.dispatchEvent(new Event('input'));
        },
        // The window's own answer to Escape.
        escape: () => (shown as any).options.cancel(),
      };
    };

  const first = open();

  expect(
    'it says it is working it out',
    first.element.textContent!.includes('Clearing the table'),
    true
  );
  await settled();
  expect(
    'then has a side for each, and what both agree to',
    [...first.element.querySelectorAll('.deals-side h3')].map(
      (one) => one.textContent
    ),
    ['You give', 'Frederick gives', 'You both agree to']
  );
  expect(
    'nothing can be proposed with nothing on it',
    first.find('Propose').hasAttribute('disabled'),
    true
  );

  first.press('Gold');
  expect('gold starts at 50', first.input().value, '50');
  expect('and is where the keys go', focused === first.input(), true);
  expect(
    'it says whose gold it is',
    first.input().getAttribute('aria-label'),
    'You give: Gold'
  );
  first.type('');
  expect(
    'no amount is said to be wrong, and can’t be proposed',
    [
      first.input().getAttribute('aria-invalid'),
      first.find('Propose').hasAttribute('disabled'),
      first.element
        .querySelector('.deals-failure')!
        .textContent!.includes('whole amount'),
    ],
    ['true', true, true]
  );
  first.type('301');
  expect(
    'nor is more than there is',
    first.input().getAttribute('aria-invalid'),
    'true'
  );
  first.type('300');
  expect(
    'what there is, is',
    [
      first.input().hasAttribute('aria-invalid'),
      first.find('Propose').hasAttribute('disabled'),
      first.element.querySelector('.deals-failure'),
    ],
    [false, false, null]
  );

  focused = null;
  first.escape();
  expect(
    'Escape ends no talks with something on the table, but goes to the button that does',
    [first.answered, focused === first.find(focused?.textContent ?? '?')],
    [[], true]
  );
  first.press('World map');
  focused = null;
  first.press('Take World map off');
  expect('taken off, the keys still go somewhere', focused !== null, true);
  first.press('Take Gold off');
  first.escape();
  expect('with nothing on it, it does', first.answered, ['leave']);

  const refused = open({
    choiceId: 'second',
    replies: [{ failure: 'together', id: 'GoldTerm:own' }, { answer: 'deal' }],
  });

  await settled();
  refused.press('Gold');
  refused.press('Propose');
  refused.press('Propose');
  await settled();
  expect(
    'a second press waits for the first’s answer, which is said beside the row it is about',
    [
      refused.asked.length,
      refused.element.querySelectorAll('.deals-wrong').length,
      focused === refused.input(),
      refused.answered,
    ],
    [2, 1, true, []]
  );
  expect('it asks for its own table, then puts what is on it', refused.asked, [
    { name: 'deals:table', data: { choiceId: 'second' } },
    {
      name: 'deals:put',
      data: {
        choiceId: 'second',
        put: [{ id: 'GoldTerm:own', amount: 50 }],
      },
    },
  ]);
  refused.type('60');
  refused.press('Propose');
  expect(
    'nothing on it can be changed while it is being answered',
    refused.element.querySelectorAll('.deals-side:not([inert])').length,
    0
  );
  await settled();
  expect('changed, it puts that', refused.asked[2].data.put, [
    { id: 'GoldTerm:own', amount: 60 },
  ]);
  expect('put, it answers with the step', refused.answered, ['deal']);

  const logged = console.error;

  console.error = () => {};

  const dropped = open({
      choiceId: 'dropped',
      replies: [
        new Error('gone'),
        { failure: 'gone', id: null },
        { failure: 'gone', id: 'GoldTerm:own' },
        { answer: 'deal' },
      ],
    }),
    says = () => dropped.element.querySelector('.deals-failure')?.textContent;

  await settled();
  dropped.press('Gold');

  const reasons = [];

  for (let i = 0; i < 3; i++) {
    dropped.press('Propose');
    await settled();
    reasons.push(says());
  }

  console.error = logged;
  expect('it says what went wrong', reasons, [
    'That couldn’t be put. Try again.',
    'There is no table to put a deal on just now.',
    'That can’t be put any more. Take it off the table and try again.',
  ]);
  dropped.press('Propose');
  await settled();
  expect('and can be tried again', dropped.answered, ['deal']);

  const asks = open({
      choiceId: 'asks',
      replies: [
        {
          would: 'instead',
          put: [{ id: 'GoldTerm:other', amount: 20 }, { id: 'PeaceTerm:both' }],
        },
        { would: 'agreed' },
        { would: 'never', ids: ['PeaceTerm:both'] },
        { would: 'never', ids: [] },
        { would: 'short' },
        { failure: 'together', id: null },
        { answer: 'deal' },
      ],
    }),
    told = () => asks.element.querySelector('.deals-told')?.textContent ?? null,
    markedAs = (how: string) =>
      asks.element.querySelectorAll(`.deals-${how}`).length,
    work = 'What would make this work',
    give = 'What would you give me for this';

  await settled();
  expect(
    'nobody is asked what would make nothing work',
    asks.find(work).hasAttribute('disabled'),
    true
  );
  asks.press('World map');
  asks.press(give);
  asks.press(give);
  asks.press('Propose');
  await settled();
  expect(
    'asked what would make it work, it is put on the table, marked, and said with what came off',
    [
      asks.asked.slice(1),
      told(),
      markedAs('changed'),
      asks.input().value,
      focused?.textContent,
      asks.answered,
    ],
    [
      [
        {
          name: 'deals:would',
          data: { choiceId: 'asks', put: [{ id: 'MapsTerm:own' }] },
        },
      ],
      'Frederick: We would agree to what is on the table now, without a map of the world.',
      2,
      '20',
      'Propose this deal',
      [],
    ]
  );
  asks.type('21');
  expect(
    'changed since, it is no longer what they said',
    [told(), markedAs('changed')],
    [null, 0]
  );

  const saying = [];

  for (let i = 0; i < 4; i++) {
    asks.press(work);
    await settled();
    saying.push([told(), markedAs('wrong'), focused?.textContent]);
  }

  expect('each other answer is said', saying, [
    ['Frederick: We would agree to this as it is.', 0, 'Propose this deal'],
    [
      'Frederick: We would not agree to peace, whatever you gave us.',
      1,
      'What would make this work?',
    ],
    [
      'Frederick: Nothing you could add would make us agree to this.',
      0,
      'What would make this work?',
    ],
    [
      'Frederick: You have nothing more to offer that would make this worth our while.',
      0,
      'What would make this work?',
    ],
  ]);
  asks.press(work);
  await settled();
  expect(
    'and why it can’t be put at all, in place of what they said last',
    [told(), asks.element.querySelectorAll('.deals-failure').length],
    [null, 1]
  );
  asks.press('Propose');
  await settled();
  expect('then it can be proposed', asks.answered, ['deal']);

  const taken = open({
    choiceId: 'taken',
    replies: [{ would: 'never', ids: ['MapsTerm:own'] }, { would: 'asks' }],
  });

  await settled();
  taken.press('World map');
  taken.press(give);
  await settled();
  expect(
    'what they would never take is said as that',
    taken.element.querySelector('.deals-told')?.textContent,
    'Frederick: We would not accept a map of the world, whatever came with it.'
  );
  taken.press(give);
  await settled();
  expect(
    'that they would name a price once it is put, is said so',
    [
      taken.element.querySelector('.deals-told')?.textContent,
      focused?.textContent,
    ],
    [
      'Frederick: We might, for something in return. Propose it, and we will say what.',
      'Propose this deal',
    ]
  );

  const sided = open({
      choiceId: 'sided',
      replies: [
        {
          would: 'instead',
          put: [{ id: 'GoldTerm:other', amount: 40 }, { id: 'MapsTerm:own' }],
        },
        { would: 'nothing' },
        {
          would: 'instead',
          put: [{ id: 'GoldTerm:other', amount: 50 }, { id: 'MapsTerm:own' }],
        },
        {
          would: 'instead',
          put: [{ id: 'MapsTerm:own' }, { id: 'GoldTerm:own', amount: 35 }],
        },
        {
          would: 'instead',
          put: [{ id: 'GoldTerm:other', amount: 20 }, { id: 'MapsTerm:own' }],
        },
      ],
    }),
    button = () =>
      sided.element.querySelector('[data-key="would"]')?.textContent,
    saysNow = () => sided.element.querySelector('.deals-told')?.textContent,
    // Each takes the rest of them with it, as they are drawn again.
    clear = () => {
      for (
        let one = sided.element.querySelector('.deals-remove');
        one !== null;
        one = sided.element.querySelector('.deals-remove')
      ) {
        one.dispatchEvent(new Event('click', { bubbles: true }));
      }
    };

  await settled();

  const labels = [button()];

  sided.press('World map');
  labels.push(button());
  sided.press(give);
  await settled();
  labels.push(saysNow(), button());
  clear();
  sided.press('World map');
  sided.press(give);
  await settled();
  labels.push(saysNow());
  clear();
  sided.element
    .querySelector('.deals-other .deals-add button')!
    .dispatchEvent(new Event('click', { bubbles: true }));
  labels.push(button());
  sided.press('What do you want for this');
  await settled();
  labels.push(saysNow());
  clear();
  sided.press('World map');
  sided.press(give);
  await settled();
  labels.push(saysNow());
  clear();
  sided.element
    .querySelector('.deals-other .deals-add button')!
    .dispatchEvent(new Event('click', { bubbles: true }));
  sided.press('What do you want for this');
  await settled();
  labels.push(saysNow());
  expect('what is asked is what the table has on it', labels, [
    'What would make this work?',
    'What would you give me for this?',
    'Frederick: For this, we would give you what is on the table now.',
    'What would make this work?',
    'Frederick: We would take this, but we have nothing to offer you for it.',
    'What do you want for this?',
    'Frederick: For this, we want what is on the table now.',
    // It wants more, as while it demands something.
    'Frederick: We would agree to what is on the table now.',
    'Frederick: We would make it 20 gold, and agree to what is on the table now.',
  ]);

  const shown = open({
      choiceId: 'shown',
      table: {
        ...data,
        own: [
          row('GoldEachTurnTerm', 'own', { amount: 1, most: 1456 }),
          row('JointResearchTerm', 'own', { amount: 1, most: 7 }),
          row('CityTerm', 'own', {
            about: { city: 'Athens', cityFounder: 'Greek' },
            size: 6,
          }),
        ],
        other: [row('GoldEachTurnTerm', 'other', { amount: 1, most: 40 })],
        perTurn: { own: 53, other: null },
      },
    }),
    mostShown = () =>
      [...shown.element.querySelectorAll('.deals-on small')].map((small) =>
        [...small.querySelectorAll('span')]
          .map((part) => part.textContent)
          .join(' ')
      );

  await settled();
  expect(
    'a city is shown with its size',
    shown.find('Athens')?.textContent,
    'Athens (6)'
  );
  shown.press('Gold each turn for joint research');
  shown.press('Athens');
  [...shown.element.querySelectorAll('.deals-add button')]
    .filter((one) => one.textContent === 'Gold each turn')
    .forEach((one) => one.dispatchEvent(new Event('click', { bubbles: true })));
  expect(
    'gold each turn is shown with what its giver gains a turn, where that is known, and research by the turn',
    mostShown(),
    ['up to 7 / turn', 'of 1,456 (+53 / turn)', 'of 40']
  );
  expect(
    'each yield has its icon',
    shown.element.querySelectorAll('.deals-on .yield-icon').length,
    3
  );

  const left = open({ choiceId: 'left', replies: [{ answer: 'deal' }] });

  await settled();
  left.press('Gold');
  left.press('Propose');
  left.element
    .querySelector('[data-key="leave"]')!
    .dispatchEvent(new Event('click', { bubbles: true }));
  await settled();
  expect('left while it is being answered, it is only left', left.answered, [
    'leave',
  ]);

  // What a game keeps, as `page.ts` does.
  const kept = { last: null },
    behind = open({ choiceId: 'third', leads: false, kept });

  await settled();
  behind.press('Gold');
  behind.type('70');
  behind.escape();
  expect('closed, it answers nothing', behind.answered, []);

  // Closed again before it is laid.
  open({ choiceId: 'third', leads: false, kept }).escape();
  await settled();

  const again = open({ choiceId: 'third', leads: false, kept });

  await settled();
  expect('opened again, it has what it had', again.input()?.value, '70');
  again.shown.close();

  const afresh = open({
    choiceId: 'third',
    leads: false,
    kept: { last: null },
  });

  await settled();
  expect('in another game, it has nothing', afresh.input(), null);
  afresh.shown.close();

  const agreed = open({
    choiceId: 'answered',
    kept,
    replies: [{ answer: 'deal' }],
  });

  await settled();
  agreed.press('Gold');
  agreed.press('Propose');
  await settled();
  expect('put, nothing is kept for another time', kept.last, null);

  const other = open({ choiceId: 'fourth', leads: false, kept });

  await settled();
  expect('another step’s starts as it should', other.input(), null);
  other.shown.close();

  // A deal of the other's, as it stands.
  const standing = { own: 'GoldTerm:own', both: 'PeaceTerm:both' },
    theirs = {
      ...data,
      start: [{ id: standing.own, amount: 88 }, { id: standing.both }],
      standing: {
        accept: 'yes',
        decline: 'no',
        put: [{ id: standing.own, amount: 88 }, { id: standing.both }],
      },
    },
    texts = ({ element }: { element: Element }) =>
      [...element.querySelectorAll('.deals-actions button')].map(
        (one) => one.textContent
      ),
    stands = open({
      choiceId: 'standing',
      table: theirs,
      replies: [{ answer: 'yes' }],
    });

  expect(
    'leading the talks, it has no close button, as leaving is an answer',
    stands.element.querySelector('.close'),
    null
  );
  stands.escape();
  expect('Escape answers nothing before it is there', stands.answered, []);
  await settled();

  const [accept, , leave] = texts(stands);

  expect(
    'a deal that stands is there to accept, as a whole, or turn down',
    [accept, texts(stands).length, stands.input().value],
    ['Accept this deal', 4, '88']
  );
  stands.type('80');
  expect(
    'changed, it is proposed, and the one that stood can still be accepted',
    [texts(stands)[0], texts(stands).length, texts(stands).includes(leave)],
    ['Propose this deal', 6, true]
  );
  stands.type('88');
  stands.press('Accept this deal');
  await settled();
  expect('as it stood, it is accepted', stands.answered, ['yes']);

  const declines = open({ choiceId: 'declines', table: theirs });

  await settled();
  // The second: the first accepts it.
  [
    ...declines.element.querySelectorAll('.deals-actions button'),
  ][1].dispatchEvent(new Event('click', { bubbles: true }));
  expect('or turned down', declines.answered, ['no']);

  const elsewhere = open({ choiceId: 'elsewhere' });

  await settled();
  expect(
    'what else there is to say is under a heading of its own',
    [
      elsewhere.element.querySelector('.deals-actions summary')?.textContent,
      elsewhere.element.querySelectorAll('.deals-actions details button')
        .length,
    ],
    ['Something else…', 1]
  );
  elsewhere.element
    .querySelector('.deals-actions details button')!
    .dispatchEvent(new Event('click', { bubbles: true }));
  expect('and answers', elsewhere.answered, ['war']);

  const marked = open({
    choiceId: 'marked',
    table: {
      ...data,
      own: [row('UnitTerm', 'own', { about: { unit: '<b>Legion</b>' } })],
    },
  });

  await settled();
  marked.press('Legion');
  expect(
    'names from the game are text, never markup',
    [
      marked.element.querySelector('b'),
      marked.element.querySelector('li span')!.textContent,
    ],
    [null, '<b>Legion</b>']
  );

  const wrong = open({
    choiceId: 'wrong',
    replies: [{ failure: 'invalid', id: 'GoldTerm:own' }],
  });

  await settled();
  wrong.press('Gold');
  wrong.press('Propose');
  await settled();

  const marks = () => [
    wrong.element.querySelectorAll('.deals-wrong').length,
    wrong.input().getAttribute('aria-invalid'),
    wrong.element.querySelector(
      `#${wrong.input().getAttribute('aria-describedby') ?? 'none'}`
    ) !== null,
  ];

  expect('what was refused is marked, and says why', marks(), [
    1,
    'true',
    true,
  ]);
  wrong.type('20');
  expect('until it is changed', marks(), [0, null, false]);

  const empty = open({
    choiceId: 'empty',
    table: { ...data, own: [], other: [], both: [row('PeaceTerm', 'both')] },
  });

  await settled();
  empty.press('Peace');
  focused = null;
  empty.press('Take Peace off');
  expect(
    'the keys go back to what was taken off',
    focused?.textContent,
    'Peace'
  );

  const gone = open({ choiceId: 'fifth', table: null });

  // It is said on the console too.
  const { error } = console;

  console.error = () => {};
  await settled();
  console.error = error;
  expect(
    'with no table, every other answer is there, once',
    [...gone.element.querySelectorAll('.deals-actions button')].length,
    4
  );

  expect(
    'a deal says whose each thing is',
    [
      dealWords([
        row('GoldTerm', 'own', { amount: 5 }),
        row('WithdrawalTerm', 'other'),
        row('UnitTerm', 'other', { about: { unit: 'Legion' } }),
      ] as any),
      dealWords([row('WithdrawalTerm', 'own')] as any),
      dealWords([
        row('IncenseTerm', 'own', { amount: 3 }),
        row('EndTreatyTerm', 'own', {
          about: { treaty: 'Alliance', with: 'Greek' },
        }),
      ] as any),
    ],
    [
      'We offer you 5 gold, for the withdrawal of your troops and one of your units (Legion).',
      'We offer you the withdrawal of our troops.',
      'We offer you 3 IncenseTerm and an end to the treaty with the Greeks.',
    ]
  );

  // The page's part.
  {
    const { GameScope } = await import('@civ-clone/ui-platform/lib/registry'),
      { talksChoices } = await import('@civ-clone/ui-client/lib/talksChoices'),
      { interactionWords } = await import(
        '@civ-clone/ui-client/lib/interactionWords'
      ),
      { default: page } = await import('@civ-clone/ui-deals/page'),
      scope = new GameScope();

    page(scope);

    const { opensFirst } = talksChoices.get('TableDeal')!,
      first = (last: object | null, ...choices: string[]) =>
        opensFirst!({
          choices: choices.map((name) => step(name, name)),
          negotiation: { interactions: last === null ? [] : [last] },
        } as any);

    expect(
      'it opens at once leading the talks, and where they are about a deal of the table’s',
      [
        first({ _: 'Accept' }, 'TableDeal', 'Terminate'),
        first({ _: 'TableDeal' }, 'Accept', 'TableDeal'),
        first({ _: 'Decline', proposal: { _: 'TableDeal' } }, 'TableDeal'),
      ],
      [true, true, true]
    );
    expect(
      'and not where the other raises something, which is shown as they say it',
      [first({ _: 'DemandTribute' }, 'Accept', 'TableDeal'), first(null)],
      [false, false]
    );

    const words = interactionWords.get('TableDeal')!;

    expect(
      'a deal is worded by what is on it, and one not put yet by what it is for',
      [
        words({ rows: [row('GoldTerm', 'own', { amount: 5 })] } as any, true),
        words({ rows: null } as any, true),
      ],
      ['We offer you 5 gold.', 'Let us put a deal together…']
    );
    scope.dispose();
  }

  // The worker's part: each request is answered by the steps the player is being asked about, and no others.
  {
    const { answerPluginRequest } = await import(
        '@civ-clone/ui-worker-client/contributions'
      ),
      asked: string[] = [],
      context = {
        player: us,
        asking: (id: string) => {
          asked.push(id);

          return null;
        },
      } as any;

    await import('@civ-clone/ui-deals/worker');
    expect(
      'with nothing being asked, there is no table, and nothing can be put',
      [
        await answerPluginRequest('deals:table', { choiceId: 'a' }, context),
        await answerPluginRequest(
          'deals:put',
          { choiceId: 'b', put: [{ id: 'GoldTerm:own', amount: 1 }] },
          context
        ),
        await answerPluginRequest('deals:table', null, context),
      ],
      [null, { failure: 'gone', id: null }, null]
    );
    expect('it asks by the id it was given', asked.slice(0, 2), ['a', 'b']);
    expect(
      'it says whether an order would be heard',
      await Promise.all(
        [true, false].map((turn) =>
          answerPluginRequest('deals:heard', null, {
            ...context,
            isOnTurn: () => turn,
          })
        )
      ),
      [true, false]
    );
  }

  // The same table with another person, whose answer waits for their own turn.
  {
    const offerTable = (standing: boolean) => ({
        ...data,
        others: [],
        start: standing ? [{ id: 'GoldTerm:other', amount: 40 }] : [],
        standing: standing
          ? {
              put: [{ id: 'GoldTerm:other', amount: 40 }],
              accept: 'accept',
              decline: 'decline',
            }
          : null,
      }),
      between = (offer: unknown, replies: unknown[], kept?: any) => {
        const asked: any[] = [],
          did: unknown[] = [];
        let closed = false;

        const shown = new TableWindow(
            offerSession({
              civilization: 'Greek',
              offer,
              transport: {
                request: async (request: any) => {
                  asked.push(request.args()[0]);

                  return asked.length === 1
                    ? offerTable(offer !== null)
                    : replies.shift();
                },
              },
              send: (put: unknown) => did.push(put),
              answer: (accept: boolean) => did.push(accept),
            } as any),
            kept
          ),
          press = (text: string) =>
            [...shown.element().querySelectorAll('button')]
              .find((button) => button.textContent!.trim().includes(text))!
              .dispatchEvent(new Event('click', { bubbles: true })),
          labels = () =>
            [...shown.element().querySelectorAll('.deals-actions button')].map(
              (button) => button.textContent!.trim()
            );

        shown.on('close', () => {
          closed = true;
        });

        return {
          asked,
          did,
          shown,
          press,
          labels,
          isClosed: () => closed,
          text: () => shown.element().textContent!,
        };
      },
      kept = { last: null },
      fresh = between(null, [{ failure: 'turn', id: null }, null], kept);

    await settled();
    expect(
      'a deal with another person says who with, and when they answer',
      ['A deal with the Greeks', 'The Greeks give', 'on their next turn'].map(
        (text) => fresh.text().includes(text)
      ),
      [true, true, true]
    );
    expect('with nothing to do but send it', fresh.labels(), [
      'Send this offer',
    ]);
    fresh.press('World map');
    fresh.press('Send this offer');
    await settled();
    expect(
      'out of turn it says so, and sends nothing',
      [
        fresh.did,
        fresh.isClosed(),
        fresh.text().includes('You can only do that on your own turn.'),
      ],
      [[], false, true]
    );
    fresh.press('Send this offer');
    await settled();
    expect(
      'sent, it is checked first, and the window closes itself',
      [fresh.asked.at(-1), fresh.did, fresh.isClosed(), kept.last],
      [
        {
          name: 'deals:sendable',
          data: {
            civilization: 'Greek',
            put: [{ id: 'MapsTerm:own' }],
            accepting: null,
          },
        },
        [[{ id: 'MapsTerm:own' }]],
        true,
        null,
      ]
    );

    const left = between(null, [], kept);

    await settled();
    left.press('World map');
    left.shown.close();

    const again = between(null, [], kept);

    await settled();
    expect(
      'closed, what was on it is there again',
      again.text().includes('Take') ||
        again.shown.element().querySelectorAll('.deals-own li').length === 1,
      true
    );
    again.shown.close();

    const since = between({ id: 'Offer-0' }, [], {
      last: { ...(kept.last as any), key: 'Greek:Offer-0' },
    });

    await settled();
    expect(
      'but not where the table starts otherwise than it did',
      since.shown.element().querySelectorAll('.deals-own li').length,
      0
    );
    since.shown.close();

    const theirs = between({ id: 'Offer-1' }, [null]);

    await settled();
    expect(
      'the table is asked for theirs only where it is being answered',
      [fresh, theirs].map(({ asked }) => asked[0]),
      [null, 'Offer-1'].map((answering) => ({
        name: 'deals:between',
        data: { civilization: 'Greek', answering },
      }))
    );
    expect('theirs can be agreed to or declined', theirs.labels(), [
      'Accept this deal',
      'Decline',
    ]);
    theirs.press('Accept this deal');
    await settled();
    expect(
      'accepted as it stands, once it is known still to be there',
      [theirs.asked.at(-1).data.accepting, theirs.did, theirs.isClosed()],
      ['Offer-1', [true], true]
    );

    const lapsed = between({ id: 'Offer-1' }, [
      { failure: 'lapsed', id: null },
    ]);

    await settled();
    lapsed.press('Accept this deal');
    await settled();
    expect(
      'one that has lapsed isn’t accepted, and it says so',
      [
        lapsed.did,
        lapsed.isClosed(),
        lapsed.text().includes('Their offer has lapsed.'),
      ],
      [[], false, true]
    );
    lapsed.shown.close();

    const changed = between({ id: 'Offer-1' }, [null]);

    await settled();
    changed.press('World map');
    expect('changed, it would be one of ours', changed.labels(), [
      'Send this offer',
      'Accept theirs as it was',
      'Decline',
    ]);
    changed.press('Send this offer');
    await settled();
    expect('sent back', changed.did, [
      [{ id: 'GoldTerm:other', amount: 40 }, { id: 'MapsTerm:own' }],
    ]);

    const asItWas = between({ id: 'Offer-1' }, [
      { failure: 'lapsed', id: null },
      null,
    ]);

    await settled();
    asItWas.press('World map');
    asItWas.press('Accept theirs as it was');
    await settled();
    expect(
      'theirs is checked too when it’s accepted with the table changed',
      [
        asItWas.asked.at(-1).data,
        asItWas.did,
        asItWas.isClosed(),
        asItWas.text().includes('Their offer has lapsed.'),
      ],
      [
        {
          civilization: 'Greek',
          put: [{ id: 'GoldTerm:other', amount: 40 }],
          accepting: 'Offer-1',
        },
        [],
        false,
        true,
      ]
    );
    asItWas.press('Accept theirs as it was');
    await settled();
    expect(
      'and accepted where it still can be',
      [asItWas.did, asItWas.isClosed()],
      [[true], true]
    );

    const declined = between({ id: 'Offer-1' }, []);

    await settled();
    declined.press('Decline');
    expect('or declined', [declined.did, declined.isClosed()], [[false], true]);

    const gold = (from: string) => row('GoldTerm', from, { amount: 50 }),
      city = (from: string) =>
        row('CityTerm', from, {
          about: { city: 'Athens', cityFounder: 'Greek' },
        });

    expect(
      'an offer is worded from whoever sent it, and whose it is from us',
      [
        { ours: true, rows: [gold('own'), city('other')] },
        { ours: false, rows: [city('other'), gold('own')] },
        { ours: true, rows: [gold('other')] },
        { ours: false, rows: [row('PeaceTerm', 'both'), gold('other')] },
        { ours: true, rows: [row('PeaceTerm', 'both'), gold('other')] },
        {
          ours: true,
          rows: [
            row('PeaceTerm', 'both'),
            gold('own'),
            row('MapsTerm', 'other'),
          ],
        },
      ].map((told) => offeredWords(told as any)),
      [
        '50 gold for their city Athens',
        'their city Athens for 50 gold',
        'nothing for 50 gold',
        'peace, with 50 gold',
        'peace for 50 gold',
        'peace, with 50 gold, for a map of the world',
      ]
    );
  }

  // The Agreements report, and the notice that one is over.
  {
    const { agreementLines, agreementsGold, noticeFormat } = await import(
        '@civ-clone/ui-deals/agreements'
      ),
      { endingOf } = await import('@civ-clone/ui-deals/ending'),
      { agreementsReport } = await import('@civ-clone/ui-deals/page'),
      { closeOpened } = await import('@civ-clone/ui-platform/lib/opened'),
      { pageLeft } = await import('@civ-clone/ui-client/lib/mainMenu'),
      { noticeText } = await import('@civ-clone/ui-client/lib/noticeText'),
      gold = (from: 'other' | 'own', amount: number, left: number) => ({
        ...row('GoldEachTurnTerm', from, { amount }),
        left,
      }),
      agreed = {
        id: 'Agreement-1',
        gold: -3,
        with: 'Greek',
        rows: [gold('other', 2, 1), gold('own', 5, 12)] as any[],
      },
      broken: string[] = [],
      lines = agreementLines([agreed], (id) => broken.push(id)) as any[];

    i18next.services.formatter!.add('dealRows', noticeFormat);
    expect(
      'the report says what each gives, and for how much longer',
      lines.map(({ kind, label, text, value }) => [kind, text ?? label, value]),
      [
        ['heading', 'With the Greeks', undefined],
        ['fact', 'We give', '5 gold each turn, for 12 more turns'],
        ['fact', 'They give', '2 gold each turn, for 1 more turn'],
        ['command', 'Break off this agreement', undefined],
      ]
    );
    lines.at(-1).run();
    expect('it breaks off the one asked for', broken, ['Agreement-1']);
    expect(
      'it asks first',
      lines.at(-1).confirm.body.includes('agreement with the Greeks ends'),
      true
    );
    expect(
      'with none, it says so',
      agreementLines([], () => {}).map(({ kind }) => kind),
      ['text']
    );
    expect(
      'where none can be broken off, it says when, and has no way to',
      agreementLines([agreed], null).map(({ kind }) => kind),
      ['text', 'heading', 'fact', 'fact']
    );

    // Pressed, it's only sent where it would be heard, and where it wouldn't the report comes back saying so.
    //  Once the game has been left, nothing more is heard of it.
    for (const heard of [true, false, null, 'left']) {
      const sent: any[] = [],
        transport = {
          request: async () => {
            if (heard === 'left') {
              pageLeft();
            }

            if (heard === null || heard === 'left') {
              throw new Error('A watcher is not answered.');
            }

            return heard;
          },
          send: (...args: any[]) => sent.push(args),
        } as any,
        said = () =>
          document.body.textContent.split('on your own turn.').length,
        before = said(),
        report = agreementsReport({ agreements: [agreed] }, transport) as any;

      let closed = false;

      report.on('close', () => {
        closed = true;
      });

      // A window that's closed may still be in the page: the last is the newest.
      const press = (label: string) =>
        (
          [...document.querySelectorAll('button')]
            .filter((button) => button.textContent.trim() === label)
            .at(-1) as any
        ).click();

      press('Break off this agreement');
      await settled();
      expect(
        'nothing is sent before they are sure',
        [sent.length, closed],
        [0, false]
      );
      press('OK');
      await settled();
      await settled();

      expect(
        `broken off where it is heard (${heard})`,
        [sent.length, closed, said() - before],
        heard === true ? [1, true, 0] : [0, true, heard === 'left' ? 0 : 1]
      );
      closeOpened();
    }

    expect(
      'what they come to is one figure, and none where it is nothing',
      [
        agreementsGold([agreed, { gold: -4 }]),
        agreementsGold([]),
        agreementsGold([{ gold: 2 }, { gold: -2 }]),
      ],
      [{ label: 'Agreements', perTurn: -7 }, null, null]
    );

    const ours = {} as any,
      theirs = {} as any,
      said = (reason: string, brokenBy: unknown) => {
        const notification = {
          key: 'Deals.ended',
          data: endingOf(agreed, { brokenBy, reason } as any, ours),
        };

        return (['title', 'body'] as const).map((part) =>
          noticeText(notification, part, true)
        );
      },
      gave = ' We gave 5 gold each turn. They gave 2 gold each turn.',
      everyEnding = (
        [
          ['done', null],
          ['defeated', null],
          ['uncovered', null],
          ['war', null],
          ['war', ours],
          ['war', theirs],
          ['not-given', ours],
          ['not-given', theirs],
          ['broken-off', ours],
          ['broken-off', theirs],
          ['of-another-kind', null],
          ['of-another-kind', theirs],
        ] as [string, unknown][]
      ).map(([reason, brokenBy]) => said(reason, brokenBy));

    expect('a done one has run its course', everyEnding[0], [
      'An agreement is complete',
      `Our agreement with the Greeks has run its course.${gave}`,
    ]);
    expect('one they broke off says who did', everyEnding[9], [
      'An agreement is broken',
      `The Greeks broke off our agreement.${gave}`,
    ]);
    expect('one ended for a reason with no words of its own', everyEnding[11], [
      'An agreement is over',
      `Our agreement with the Greeks is over.${gave}`,
    ]);
    expect(
      'every ending has words, with nothing left to fill in',
      everyEnding.filter(
        ([title, body]) =>
          !title ||
          !body.includes('Greeks') ||
          !body.endsWith(gave) ||
          /[{}$]|_|undefined/.test(title + body)
      ),
      []
    );
    expect(
      'and each its own',
      new Set(everyEnding.slice(0, 11).map(([, body]) => body)).size,
      11
    );
  }

  finished = true;
  opened.forEach((one) => one.close());

  if (failures.length > 0) {
    process.stderr.write(`FAIL dealsWindow\n  ${failures.join('\n  ')}\n`);
    process.exit(1);
  }

  process.stdout.write(`PASS dealsWindow (${checks} checks)\n`);
  process.exit(0);
})().catch((error) => {
  finished = true;
  process.stderr.write(`FAIL dealsWindow: ${error.stack}\n`);
  process.exit(1);
});
