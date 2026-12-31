"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.countersigned = void 0;
/** `treaty` as the other player signs it: the same one, against the same third player where it's against somebody. */
const countersigned = (treaty) => new treaty.constructor(treaty.to(), treaty.from(), ...('against' in treaty
    ? [treaty.against()]
    : []));
exports.countersigned = countersigned;
exports.default = exports.countersigned;
//# sourceMappingURL=countersigned.js.map