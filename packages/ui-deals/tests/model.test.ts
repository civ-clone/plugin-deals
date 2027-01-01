import type { RowOffered, TableData } from '@civ-clone/deals/rows';
import TableModel from '../model';
import { expect } from 'chai';

const row = (
    kind: string,
    key: string,
    from: RowOffered['from'],
    { most = null as number | null, amount = null as number | null } = {},
    about: { [key: string]: string } = {}
  ): RowOffered => ({
    id: `${kind}:${from}:${key}`,
    kind,
    from,
    about,
    amount,
    most,
  }),
  table = (changes: Partial<TableData> = {}): TableData => ({
    own: [
      row('GoldTerm', '', 'own', { amount: 1, most: 30 }),
      row('UnitTerm', 'a', 'own', {}, { unit: 'Trireme' }),
      row('UnitTerm', 'b', 'own', {}, { unit: 'Trireme' }),
      row('UnitTerm', 'c', 'own', {}, { unit: 'Legion' }),
    ],
    other: [row('GoldTerm', '', 'other', { amount: 1 })],
    both: [row('PeaceTerm', '', 'both')],
    start: [],
    standing: null,
    others: [],
    ...changes,
  });

describe('the table as it is put together', (): void => {
  it('adds and takes off, and starts an amount at no more than there is', (): void => {
    const model = new TableModel(table());

    expect([model.isEmpty(), model.isWhole()]).eql([true, true]);
    model.add('GoldTerm:own:');
    model.add('GoldTerm:other:');
    model.add('PeaceTerm:both:');
    model.add('nothing');
    expect(model.put()).eql([
      { id: 'GoldTerm:own:', amount: 30 },
      { id: 'GoldTerm:other:', amount: 50 },
      { id: 'PeaceTerm:both:' },
    ]);
    model.remove('GoldTerm:other:');
    expect(model.on('other')).eql([]);
    expect(model.on('own').map(({ amount }) => amount)).eql([30]);
  });

  it('starts a kind it knows nothing of at a few, or at what there is if that’s fewer', (): void => {
    const lent = (key: string, most: number | null) =>
        row('ResourceTerm', key, 'other', { amount: 1, most }),
      model = new TableModel(
        table({ other: [lent('a', null), lent('b', 9), lent('c', 3)] })
      );

    ['a', 'b', 'c'].forEach((key) => model.add(`ResourceTerm:other:${key}`));
    expect(model.on('other').map(({ amount }) => amount)).eql([4, 4, 3]);
  });

  it('won’t have an amount that isn’t whole, or is more than there is', (): void => {
    const model = new TableModel(table());

    model.add('GoldTerm:own:');
    expect(
      [1, 30, 31, 0, -1, 1.5, NaN].map((amount) => {
        model.amount('GoldTerm:own:', amount);

        return model.isWhole();
      })
    ).eql([true, true, false, false, false, false, false]);
  });

  it('shows two that read the same as one, until both are on it', (): void => {
    const model = new TableModel(table()),
      units = () =>
        (model.left('own').get('UnitTerm') ?? []).map(({ row, left }) => [
          row.about.unit,
          left.length,
        ]);

    expect(units()).eql([
      ['Trireme', 2],
      ['Legion', 1],
    ]);
    model.add('UnitTerm:own:a');
    expect(units()).eql([
      ['Trireme', 1],
      ['Legion', 1],
    ]);
    model.add('UnitTerm:own:b');
    expect(units()).eql([['Legion', 1]]);
  });

  it('says which side gives all there is, where only one does', (): void => {
    const model = new TableModel(table()),
      seen = [model.only()];

    model.add('GoldTerm:own:');
    seen.push(model.only());
    model.add('PeaceTerm:both:');
    seen.push(model.only());
    model.remove('PeaceTerm:both:');
    model.add('GoldTerm:other:');
    seen.push(model.only());
    model.remove('GoldTerm:own:');
    seen.push(model.only());

    expect(seen).eql([undefined, 'own', undefined, undefined, 'other']);
  });

  it('is agreed to only while it is as the other player put it', (): void => {
    const start = [
        { id: 'GoldTerm:own:', amount: 20 },
        { id: 'PeaceTerm:both:' },
      ],
      model = new TableModel(
        table({
          start,
          standing: { put: start, accept: 'yes', decline: 'no' },
        })
      );

    expect(model.isStanding()).equal(true);
    model.amount('GoldTerm:own:', 19);
    expect(model.isStanding()).equal(false);
    model.amount('GoldTerm:own:', 20);
    expect(model.isStanding()).equal(true);
    model.remove('PeaceTerm:both:');
    expect(model.isStanding()).equal(false);

    // A deal of the player's own, refused, is there to be changed.
    expect(new TableModel(table({ start })).isStanding()).equal(false);
  });
});
