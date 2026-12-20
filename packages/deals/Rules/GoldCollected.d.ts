import Player from '@civ-clone/core-player/Player';
import Rule from '@civ-clone/core-rule/Rule';
/**
 * Whether `player`'s treasury gets their cities' gold and pays for their upkeep, as their yields show it: not under a
 *  rule set's Anarchy that collects no taxes. Every rule must say it does.
 */
export declare class GoldCollected extends Rule<[player: Player], boolean> {}
export default GoldCollected;
