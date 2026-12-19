import City from '@civ-clone/core-city/City';
import { DataObject } from '@civ-clone/core-data-object/DataObject';
import { EntityRegistry } from '@civ-clone/core-registry/EntityRegistry';
import Player from '@civ-clone/core-player/Player';
import { defineExtension } from '@civ-clone/core-game/Extension';

/** That a player gave a city away on a deal. */
export class CityGiven extends DataObject {
  private _by: Player;
  private _city: City;

  constructor(by: Player, city: City) {
    super();

    this._by = by;
    this._city = city;

    this.addKey('by', 'city');
  }

  by(): Player {
    return this._by;
  }

  city(): City {
    return this._city;
  }
}

/** Every city given away on a deal in a game, once for each player who has. */
export class CityGivenRegistry extends EntityRegistry<CityGiven> {
  constructor() {
    super(CityGiven);
  }

  /** Whether `player` has given `city` away before. */
  has(player: Player, city: City): boolean {
    return this.entries().some(
      (given) => given.by() === player && given.city() === city
    );
  }
}

/** A game's cities given away on deals, saved with it. */
export const citiesGiven = defineExtension('deals:cities-given', {
  create: () => new CityGivenRegistry(),
  disposition: 'state',
});

export default CityGiven;
