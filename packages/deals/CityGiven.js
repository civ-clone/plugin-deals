"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.citiesGiven = exports.CityGivenRegistry = exports.CityGiven = void 0;
const DataObject_1 = require("@civ-clone/core-data-object/DataObject");
const EntityRegistry_1 = require("@civ-clone/core-registry/EntityRegistry");
const Extension_1 = require("@civ-clone/core-game/Extension");
/** That a player gave a city away on a deal. */
class CityGiven extends DataObject_1.DataObject {
    constructor(by, city) {
        super();
        this._by = by;
        this._city = city;
        this.addKey('by', 'city');
    }
    by() {
        return this._by;
    }
    city() {
        return this._city;
    }
}
exports.CityGiven = CityGiven;
/** Every city given away on a deal in a game, once for each player who has. */
class CityGivenRegistry extends EntityRegistry_1.EntityRegistry {
    constructor() {
        super(CityGiven);
    }
    /** Whether `player` has given `city` away before. */
    has(player, city) {
        return this.entries().some((given) => given.by() === player && given.city() === city);
    }
}
exports.CityGivenRegistry = CityGivenRegistry;
/** A game's cities given away on deals, saved with it. */
exports.citiesGiven = (0, Extension_1.defineExtension)('deals:cities-given', {
    create: () => new CityGivenRegistry(),
    disposition: 'state',
});
exports.default = CityGiven;
//# sourceMappingURL=CityGiven.js.map