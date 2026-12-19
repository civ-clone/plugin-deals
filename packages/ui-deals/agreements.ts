import type { Agreed } from '@civ-clone/deals/agreed';
import type { Row } from '@civ-clone/deals/rows';
import type { ShownLine } from '@civ-clone/ui-client/lib/shownLines';
import { listWords, rowWords } from './words';
import { civilizationPlural } from '@civ-clone/ui-client/lib/names';
import plainText from '@civ-clone/ui-platform/lib/plainText';
import { t } from 'i18next';

// What we give first, whoever put the deal.
const sides = ['own', 'other', 'both'] as const;

/**
 * The Agreements report: each one running, with what is given for how much longer, and a way to break it off, or where
 *  there's none just now (`breakOff` is null), when there is.
 */
export const agreementLines = (
  agreements: Agreed[],
  breakOff: ((id: string) => void) | null
): ShownLine[] =>
  agreements.length === 0
    ? [{ kind: 'text', text: t('Deals.agreements.none') }]
    : [
        ...(breakOff === null
          ? [
              {
                kind: 'text',
                text: t('Deals.agreements.not-now'),
              } as ShownLine,
            ]
          : []),
        ...agreements.flatMap(({ id, rows, with: other }): ShownLine[] => {
          const nation = civilizationPlural(other);

          return [
            {
              kind: 'heading',
              text: plainText('Deals.agreements.with', { nation }),
            },
            ...sides
              .flatMap((side) => rows.filter(({ from }) => from === side))
              .map(
                (row): ShownLine => ({
                  kind: 'fact',
                  label: plainText(`Deals.agreements.${row.from}`, { nation }),
                  value: plainText('Deals.agreements.row', {
                    what: rowWords(row),
                    count: row.left,
                  }),
                })
              ),
            ...(breakOff === null
              ? []
              : [
                  {
                    kind: 'command',
                    label: t('Deals.agreements.break-off'),
                    run: () => breakOff(id),
                    confirm: {
                      title: t('Deals.agreements.break-off'),
                      body: plainText('Deals.agreements.sure', { nation }),
                    },
                  } as ShownLine,
                ]),
          ];
        }),
      ];

/** What `agreements` come to in gold each turn, for what the treasury gains: nothing with none of it in them. */
export const agreementsGold = (
  agreements: Pick<Agreed, 'gold'>[]
): { label: string; perTurn: number } | null => {
  const perTurn = agreements.reduce((total, { gold }) => total + gold, 0);

  return perTurn === 0 ? null : { label: t('Deals.agreements.title'), perTurn };
};

/** What each side gave, as the notice of an agreement's end says it: a sentence for each. */
export const noticeFormat = (rows: unknown): string =>
  sides
    .map((from) => ({
      from,
      given: (rows as Row[]).filter((row) => row.from === from),
    }))
    .filter(({ given }) => given.length > 0)
    .map(({ from, given }) =>
      plainText(`Deals.agreements.gave-${from}`, { what: listWords(given) })
    )
    .join(' ');
