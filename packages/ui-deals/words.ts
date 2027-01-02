import type { OfferedTold } from '@civ-clone/deals/between';
import type { Row, RowOffered } from '@civ-clone/deals/rows';
import { advanceName } from '@civ-clone/ui-client/lib/advances';
import { Registry } from '@civ-clone/ui-platform/lib/registry';
import { t } from 'i18next';

/**
 * What a game calls a term otherwise than the rest do, by the term's class: the i18next context its words are kept
 *  under (`Deals.name.RightOfPassageTerm_open-borders`).
 */
export const termContexts = new Registry<string>('name for a term');

// Set as text, never as markup.
const asText = { interpolation: { escapeValue: false } };

// What each of a term's keys names, where the renderer has a name for it.
const named: {
  [key: string]: (name: string, about: Row['about']) => string;
} = {
  advance: (name) => advanceName(name),
  against: (name) =>
    t(`${name}.plural`, { defaultValue: name, ns: 'civilization' }),
  with: (name) =>
    t(`${name}.plural`, { defaultValue: name, ns: 'civilization' }),
  // As its name is said in the player's language.
  city: (name, { cityFounder }) =>
    t('Generic.city-name', { civilization: cityFounder, name, ...asText }),
  resource: (name) => t(`Civilopedia.name.${name}`, { defaultValue: name }),
  unit: (name) => t(`${name}.name`, { defaultValue: name, ns: 'unit' }),
};

const aboutOf = (row: Pick<Row, 'about'>): { [key: string]: string } =>
  Object.fromEntries(
    Object.entries(row.about).map(([key, name]) => [
      key,
      named[key]?.(name, row.about) ?? name,
    ])
  );

/** What kind of thing `row` is, as the heading of a list of them. */
export const kindName = (kind: string): string =>
  t(`Deals.kind.${kind}`, { defaultValue: kind });

/** `row` on its own: "Bronze Working", "a Trireme", "Gold". */
export const rowName = (row: Pick<Row, 'about' | 'kind'>): string =>
  t(`Deals.name.${row.kind}`, {
    ...aboutOf(row),
    context: termContexts.get(row.kind),
    ...asText,
    defaultValue: Object.values(aboutOf(row)).join(' ') || kindName(row.kind),
  });

/**
 * `row` as part of a sentence: "50 gold", "the secret of Bronze Working". What's the other player's is theirs where they
 *  are spoken of, and yours where they are spoken to.
 */
export const rowWords = (row: Row, ofThem = false): string =>
  t(
    [
      ...(row.from === 'other'
        ? [`Deals.words.${row.kind}-${ofThem ? 'theirs' : 'asked'}`]
        : []),
      `Deals.words.${row.kind}`,
    ],
    {
      ...aboutOf(row),
      context: termContexts.get(row.kind),
      count: row.amount ?? 1,
      ...asText,
      defaultValue:
        row.amount === null ? rowName(row) : `${row.amount} ${rowName(row)}`,
    }
  );

const list = (rows: Row[], ofThem = false): string => {
  const words = rows.map((row) => rowWords(row, ofThem));

  return words.length < 2
    ? words.join('')
    : t('Deals.and', {
        all: words.slice(0, -1).join(', '),
        last: words.at(-1),
        ...asText,
      });
};

// `rows` by who gives them, said one of the ways there are by which of them there's anything from.
const sayAs = (
  how: string,
  rows: Row[],
  giver: 'other' | 'own',
  ofThem = false
): string => {
  const asker = giver === 'own' ? 'other' : 'own',
    said = (['given', 'asked', 'both'] as const).map(
      (part): [string, string] => [
        part,
        list(
          rows.filter(
            ({ from }) =>
              from === { given: giver, asked: asker, both: 'both' }[part]
          ),
          ofThem
        ),
      ]
    );

  return t(
    `Deals.${how}.${said
      .filter(([, words]) => words !== '')
      .map(([part]) => part)
      .join('-')}`,
    { ...Object.fromEntries(said), ...asText }
  );
};

/** What the player is warned of before they agree to `row`, or `null` where it breaks nothing. */
export const breaksWords = ({ breaks = [] }: RowOffered): string | null => {
  const names = breaks.map((name) =>
    t(`${name}.plural`, { defaultValue: name, ns: 'civilization' })
  );

  return names.length === 0
    ? null
    : t('Deals.breaks', { nations: names.join(', '), ...asText });
};

/** `rows`, whoever gives them, one after another, as the player is told of them: "5 gold each turn and their map". */
export const listWords = (rows: Row[]): string => list(rows, true);

/** `rows` as the other player says them: what they give is "our city", and what they'd be given is "your city". */
export const theirWords = (rows: Row[]): string =>
  list(
    rows.map((row) => ({
      ...row,
      from: ({ own: 'other', other: 'own', both: 'both' } as const)[row.from],
    }))
  );

/** What whoever put `rows` says of them: what they give, what they ask for, and what both agree to. */
export const dealWords = (rows: Row[]): string => sayAs('say', rows, 'own');

/** What is on an offer, to go in a sentence about whoever sent it: "50 gold for the secret of Bronze Working". */
export const offeredWords = ({ ours, rows }: OfferedTold): string =>
  sayAs('offered', rows, ours ? 'own' : 'other', true);
