import type { Row } from '@civ-clone/deals/rows';
import { advanceName } from '@civ-clone/ui-client/lib/advances';
import { t } from 'i18next';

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
    ...asText,
    defaultValue: Object.values(aboutOf(row)).join(' ') || kindName(row.kind),
  });

/** `row` as part of a sentence: "50 gold", "the secret of Bronze Working". */
export const rowWords = (row: Row): string =>
  t(
    [
      // Asked of the other player, it's theirs.
      ...(row.from === 'other' ? [`Deals.words.${row.kind}-asked`] : []),
      `Deals.words.${row.kind}`,
    ],
    {
      ...aboutOf(row),
      count: row.amount ?? 1,
      ...asText,
      defaultValue:
        row.amount === null ? rowName(row) : `${row.amount} ${rowName(row)}`,
    }
  );

const list = (rows: Row[]): string => {
  const words = rows.map(rowWords);

  return words.length < 2
    ? words.join('')
    : t('Deals.and', {
        all: words.slice(0, -1).join(', '),
        last: words.at(-1),
        ...asText,
      });
};

/** `rows`, whoever gives them, one after another: "5 gold each turn and the loan of Iron (2)". */
export const listWords = (rows: Row[]): string => list(rows);

/** What whoever put `rows` says of them: what they give, what they ask for, and what both agree to. */
export const dealWords = (rows: Row[]): string => {
  const given = list(rows.filter(({ from }) => from === 'own')),
    asked = list(rows.filter(({ from }) => from === 'other')),
    both = list(rows.filter(({ from }) => from === 'both'));

  return t(
    `Deals.say.${[
      given === '' ? null : 'given',
      asked === '' ? null : 'asked',
      both === '' ? null : 'both',
    ]
      .filter((part) => part !== null)
      .join('-')}`,
    { asked, both, given, ...asText }
  );
};
