import type { Put, RowOffered, TableData } from '@civ-clone/deals/rows';

/** Rows that read the same, such as two of the same unit, shown as one with how many are left to add. */
export type Group = { row: RowOffered; left: RowOffered[] };

const reads = ({ kind, about, from }: RowOffered): string =>
  JSON.stringify([kind, from, about]);

/** What's on the table as the player puts it together: which rows, and how much of each that's an amount. */
export class TableModel {
  readonly #data: TableData;
  readonly #rows: Map<string, RowOffered>;
  readonly #on = new Map<string, number | null>();

  /** `put` is what it starts with. */
  constructor(data: TableData, put: Put[] = data.start) {
    this.#data = data;
    this.#rows = new Map(
      [...data.own, ...data.other, ...data.both].map((row) => [row.id, row])
    );
    put.forEach(({ id, amount }) => this.#set(id, amount ?? null));
  }

  #set(id: string, amount: number | null): void {
    const row = this.#rows.get(id);

    if (row !== undefined) {
      this.#on.set(id, row.amount === null ? null : amount);
    }
  }

  /** What's on the table from `side`, in the order it was added. */
  on(side: RowOffered['from']): (RowOffered & { amount: number | null })[] {
    return [...this.#on]
      .map(([id, amount]) => ({ ...this.#rows.get(id)!, amount }))
      .filter(({ from }) => from === side);
  }

  /** What can still be added from `side`, by its kind. */
  left(side: RowOffered['from']): Map<string, Group[]> {
    const kinds = new Map<string, Map<string, Group>>();

    this.#data[side]
      .filter(({ id }) => !this.#on.has(id))
      .forEach((row) => {
        const groups = kinds.get(row.kind) ?? new Map<string, Group>(),
          group = groups.get(reads(row)) ?? { row, left: [] };

        group.left.push(row);
        groups.set(reads(row), group);
        kinds.set(row.kind, groups);
      });

    return new Map(
      [...kinds].map(([kind, groups]) => [kind, [...groups.values()]])
    );
  }

  /** Puts `id` on the table: an amount starts at a few, or all there is if that's less. */
  add(id: string): void {
    const row = this.#rows.get(id);

    if (row === undefined || this.#on.has(id)) {
      return;
    }

    this.#set(
      id,
      row.amount === null
        ? null
        : Math.min(STARTS_AT[row.kind] ?? A_FEW, row.most ?? Infinity)
    );
  }

  remove(id: string): void {
    this.#on.delete(id);
  }

  amount(id: string, amount: number): void {
    if (this.#on.has(id)) {
      this.#set(id, amount);
    }
  }

  isEmpty(): boolean {
    return this.#on.size === 0;
  }

  /** The side that gives all there is on the table, where only one does and there's no treaty with it. */
  only(): 'other' | 'own' | undefined {
    const [own, other, both] = (['own', 'other', 'both'] as const).map(
      (side) => this.on(side).length > 0
    );

    return both || own === other ? undefined : own ? 'own' : 'other';
  }

  /** Whether every amount on it is one that can be put, or the one of `only`. */
  isWhole(only: string | null = null): boolean {
    return [...this.#on].every(([id, amount]) => {
      if (only !== null && id !== only) {
        return true;
      }

      const row = this.#rows.get(id)!;

      return (
        row.amount === null ||
        (Number.isInteger(amount) &&
          amount! >= 1 &&
          amount! <= (row.most ?? 1e6))
      );
    });
  }

  put(): Put[] {
    return [...this.#on].map(([id, amount]) =>
      amount === null ? { id } : { id, amount }
    );
  }

  /** Whether it's still as the other player put it, so putting it is agreeing to it. */
  isStanding(): boolean {
    const { accept, put } = this.#data.standing ?? { accept: null, put: [] };

    return (
      accept !== null &&
      !this.isEmpty() &&
      put.length === this.#on.size &&
      put.every(
        ({ id, amount }) =>
          this.#on.has(id) && this.#on.get(id) === (amount ?? null)
      )
    );
  }
}

// What an amount starts at where its kind has none of its own below, such as a resource another add-on lends.
const A_FEW = 4,
  // What an amount starts at, by its kind.
  STARTS_AT: { [kind: string]: number } = {
    GoldEachTurnTerm: 2,
    GoldTerm: 50,
    JointResearchTerm: 2,
  };

export default TableModel;
