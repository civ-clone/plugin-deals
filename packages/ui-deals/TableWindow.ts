import type {
  Put,
  PutFailure,
  RowOffered,
  TableData,
  WouldReply,
} from '@civ-clone/deals/rows';
import TableModel from './model';
import type { TableSession } from './session';
import Window from '@civ-clone/ui-component-window/Window';
import { button } from '@civ-clone/ui-component-button/button';
import { h } from '@civ-clone/ui-widgets/lib/html';
import { breaksWords, kindName, rowName, theirWords } from './words';
import { s } from '@dom111/element';
import { yieldIcon } from '@civ-clone/ui-city/components/lib/cityYields';
import { t } from 'i18next';

const asText = { interpolation: { escapeValue: false } };

/**
 * What was on the last table closed without an answer, for the same step's to start with when it's opened again. Each
 *  game has its own (`page.ts`), as another's steps may have the same ids.
 */
// `start`: what the table had on it when it was opened, as what was kept is of no use once that has changed.
export type Kept = {
  last: { key: string; put: Put[]; start: string } | null;
};

const element = <T extends HTMLElement = HTMLElement>(
  html: string,
  text: string
): T => {
  const made = s<T>(html);

  made.textContent = text;

  return made;
};

// A button whose label is text from the game, after any icons.
const named = (
  label: string,
  press: () => void,
  options: Parameters<typeof button>[1] = {},
  icons: HTMLElement[] = []
): HTMLButtonElement => {
  const made = button('', options),
    holder = made.querySelector('.btn-label') ?? made;

  holder.replaceChildren(...icons, label);

  return h(made, { click: press });
};

// The yield each kind that is an amount of one is in.
const YIELDS: { [kind: string]: string } = {
  GoldEachTurnTerm: 'Gold',
  GoldTerm: 'Gold',
  JointResearchTerm: 'Research',
};

// The icon for `row`'s yield, if it's an amount of one.
const iconsOf = ({ kind }: Pick<RowOffered, 'kind'>): HTMLElement[] =>
  kind in YIELDS ? [yieldIcon(YIELDS[kind])] : [];

/**
 * The table: what the player gives on one side, what they ask for on the other, and the treaties between them. Deals are
 *  put from here, the other player's agreed to, and the talks ended. What can be put, and whether it was, is the
 *  worker's to say.
 */
export class TableWindow extends Window {
  #answered = false;
  #closed = false;
  #body: HTMLElement;
  #session: TableSession;
  #kept: Kept;
  #data: TableData | null = null;
  #model: TableModel | null = null;
  // The kinds whose lists are open, kept as the table is drawn again.
  #open = new Set<string>();
  // Why a deal couldn't be put, or that there's no table to put one on.
  #failure: PutFailure | { failure: 'closed' | 'failed'; id: null } | null =
    null;
  // What the other player said would make it work, and the rows that are new or changed for it.
  #told: { text: string; changed: string[]; wrong: string[] } | null = null;
  // A second press while the first is being answered does nothing. The button isn't disabled, which would lose the focus.
  #putting = false;

  constructor(session: TableSession, kept: Kept = { last: null }) {
    const body = s('<div class="deals-table"></div>');

    super(session.title, body, {
      // With something behind it, it goes back to that. Leading the talks, it is them.
      canClose: session.leave === null,
      cancel: () => this.#escape(),
      classes: ['negotiation', 'deals-window'],
    });

    this.#body = body;
    this.#session = session;
    this.#kept = kept;
    this.#body.append(
      element('<p class="deals-waiting"></p>', t('Deals.waiting'))
    );

