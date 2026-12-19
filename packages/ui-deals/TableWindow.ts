import type {
  Put,
  PutFailure,
  RowOffered,
  TableData,
} from '@civ-clone/deals/rows';
import {
  interactionLabel,
  negotiationLine,
  playerName,
} from '@civ-clone/ui-client/lib/interactionLabels';
import type { Interactions } from '@civ-clone/ui-protocol/types';
import PluginRequest from '@civ-clone/ui-protocol/Requests/PluginRequest';
import TableModel from './model';
import type { TalksChoiceContext } from '@civ-clone/ui-client/lib/talksChoices';
import Window from '@civ-clone/ui-component-window/Window';
import { button } from '@civ-clone/ui-component-button/button';
import { h } from '@civ-clone/ui-widgets/lib/html';
import { kindName, rowName } from './words';
import { s } from '@dom111/element';
import { t } from 'i18next';

const asText = { interpolation: { escapeValue: false } };

// How many of the last things said are shown over the table.
const LINES = 3;

/**
 * What was on the last table closed without an answer, for the same step's to start with when it's opened again. Each
 *  game has its own (`page.ts`), as another's steps may have the same ids.
 */
export type Kept = { last: { choiceId: string; put: Put[] } | null };

const element = <T extends HTMLElement = HTMLElement>(
  html: string,
  text: string
): T => {
  const made = s<T>(html);

  made.textContent = text;

  return made;
};

// A button whose label is text from the game.
const named = (
  label: string,
  press: () => void,
  options: Parameters<typeof button>[1] = {}
): HTMLButtonElement => {
  const made = button('', options),
    holder = made.querySelector('.btn-label') ?? made;

  holder.textContent = label;

  return h(made, { click: press });
};

/**
 * The table: what the player gives on one side, what they ask for on the other, and the treaties between them. Deals are
 *  put from here, the other player's agreed to, and the talks ended. What can be put, and whether it was, is the
 *  worker's to say.
 */
export class TableWindow extends Window {
  #answer: TalksChoiceContext['answer'];
  #answered = false;
  #closed = false;
  #body: HTMLElement;
  #context: TalksChoiceContext;
  #kept: Kept;
  #data: TableData | null = null;
  #model: TableModel | null = null;
  // The kinds whose lists are open, kept as the table is drawn again.
  #open = new Set<string>();
  // Why a deal couldn't be put, or that there's no table to put one on.
  #failure: PutFailure | { failure: 'closed' | 'failed'; id: null } | null =
    null;
  // A second press while the first is being answered does nothing. The button isn't disabled, which would lose the focus.
  #putting = false;

  constructor(context: TalksChoiceContext, kept: Kept = { last: null }) {
    const body = s('<div class="deals-table"></div>'),
      { negotiation, us } = context,
      them =
        negotiation?.players?.find((player) => player.id !== us?.id) ?? null,
      leaves = context.choices.some(
        ({ value }) => (value as Interactions)._ === 'Terminate'
      );

    super(
      t('Deals.title', {
        leader: them === null ? '' : playerName(them),
      }),
      body,
      {
        // With the rest of the talks behind it, it goes back to them. Leading the talks, it is them.
        canClose: !leaves,
        cancel: () => this.#escape(),
        classes: ['negotiation', 'deals-window'],
      }
    );

    this.#answer = context.answer;
    this.#body = body;
    this.#context = context;
    this.#kept = kept;
    this.#body.append(
      element('<p class="deals-waiting"></p>', t('Deals.waiting'))
    );

    context.transport
      .request(
        new PluginRequest<TableData | null>('deals:table', {
          choiceId: context.choice.id,
        })
      )
      .then((data) => {
        // What was kept is for the next that's opened.
        if (this.#closed) {
          return;
        }

        if (data === null) {
          throw new TypeError('There is no table at this point in the talks.');
        }

        this.#data = data;
        this.#model = new TableModel(
          data,
          kept.last?.choiceId === context.choice.id ? kept.last.put : data.start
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
        choiceId: this.#context.choice.id,
        put: this.#model.put(),
      };
    }

