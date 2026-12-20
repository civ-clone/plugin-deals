"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.kindsIn = exports.lookForDeals = exports.dealBetween = exports.sameDeal = exports.replyWith = exports.ownFailure = exports.blankIn = exports.wouldTake = exports.wouldGive = exports.registerTable = exports.AGREED = exports.giveFor = exports.breakOffById = exports.agreedFor = exports.agreedBy = exports.BreakOffAgreement = exports.worthOf = exports.trustIn = exports.judge = exports.counterTo = exports.withAmount = exports.amountOf = exports.aboutOf = exports.TableDeal = void 0;
require("./registerRules");
__exportStar(require("./Rules"), exports);
var TableDeal_1 = require("./TableDeal");
Object.defineProperty(exports, "TableDeal", { enumerable: true, get: function () { return TableDeal_1.TableDeal; } });
var amounts_1 = require("./amounts");
Object.defineProperty(exports, "aboutOf", { enumerable: true, get: function () { return amounts_1.aboutOf; } });
Object.defineProperty(exports, "amountOf", { enumerable: true, get: function () { return amounts_1.amountOf; } });
Object.defineProperty(exports, "withAmount", { enumerable: true, get: function () { return amounts_1.withAmount; } });
var counter_1 = require("./counter");
Object.defineProperty(exports, "counterTo", { enumerable: true, get: function () { return counter_1.counterTo; } });
var judge_1 = require("./judge");
Object.defineProperty(exports, "judge", { enumerable: true, get: function () { return judge_1.judge; } });
var worth_1 = require("./worth");
Object.defineProperty(exports, "trustIn", { enumerable: true, get: function () { return worth_1.trustIn; } });
Object.defineProperty(exports, "worthOf", { enumerable: true, get: function () { return worth_1.worthOf; } });
var agreed_1 = require("./agreed");
Object.defineProperty(exports, "BreakOffAgreement", { enumerable: true, get: function () { return agreed_1.BreakOffAgreement; } });
Object.defineProperty(exports, "agreedBy", { enumerable: true, get: function () { return agreed_1.agreedBy; } });
Object.defineProperty(exports, "agreedFor", { enumerable: true, get: function () { return agreed_1.agreedFor; } });
Object.defineProperty(exports, "breakOffById", { enumerable: true, get: function () { return agreed_1.breakOffById; } });
var giveFor_1 = require("./giveFor");
Object.defineProperty(exports, "giveFor", { enumerable: true, get: function () { return giveFor_1.giveFor; } });
var table_1 = require("./table");
Object.defineProperty(exports, "AGREED", { enumerable: true, get: function () { return table_1.AGREED; } });
Object.defineProperty(exports, "registerTable", { enumerable: true, get: function () { return table_1.registerTable; } });
Object.defineProperty(exports, "wouldGive", { enumerable: true, get: function () { return table_1.wouldGive; } });
Object.defineProperty(exports, "wouldTake", { enumerable: true, get: function () { return table_1.wouldTake; } });
var reply_1 = require("./reply");
Object.defineProperty(exports, "blankIn", { enumerable: true, get: function () { return reply_1.blankIn; } });
Object.defineProperty(exports, "ownFailure", { enumerable: true, get: function () { return reply_1.ownFailure; } });
Object.defineProperty(exports, "replyWith", { enumerable: true, get: function () { return reply_1.replyWith; } });
var same_1 = require("./same");
Object.defineProperty(exports, "sameDeal", { enumerable: true, get: function () { return same_1.sameDeal; } });
var trade_1 = require("./trade");
Object.defineProperty(exports, "dealBetween", { enumerable: true, get: function () { return trade_1.dealBetween; } });
Object.defineProperty(exports, "lookForDeals", { enumerable: true, get: function () { return trade_1.lookForDeals; } });
var kinds_1 = require("./kinds");
Object.defineProperty(exports, "kindsIn", { enumerable: true, get: function () { return kinds_1.kindsIn; } });
__exportStar(require("./rows"), exports);
//# sourceMappingURL=index.js.map