    session
      .table()
      .then((data) => {
        // What was kept is for the next that's opened.
        if (this.#closed) {
          return;
        }

        if (data === null) {
          throw new TypeError('There is no table to put a deal on.');
        }

        this.#data = data;
        this.#model = new TableModel(
          data,
          kept.last?.key === session.key &&
          kept.last.start === JSON.stringify(data.start)
            ? kept.last.put
            : data.start
        );
        kept.last = null;
        this.#changed(
          ...(['own', 'other', 'both'] as const).map((side) => `add:${side}`)
        );
      })
      // Whatever is wrong, the other answers are still there to give.
      .catch((error) => {
        console.error(error);
        this.#failure = { failure: 'closed', id: null };
        this.#draw();
        this.#focus('leave');
      });
  }

  /** Brings it to the front, for the Next Turn button. */
  show(): void {
    this.display(true);
  }

  // Closed without an answer, it keeps what was on it. Answered, the step has gone.
  override close(): void {
    if (this.#model !== null && !this.#answered) {
      this.#kept.last = {
        key: this.#session.key,
        put: this.#model.put(),
        start: JSON.stringify(this.#data!.start),
      };
    }

    this.#closed = true;
    super.close();
  }

  // Where there's a step behind it, that's shown again. Leading the talks this would end them, which is too much for one
  //  key with something on the table, or before it's known what is: it goes to the button that does.
  #escape(): void {
    const { leave } = this.#session;

    if (leave === null) {
      this.close();
    } else if (this.#model?.isEmpty()) {
      this.#say(leave);
    } else {
      this.#focus('leave');
    }
  }

  #say(answer: string): void {
    if (this.#answered) {
      return;
    }

    this.#answered = true;

    if (this.#session.answer(answer)) {
      this.close();
    }
  }

  // The first of these there is, or the window itself, so that its keys go on working.
  #focus(...keys: string[]): void {
    const keyed = [...this.#body.querySelectorAll<HTMLElement>('[data-key]')],
      found = keys
        .map((key) => keyed.find(({ dataset }) => dataset.key === key))
        .find((one) => one !== undefined && !one.hasAttribute('disabled'));

    (found ?? this.element()).focus();
  }

  #said(): HTMLElement {
    return s(
      '<div class="deals-said" aria-live="polite"></div>',
      ...this.#session.said().map(({ speaker, text }) => {
        return s(
          '<p></p>',
          ...(speaker === null
            ? []
            : [element('<strong></strong>', `${speaker}: `)]),
          document.createTextNode(text)
        );
      })
    );
  }

  // What's on the table from one side: each with how much, where it's an amount, and a button to take it off.
  #onTable(side: RowOffered['from'], title: string): HTMLElement {
    const model = this.#model!,
      rows = model.on(side);

    return rows.length === 0
      ? element('<p class="deals-nothing"></p>', t('Deals.nothing'))
      : s(
          '<ul class="deals-on"></ul>',
          ...rows.map((row) => {
            const name = rowName(row),
              item = s(
                `<li${
                  this.#failure?.id === row.id ||
                  this.#told?.wrong.includes(row.id)
                    ? ' class="deals-wrong"'
                    : this.#told?.changed.includes(row.id)
                    ? ' class="deals-changed"'
                    : ''
                }></li>`
              );

            if (row.amount === null) {
              item.append(element('<span></span>', name), ...this.#sizeOf(row));
            } else {
              const input = s<HTMLInputElement>(
                `<input type="number" min="1" step="1" inputmode="numeric">`
              );

              input.value = String(row.amount);
              input.dataset.key = `row:${row.id}`;
              input.setAttribute('aria-label', `${title}: ${name}`);
              this.#markAmount(input, row.id);

              if (row.most !== null) {
                input.max = String(row.most);
              }

              item.append(
                s(
                  '<label></label>',
                  input,
                  ...iconsOf(row),
                  element('<span></span>', name)
                ),
                ...(row.most === null
                  ? []
                  : [s('<small></small>', ...this.#mostOf(row))])
              );
              h(input, {
                // Not drawn again: that would take the caret from what's being typed.
                input: () => {
                  model.amount(row.id, input.valueAsNumber);
                  this.#failure = null;
                  this.#told = null;
                  this.#body
                    .querySelectorAll('.deals-wrong, .deals-changed')
                    .forEach((marked) =>
                      marked.classList.remove('deals-wrong', 'deals-changed')
                    );
                  this.#markAmount(input, row.id);
                  this.#drawActions();
                },
              });
            }

            const remove = named(
              '×',
              () => {
                model.remove(row.id);
                this.#changed(`add:${side}`);
              },
              { variant: 'quiet', className: 'deals-remove' }
            );

            if (row.amount === null) {
              remove.dataset.key = `row:${row.id}`;
            }

            remove.setAttribute(
              'aria-label',
              t('Deals.remove', { name, ...asText })
            );
            item.append(remove);

            return item;
          })
        );
  }

  // How much of `row` there is, in parts that each keep to a line: gold each turn with what its giver gains a turn, where
  //  it's known, and research by the turn.
  #mostOf(row: RowOffered): HTMLElement[] {
    const perTurn =
        row.from === 'both' ? null : this.#data?.perTurn?.[row.from] ?? null,
      part = (text: string): HTMLElement => element('<span></span>', text);

    return row.kind === 'JointResearchTerm'
      ? [part(t('Deals.of-each-turn', { count: row.most! }))]
      : row.kind === 'GoldEachTurnTerm' && perTurn !== null
      ? [
          part(t('Deals.of', { count: row.most! })),
          part(t('Deals.gaining', { count: perTurn })),
        ]
      : [part(t('Deals.of', { count: row.most! }))];
  }

  #markAmount(input: HTMLInputElement, id: string): void {
    if (this.#failure?.id === id || !this.#model!.isWhole(id)) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', 'deals-failure');
    } else {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
    }
  }

  // A city's size, after its name.
  #sizeOf(row: RowOffered): Node[] {
    return row.size === undefined
      ? []
      : [
          // A space that is read out, as the size is part of the city's name on a button.
          document.createTextNode(' '),
          element(
            '<span class="deals-size"></span>',
            t('Deals.size', { count: row.size })
          ),
        ];
  }

  // What can be added to one side: a button for a kind there is one of, and a list to open for any other.
  #toAdd(side: RowOffered['from']): HTMLElement {
    const model = this.#model!,
      add = (id: string): void => {
        model.add(id);
        this.#changed(`row:${id}`, `add:${side}`);
      },
      holder = s('<div class="deals-add"></div>');

    [...model.left(side)].forEach(([kind, groups]) => {
      const buttons = groups.map(({ row, left }) => {
        const made = named(
          left.length > 1
            ? t('Deals.several', {
                name: rowName(row),
                count: left.length,
                ...asText,
              })
            : rowName(row),
          () => add(left[0].id),
          {},
          iconsOf(row)
        );

        // Several of a name together have only their count, not each one's size.
        if (left.length === 1) {
          (made.querySelector('.btn-label') ?? made).append(
            ...this.#sizeOf(row)
          );
        }

        return made;
      });

      if (groups.length === 1) {
        holder.append(buttons[0]);

        return;
      }

      const key = `${side}:${kind}`,
        details = s<HTMLDetailsElement>(
          `<details${this.#open.has(key) ? ' open' : ''}></details>`,
          element('<summary></summary>', kindName(kind)),
          s('<div class="deals-choices"></div>', ...buttons)
        );

      h(details, {
        toggle: () =>
          details.open ? this.#open.add(key) : this.#open.delete(key),
      });
      holder.append(details);
    });

    (
      holder.querySelector('button, summary') as HTMLElement | null
    )?.setAttribute('data-key', `add:${side}`);

    return holder;
  }

  #side(side: RowOffered['from'], title: string): HTMLElement {
    return s(
      `<section class="deals-side deals-${side}" aria-labelledby="deals-${side}"></section>`,
      element(`<h3 id="deals-${side}"></h3>`, title),
      this.#onTable(side, title),
      ...this.#model!.on(side)
        .map(breaksWords)
        .filter((words): words is string => words !== null)
        .map((words, index) =>
          element(
            `<p class="deals-breaks" id="deals-breaks-${side}-${index}"></p>`,
            words
          )
        ),
      this.#toAdd(side)
    );
  }

  #changed(...focus: string[]): void {
    this.#failure = null;
    this.#told = null;
    this.#draw();
    this.#focus(...focus, 'put');
  }

  #draw(): void {
    const scrolled = this.#body.querySelector('.deals-talks')?.scrollTop ?? 0,
      data = this.#data;

    const talks = s(
      '<div class="deals-talks"></div>',
      this.#said(),
      ...(this.#model === null || data === null
        ? []
        : [
            s(
              '<div class="deals-sides"></div>',
              this.#side('own', t('Deals.own')),
              this.#side('other', this.#session.theirs)
            ),
            ...(data.both.length === 0
              ? []
              : [this.#side('both', t('Deals.both'))]),
          ])
    );

    this.#body.replaceChildren(talks, s('<div class="deals-actions"></div>'));
    this.#drawActions();
    talks.scrollTop = scrolled;
  }

  #drawActions(): void {
    const model = this.#model,
      data = this.#data,
      { answers, checked, leave, would } = this.#session,
      standing = model?.isStanding() === true,
      said = (id: string): HTMLButtonElement[] =>
        answers
          .filter((answer) => answer.id === id)
          .map(({ label }) =>
            named(label, () =>
              id === checked
                ? void this.#put(data?.standing?.put ?? [], true)
                : this.#say(id)
            )
          ),
      // With no table, every answer but the table itself is here.
      unplaced =
        data === null && this.#failure !== null
          ? answers.map(({ id }) => id).filter((id) => id !== leave)
          : [],
      leaving = leave === null ? [] : said(leave),
      putting = named(
        standing ? t('Deals.accept') : this.#session.put,
        () => void this.#put(model!.put(), model!.isStanding()),
        {
          variant: 'primary',
          disabled: model === null || model.isEmpty() || !model.isWhole(),
        }
      );

    const asking =
      would === undefined || model === null || standing
        ? []
        : [
            named(
              t('Deals.would', { context: model.only() }),
              () => void this.#ask(),
              {
                disabled: model.isEmpty() || !model.isWhole(),
              }
            ),
          ];

    asking.forEach((button) => {
      button.dataset.key = 'would';
    });
    putting.dataset.key = 'put';

    // What it breaks is read out with the button that does it.
    const breaks = [...this.#body.querySelectorAll('.deals-breaks')];

    if (breaks.length > 0) {
      putting.setAttribute(
        'aria-describedby',
        breaks.map(({ id }) => id).join(' ')
      );
    }

    leaving.forEach((button) => {
      button.dataset.key = 'leave';
    });

    this.#body.querySelector('.deals-actions')?.replaceChildren(
      ...(this.#failure === null
        ? []
        : [
            element(
              '<p class="deals-failure" id="deals-failure" role="alert"></p>',
              t(`Deals.failure.${this.#failure.failure}`, {
                defaultValue: t('Deals.failure.invalid'),
              })
            ),
          ]),
      ...(this.#failure !== null || model === null || model.isWhole()
        ? []
        : [
            element(
              '<p class="deals-failure" id="deals-failure" role="status"></p>',
              t('Deals.failure.amount')
            ),
          ]),
      ...(this.#told === null
        ? []
        : [
            element(
              '<p class="deals-told" role="status"></p>',
              this.#told.text
            ),
          ]),
      ...(model === null ? [] : [putting]),
      ...asking,
      // What they put is still there to be answered as it was.
      ...[standing ? null : data?.standing?.accept, data?.standing?.decline]
        .filter((id): id is string => typeof id === 'string')
        .flatMap(said),
      ...unplaced.flatMap(said),
      ...leaving,
      ...this.#others((data?.others ?? []).flatMap(said))
    );
  }

  // What else the talks have to say, which is none of the table's: kept out of its way, and open once it's opened.
  #others(buttons: HTMLElement[]): HTMLElement[] {
    if (buttons.length === 0) {
      return [];
    }

    const key = 'others',
      details = s<HTMLDetailsElement>(
        `<details${this.#open.has(key) ? ' open' : ''}></details>`,
        element('<summary></summary>', t('Deals.others')),
        s('<div class="deals-choices"></div>', ...buttons)
      );

    h(details, {
      toggle: () =>
        details.open ? this.#open.add(key) : this.#open.delete(key),
    });

    return [details];
  }

  // Passes on what `ask` is answered, unless the window has been closed meanwhile, and says why where it can't be. One at a
  //  time, and what's being answered is what was on the table.
  async #answerTo<Reply extends object>(
    ask: () => Promise<PutFailure | Reply>,
    answered: (reply: Reply) => void
  ): Promise<void> {
    if (this.#putting) {
      return;
    }

    this.#putting = true;
    this.#told = null;
    this.#body
      .querySelectorAll('.deals-side')
      .forEach((side) => side.setAttribute('inert', ''));

    try {
      const reply = await ask();

      // They may have left, or answered, while it was being asked.
      if (this.#closed || this.#answered) {
        return;
      }

      if (!('failure' in reply)) {
        this.#putting = false;
        answered(reply);

        return;
      }

      // The table itself has gone, and nothing on it is to blame.
      this.#failure =
        reply.failure === 'gone' && reply.id === null
          ? { failure: 'closed', id: null }
          : reply;
    } catch (error) {
      console.error(error);

      if (this.#closed || this.#answered) {
        return;
      }

      this.#failure = { failure: 'failed', id: null };
    }

    this.#putting = false;
    this.#draw();
    this.#focus(`row:${this.#failure.id}`, 'put');
  }

  #put(put: Put[], standing: boolean): Promise<void> {
    return this.#answerTo(
      () => this.#session.putOn(put, standing),
      ({ answer }: { answer: string }) => this.#say(answer)
    );
  }

  // Asks what would make it work. What would is put on the table in its place, to be proposed or changed again.
  #ask(): Promise<void> {
    const { ask, speaker } = this.#session.would!,
      data = this.#data!,
      put = this.#model!.put(),
      only = this.#model!.only(),
      rows = (['own', 'other', 'both'] as const).flatMap((side) =>
        this.#model!.on(side)
      ),
      namesOf = (ids: string[]): string =>
        theirWords(rows.filter(({ id }) => ids.includes(id)));

    return this.#answerTo(
      () => ask(put),
      (reply: WouldReply) => {
        const instead = reply.would === 'instead' ? reply.put : put,
          wrong = reply.would === 'never' ? reply.ids : [],
          // What they'd never take is said otherwise than what they'd never give, or sign.
          asked = wrong.filter(
            (id) => !this.#model!.on('own').some((row) => row.id === id)
          ),
          gone = put
            .filter(({ id }) => !instead.some((one) => one.id === id))
            .map(({ id }) => id),
          // What they would give less of than was asked for, as it is now.
          fewer = this.#model!.on('other').flatMap((row) => {
            const { amount = null } =
              instead.find(({ id }) => id === row.id) ?? {};

            return row.amount !== null && amount !== null && amount < row.amount
              ? [{ ...row, amount }]
              : [];
          }),
          text =
            reply.would === 'instead' && gone.length > 0
              ? t('Deals.would.instead-without', {
                  names: namesOf(gone),
                  ...asText,
                })
              : fewer.length > 0
              ? t('Deals.would.instead-fewer', {
                  names: theirWords(fewer),
                  ...asText,
                })
              : asked.length > 0
              ? t('Deals.would.never-to', {
                  names: namesOf(asked),
                  ...asText,
                })
              : wrong.length > 0
              ? t('Deals.would.never-take', {
                  names: namesOf(wrong),
                  ...asText,
                })
              : t(`Deals.would.${reply.would}`, {
                  // Only where it's the side with nothing on it that gives something now.
                  context:
                    instead.length > put.length &&
                    instead.every(
                      ({ id }) =>
                        put.some((one) => one.id === id) ||
                        data[only === 'own' ? 'other' : 'own'].some(
                          (row) => row.id === id
                        )
                    )
                      ? only
                      : undefined,
                });

        this.#failure = null;
        this.#model = new TableModel(data, instead);
        this.#told = {
          text: speaker === '' ? text : `${speaker}: ${text}`,
          changed: instead
            .filter(
              ({ id, amount }) =>
                !put.some((one) => one.id === id && one.amount === amount)
            )
            .map(({ id }) => id),
          wrong,
        };
        this.#draw();
        this.#focus(
          ...(['agreed', 'asks', 'instead'].includes(reply.would)
            ? ['put']
            : ['would'])
        );
      }
    );
  }
}

export default TableWindow;
