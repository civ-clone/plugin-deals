import type { PutFailure, RowOffered, TableData } from '@civ-clone/deals/rows';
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
  #body: HTMLElement;
  #context: TalksChoiceContext;
  #data: TableData | null = null;
  #model: TableModel | null = null;
  // The kinds whose lists are open, kept as the table is drawn again.
  #open = new Set<string>();
  #failure: PutFailure | null = null;
  #putting = false;

  constructor(context: TalksChoiceContext) {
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
        ...asText,
      }),
      body,
      {
        // With the rest of the talks behind it, it goes back to them. Leading the talks, it is them.
        canClose: !leaves,
        cancel: () => this.#leave(),
        classes: ['negotiation', 'deals-window'],
      }
    );

    this.#answer = context.answer;
    this.#body = body;
    this.#context = context;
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
        if (data === null) {
          throw new TypeError('There is no table at this point in the talks.');
        }

        this.#data = data;
        this.#model = new TableModel(data);
        this.#draw();
      })
      // Whatever is wrong, the other answers are still there to give.
      .catch((error) => {
        console.error(error);
        this.#failure = { failure: 'gone', id: null };
        this.#draw();
      });
  }

  /** Brings it to the front, for the Next Turn button. */
  show(): void {
    this.display(true);
  }

  #leave(): void {
    const leave = this.#leaving();

    if (leave === null) {
      this.close();

      return;
    }

    this.#answer(leave);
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
  #onTable(side: RowOffered['from']): HTMLElement {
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
              input.dataset.key = `amount:${row.id}`;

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

            remove.setAttribute(
              'aria-label',
              t('Deals.remove', { name, ...asText })
            );
            item.append(remove);

            return item;
          })
        );
  }

  // What can be added to one side: a button for a kind there is one of, and a list to open for any other.
  #toAdd(side: RowOffered['from']): HTMLElement {
    const model = this.#model!,
      add = (id: string): void => {
        model.add(id);
        this.#changed(`amount:${id}`, `add:${side}`);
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
      `<section class="deals-side deals-${side}"></section>`,
      element('<h3></h3>', title),
      this.#onTable(side),
      this.#toAdd(side)
    );
  }

  #changed(...focus: string[]): void {
    this.#failure = null;
    this.#draw();

    const keyed = [...this.#body.querySelectorAll<HTMLElement>('[data-key]')];

    focus
      .map((key) => keyed.find(({ dataset }) => dataset.key === key))
      .find((found) => found !== undefined)
      ?.focus();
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
              this.#answer(id)
            )
          );

    this.#body.querySelector('.deals-actions')?.replaceChildren(
      ...(this.#failure === null
        ? []
        : [
            element(
              '<p class="deals-failure" role="alert"></p>',
              t(`Deals.failure.${this.#failure.failure}`, {
                defaultValue: t('Deals.failure.invalid'),
              })
            ),
          ]),
      ...(model === null
        ? []
        : [
            named(
              standing ? t('Deals.accept') : t('Deals.put'),
              () => void this.#put(),
              {
                variant: 'primary',
                disabled: this.#putting || model.isEmpty() || !model.isWhole(),
              }
            ),
          ]),
      // What they put is still there to be answered as it was.
      ...[standing ? null : data?.standing?.accept, data?.standing?.decline]
        .filter((id): id is string => typeof id === 'string')
        .flatMap(said),
      ...(leave === null ? [] : said(leave)),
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
    this.#failure = null;
    this.#drawActions();

    try {
      const reply = await this.#context.transport.request(
        new PluginRequest<PutFailure | { answer: string }>('deals:put', {
          choiceId: this.#context.choice.id,
          put: this.#model!.put(),
        })
      );

      if ('answer' in reply) {
        this.#answer(reply.answer);

        return;
      }

      this.#failure = reply;
    } catch (error) {
      console.error(error);
      this.#failure = { failure: 'gone', id: null };
    }

    this.#putting = false;
    this.#draw();
  }
}

export default TableWindow;