    this.#closed = true;
    super.close();
  }

  // Where there's a step behind it, that's shown again. Leading the talks this would end them, which is too much for one
  //  key with something on the table, or before it's known what is: it goes to the button that does.
  #escape(): void {
    const leave = this.#leaving();

    if (leave === null) {
      this.close();
    } else if (this.#model?.isEmpty()) {
      this.#say(leave);
    } else {
      this.#focus('leave');
    }
  }

  #say(choiceId: string): void {
    if (this.#answered) {
      return;
    }

    this.#answered = true;
    this.#answer(choiceId);
  }

  // The first of these there is, or the window itself, so that its keys go on working.
  #focus(...keys: string[]): void {
    const keyed = [...this.#body.querySelectorAll<HTMLElement>('[data-key]')],
      found = keys
        .map((key) => keyed.find(({ dataset }) => dataset.key === key))
        .find((one) => one !== undefined && !one.hasAttribute('disabled'));

    (found ?? this.element()).focus();
  }

  #leaving(): string | null {
    return (
      this.#context.choices.find(
        ({ value }) => (value as Interactions)._ === 'Terminate'
      )?.id ?? null
    );
  }

  #said(): HTMLElement {
    const { negotiation, us } = this.#context;

    return s(
      '<div class="deals-said" aria-live="polite"></div>',
      ...(negotiation?.interactions ?? []).slice(-LINES).map((interaction) => {
        const { speaker, text } = negotiationLine(interaction, us);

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
                  this.#failure?.id === row.id ? ' class="deals-wrong"' : ''
                }></li>`
              );

            if (row.amount === null) {
              item.append(element('<span></span>', name));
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
                s('<label></label>', input, element('<span></span>', name)),
                ...(row.most === null
                  ? []
                  : [
                      element(
                        '<small></small>',
                        t('Deals.of', { count: row.most })
                      ),
                    ])
              );
              h(input, {
                // Not drawn again: that would take the caret from what's being typed.
                input: () => {
                  model.amount(row.id, input.valueAsNumber);
                  this.#failure = null;
                  item.classList.remove('deals-wrong');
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

  #markAmount(input: HTMLInputElement, id: string): void {
    if (this.#failure?.id === id || !this.#model!.isWhole(id)) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', 'deals-failure');
    } else {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
    }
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
      const buttons = groups.map(({ row, left }) =>
        named(
          left.length > 1
            ? t('Deals.several', {
                name: rowName(row),
                count: left.length,
                ...asText,
              })
            : rowName(row),
          () => add(left[0].id)
        )
      );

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
      this.#toAdd(side)
    );
  }

  #changed(...focus: string[]): void {
    this.#failure = null;
    this.#draw();
    this.#focus(...focus, 'put');
  }

  #draw(): void {
    const scrolled = this.#body.querySelector('.deals-talks')?.scrollTop ?? 0,
      data = this.#data,
      them = this.#context.negotiation?.players?.find(
        (player) => player.id !== this.#context.us?.id
      );

    const talks = s(
      '<div class="deals-talks"></div>',
      this.#said(),
      ...(this.#model === null || data === null
        ? []
        : [
            s(
              '<div class="deals-sides"></div>',
              this.#side('own', t('Deals.own')),
              this.#side(
                'other',
                t('Deals.other', {
                  leader: them === undefined ? '' : playerName(them),
                  ...asText,
                })
              )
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
      { choices } = this.#context,
      standing = model?.isStanding() === true,
      leave = this.#leaving(),
      said = (id: string): HTMLButtonElement[] =>
        choices
          .filter((choice) => choice.id === id)
          .map((choice) =>
            named(interactionLabel(choice.value as Interactions, true), () =>
              this.#say(id)
            )
          ),
      // With no table, every answer but the table itself is here.
      unplaced =
        data === null && this.#failure !== null
          ? choices
              .map(({ id }) => id)
              .filter((id) => id !== this.#context.choice.id && id !== leave)
          : [],
      leaving = leave === null ? [] : said(leave),
      putting = named(
        standing ? t('Deals.accept') : t('Deals.put'),
        () => void this.#put(),
        {
          variant: 'primary',
          disabled: model === null || model.isEmpty() || !model.isWhole(),
        }
      );

    putting.dataset.key = 'put';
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
      ...(model === null ? [] : [putting]),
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

  async #put(): Promise<void> {
    if (this.#putting) {
      return;
    }

    this.#putting = true;
    // What's being answered is what was on it.
    this.#body
      .querySelectorAll('.deals-side')
      .forEach((side) => side.setAttribute('inert', ''));

    try {
      const reply = await this.#context.transport.request(
        new PluginRequest<PutFailure | { answer: string }>('deals:put', {
          choiceId: this.#context.choice.id,
          put: this.#model!.put(),
        })
      );

      if (this.#closed) {
        return;
      }

      if ('answer' in reply) {
        this.#say(reply.answer);

        return;
      }

      // The table itself has gone, and nothing on it is to blame.
      this.#failure =
        reply.failure === 'gone' && reply.id === null
          ? { failure: 'closed', id: null }
          : reply;
    } catch (error) {
      console.error(error);

      if (this.#closed) {
        return;
      }

      this.#failure = { failure: 'failed', id: null };
    }

    this.#putting = false;
    this.#draw();
    this.#focus(`row:${this.#failure.id}`, 'put');
  }
}

export default TableWindow;
