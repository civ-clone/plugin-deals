// The table's window on the page, in a web-renderer checkout that has the packages: run by `window.js`, which puts it
//  among that checkout's own suites. The worker is answered by hand, as `deals:table` and `deals:put` would.

// Must stay first: `Window.ts` reads `document.body` as it loads.
import { document } from './lib/dom';
import './lib/interfaces';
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
    { dealWords } = await import('@civ-clone/ui-deals/words');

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
      leave: 'leave',
      others: ['war'],
    },
    step = (id: string, _: string) => ({ id, value: { _, __: [_] } }),
    opened: any[] = [],
    open = ({
      choiceId = 'table',
      leads = true,
      replies = [] as unknown[],
      table = data as unknown,
    } = {}) => {
      const asked: any[] = [],
        answered: string[] = [],
        shown = new TableWindow({
          choice: step(choiceId, 'TableDeal'),
          choices: [
            step(choiceId, 'TableDeal'),
            ...(leads ? [step('leave', 'Terminate')] : []),
            step('war', 'JoinWar'),
            step('no', 'Decline'),
          ],
          negotiation: { players: [us, them], interactions: [] },
          us,
          transport: {
            request: async ({ data }: any) => {
              asked.push(data);

              const [, name] = [data, data?.name];

              return asked.length === 1 ? table : replies.shift() ?? name;
            },
          },
          answer: (id: string) => {
            answered.push(id);
            shown.close();
          },
        } as any),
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
  refused.press('Propose');
  await settled();
  expect('put, it answers with the step', refused.answered, ['deal']);

  const behind = open({ choiceId: 'third', leads: false });

  await settled();
  behind.press('Gold');
  behind.type('70');
  behind.escape();
  expect('closed, it answers nothing', behind.answered, []);

  const again = open({ choiceId: 'third', leads: false });

  await settled();
  expect('opened again, it has what it had', again.input()?.value, '70');
  again.shown.close();

  const other = open({ choiceId: 'fourth', leads: false });

  await settled();
  expect('another step’s starts as it should', other.input(), null);
  other.shown.close();

  const gone = open({ choiceId: 'fifth', table: null });

  // It is said on the console too.
  const { error } = console;

  console.error = () => {};
  await settled();
  console.error = error;
  expect(
    'with no table, every other answer is there, once',
    [...gone.element.querySelectorAll('.deals-actions button')].length,
    3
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
