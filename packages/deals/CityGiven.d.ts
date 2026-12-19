import City from '@civ-clone/core-city/City';
import { DataObject } from '@civ-clone/core-data-object/DataObject';
import { EntityRegistry } from '@civ-clone/core-registry/EntityRegistry';
import Player from '@civ-clone/core-player/Player';
/** That a player gave a city away on a deal. */
export declare class CityGiven extends DataObject {
  private _by;
  private _city;
  constructor(by: Player, city: City);
  by(): Player;
  city(): City;
}
/** Every city given away on a deal in a game, once for each player who has. */
export declare class CityGivenRegistry extends EntityRegistry<CityGiven> {
  constructor();
  /** Whether `player` has given `city` away before. */
  has(player: Player, city: City): boolean;
}
/** A game's cities given away on deals, saved with it. */
export declare const citiesGiven: import('@civ-clone/core-game/Extension').Extension<CityGivenRegistry>;
export default CityGiven;
