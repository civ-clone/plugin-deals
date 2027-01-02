import i18next from 'i18next';

i18next.addResources('en', 'addon', {
  'deals.name': 'Deals',
  'deals.description':
    'Put a deal together when you talk to another leader: gold now or every turn, advances, maps, units, cities, treaties and wars, each side giving what it agrees to. They may refuse, or put a deal of their own back. Computer players trade with each other too.',
});

i18next.addResources('en', 'diplomacy', {
  'Dialogue.deals.agreed': 'Then we have a deal.',
  // Civilization's leaders carry on after this one.
  'Dialogue.exchange-knowledge.deal': 'Then we have a deal.',
  'Resolution.TableDeal.Accept': 'We agree to your deal.',
  'Resolution.TableDeal.Decline': 'We do not agree to your deal.',
  'Resolution.TableDeal.Lapsed': 'This deal can no longer be made.',
  'Answer.TableDeal.Accept': 'Very well.',
  'Answer.TableDeal.Decline': 'No. That is not a deal we would make.',
});

i18next.addResources('en', 'default', {
  'Deals.title': 'Talks with {{leader}}',
  'Deals.title-plain': 'A deal',
  'Deals.negotiate': 'Let us put a deal together…',
  'Deals.waiting': 'Clearing the table…',
  'Deals.own': 'You give',
  'Deals.other': '{{leader}} gives',
  'Deals.both': 'You both agree to',
  'Deals.nothing': 'Nothing yet',
  // Whom it breaks an agreement with, such as our allies against the player it makes peace with.
  'Deals.breaks': 'This breaks our agreement with: {{nations}}.',
  'Deals.of': 'of {{count, number}}',
  // Gold each turn: what there is in the treasury, and what it gains a turn.
  'Deals.gaining': '({{count, number(signDisplay: exceptZero)}} / turn)',
  // Research: the most that can be put in each turn.
  'Deals.of-each-turn': 'up to {{count, number}} / turn',
  // A city's size, after its name.
  'Deals.size': '({{count, number}})',
  'Deals.several': '{{name}} ({{count, number}})',
  'Deals.remove': 'Take {{name}} off the table',
  'Deals.others': 'Something else…',
  'Deals.put': 'Propose this deal',
  'Deals.accept': 'Accept this deal',
  'Deals.would': 'What would make this work?',
  // With something on one side only.
  'Deals.would_own': 'What would you give me for this?',
  'Deals.would_other': 'What do you want for this?',
  // What the leader says to that.
  'Deals.would.agreed': 'We would agree to this as it is.',
  'Deals.would.asks':
    'We might, for something in return. Propose it, and we will say what.',
  'Deals.would.instead': 'We would agree to what is on the table now.',
  'Deals.would.instead_own':
    'For this, we would give you what is on the table now.',
  'Deals.would.instead_other': 'For this, we want what is on the table now.',
  'Deals.would.instead-fewer':
    'We would make it {{names}}, and agree to what is on the table now.',
  'Deals.would.instead-without':
    'We would agree to what is on the table now, without {{names}}.',
  'Deals.would.never': 'Nothing you could add would make us agree to this.',
  'Deals.would.never-to':
    'We would not agree to {{names}}, whatever you gave us.',
  'Deals.would.never-take':
    'We would not accept {{names}}, whatever came with it.',
  'Deals.would.nothing':
    'We would take this, but we have nothing to offer you for it.',
  'Deals.would.short':
    'You have nothing more to offer that would make this worth our while.',

  // With another person, who answers on their own turn.
  'Deals.offer.title': 'A deal with the {{nation}}',
  'Deals.offer.other': 'The {{nation}} give',
  'Deals.offer.put': 'Send this offer',
  'Deals.offer.accept': 'Accept theirs as it was',
  'Deals.offer.decline': 'Decline',
  'Deals.offer.new':
    'The {{nation}} can answer on their next turn. You’ll hear what they said at the start of yours.',
  'Deals.offer.theirs':
    'The {{nation}} offer this. Change it and theirs is declined, with yours sent in its place. It lapses if you haven’t answered by the end of your turn.',

  'Deals.failure.amount': 'Give a whole amount, no more than there is.',
  'Deals.failure.closed': 'There is no table to put a deal on just now.',
  'Deals.failure.empty': 'There is nothing on the table.',
  'Deals.failure.failed': 'That couldn’t be put. Try again.',
  'Deals.failure.gone':
    'That can’t be put any more. Take it off the table and try again.',
  'Deals.failure.invalid': 'You can’t give that.',
  'Deals.failure.lapsed': 'Their offer has lapsed.',
  'Deals.failure.repeated': 'The same thing is on the table twice.',
  'Deals.failure.together':
    'That can’t be agreed to as it stands. Change what is on the table and try again.',
  'Deals.failure.treaty': 'Only one treaty can be agreed to at a time.',
  'Deals.failure.turn': 'You can only do that on your own turn.',
  'Deals.failure.unavailable': 'You can’t offer that at the moment.',

  'Deals.agreements.title': 'Agreements',
  // Their part of what the treasury gains each turn (the `agreements` part of core-treasury's `Income`).
  'PlayerDetails.Treasury.Breakdown.agreements': 'Agreements',
  'Deals.agreements.none':
    'We have no agreements running. One is made when a deal has something on it that goes on over time, such as gold each turn.',
  'Deals.agreements.with': 'With the {{nation}}',
  'Deals.agreements.own': 'We give',
  'Deals.agreements.other': 'They give',
  'Deals.agreements.both': 'Between us',
  'Deals.agreements.row_one': '{{what}}, for 1 more turn',
  'Deals.agreements.row_other': '{{what}}, for {{count, number}} more turns',
  'Deals.agreements.break-off': 'Break off this agreement',
  'Deals.agreements.sure':
    'Everything in our agreement with the {{nation}} ends at once, on both sides. Other leaders will hear that we broke our word, and will count on our promises less. Break it off?',
  'Deals.agreements.not-now':
    'You can only break off an agreement of your own, on your own turn.',
  'Deals.agreements.gave-own': 'We gave {{what}}.',
  'Deals.agreements.gave-other': 'They gave {{what}}.',
  'Deals.agreements.gave-both': 'Between us, we had {{what}}.',

  'Deals.kind.AdvanceTerm': 'Advances',
  'Deals.kind.CityTerm': 'Cities',
  'Deals.kind.ResourceTerm': 'Resources',
  'Deals.kind.UnitTerm': 'Units',
  'Deals.kind.WarTerm': 'War',
  'Deals.kind.AllianceAgainstTerm': 'Military alliances',
  'Deals.kind.ContactTerm': 'Communications',
  'Deals.kind.EmbargoTerm': 'Trade embargoes',

  'Deals.name.AdvanceTerm': '{{advance}}',
  'Deals.name.AllianceAgainstTerm': 'An alliance against the {{against}}',
  'Deals.name.AllianceTerm': 'An alliance',
  'Deals.name.CeasefireTerm': 'A ceasefire',
  'Deals.name.CityTerm': '{{city}}',
  'Deals.name.ContactTerm': 'Communications with the {{with}}',
  'Deals.name.EmbargoTerm': 'A trade embargo on the {{against}}',
  'Deals.name.EmbassyTerm': 'An embassy',
  'Deals.name.EndTreatyTerm': 'An end to the treaty with the {{with}}',
  'Deals.name.GoldEachTurnTerm': 'Gold each turn',
  'Deals.name.GoldTerm': 'Gold',
  'Deals.name.JointResearchTerm': 'Gold each turn for joint research',
  'Deals.name.MapsTerm': 'World map',
  'Deals.name.MutualProtectionTerm': 'A mutual protection pact',
  'Deals.name.PeaceTerm': 'Peace',
  'Deals.name.ResourceTerm': '{{resource}} on loan',
  'Deals.name.RightOfPassageTerm': 'Right of passage',
  'Deals.name.RightOfPassageTerm_open-borders': 'Open borders',
  'Deals.name.TerritoryMapTerm': 'Territory map',
  'Deals.name.UnitTerm': '{{unit}}',
  'Deals.name.WarTerm': 'War on the {{against}}',
  'Deals.name.WithdrawalTerm': 'Withdrawing troops',

  'Deals.words.AdvanceTerm': 'the secret of {{advance}}',
  'Deals.words.AllianceAgainstTerm': 'an alliance against the {{against}}',
  'Deals.words.AllianceTerm': 'an alliance',
  'Deals.words.CeasefireTerm': 'a ceasefire',
  'Deals.words.CityTerm': 'our city {{city}}',
  'Deals.words.CityTerm-asked': 'your city {{city}}',
  'Deals.words.CityTerm-theirs': 'their city {{city}}',
  'Deals.words.ContactTerm': 'communications with the {{with}}',
  'Deals.words.EmbargoTerm': 'a trade embargo on the {{against}}',
  'Deals.words.EmbassyTerm': 'an embassy in our capital',
  'Deals.words.EmbassyTerm-asked': 'an embassy in your capital',
  'Deals.words.EmbassyTerm-theirs': 'an embassy in their capital',
  'Deals.words.EndTreatyTerm': 'an end to the treaty with the {{with}}',
  'Deals.words.GoldEachTurnTerm': '{{count}} gold each turn',
  'Deals.words.GoldTerm': '{{count}} gold',
  'Deals.words.JointResearchTerm':
    '{{count}} gold each turn towards joint research',
  'Deals.words.MapsTerm': 'a map of the world',
  'Deals.words.MutualProtectionTerm': 'a mutual protection pact',
  'Deals.words.PeaceTerm': 'peace',
  'Deals.words.ResourceTerm_one': 'the loan of {{resource}}',
  'Deals.words.ResourceTerm_other': 'the loan of {{resource}} ({{count}})',
  'Deals.words.RightOfPassageTerm': 'a right of passage through our land',
  'Deals.words.RightOfPassageTerm-asked':
    'a right of passage through your land',
  'Deals.words.RightOfPassageTerm-theirs':
    'a right of passage through their land',
  'Deals.words.RightOfPassageTerm_open-borders': 'open borders',
  'Deals.words.RightOfPassageTerm-asked_open-borders': 'open borders',
  'Deals.words.RightOfPassageTerm-theirs_open-borders': 'open borders',
  'Deals.words.TerritoryMapTerm': 'a map of our territory',
  'Deals.words.TerritoryMapTerm-asked': 'a map of your territory',
  'Deals.words.TerritoryMapTerm-theirs': 'a map of their territory',
  'Deals.words.UnitTerm': 'one of our units ({{unit}})',
  'Deals.words.UnitTerm-asked': 'one of your units ({{unit}})',
  'Deals.words.UnitTerm-theirs': 'one of their units ({{unit}})',
  'Deals.words.WarTerm': 'war on the {{against}}',
  'Deals.words.WithdrawalTerm': 'the withdrawal of our troops',
  'Deals.words.WithdrawalTerm-asked': 'the withdrawal of your troops',

  'Deals.and': '{{all}} and {{last}}',
  // What is on an offer, to go in the page's sentences: "The Romans offer us 50 gold for a map of the world".
  'Deals.offered.given': '{{given}}',
  'Deals.offered.asked': 'nothing for {{asked}}',
  'Deals.offered.both': '{{both}}',
  'Deals.offered.given-asked': '{{given}} for {{asked}}',
  'Deals.offered.given-both': '{{both}}, with {{given}}',
  'Deals.offered.asked-both': '{{both}} for {{asked}}',
  'Deals.offered.given-asked-both': '{{both}}, with {{given}}, for {{asked}}',
  'Deals.say.given': 'We offer you {{given}}.',
  'Deals.say.asked': 'We ask you for {{asked}}.',
  'Deals.say.both': 'Let us agree to {{both}}.',
  'Deals.say.given-asked': 'We offer you {{given}}, for {{asked}}.',
  'Deals.say.given-both': 'We offer you {{given}}, and {{both}} between us.',
  'Deals.say.asked-both': 'We ask you for {{asked}}, and {{both}} between us.',
  'Deals.say.given-asked-both':
    'We offer you {{given}}, for {{asked}}, and {{both}} between us.',
});

const them = 'the $t({{civilization}}.plural, { "ns": "civilization" })',
  given = '{{rows, dealRows}}';

i18next.addResources('en', 'notification', {
  'Deals.ended.title': 'An agreement is over',
  'Deals.ended.title_done': 'An agreement is complete',
  'Deals.ended.title_broken-off-by-them': 'An agreement is broken',
  'Deals.ended.title_not-given-by-them': 'An agreement is broken',
  'Deals.ended.title_not-given-by-us': 'We broke an agreement',
  'Deals.ended.title_broken-off-by-us': 'We broke an agreement',
  'Deals.ended.body': `Our agreement with ${them} is over. ${given}`,
  'Deals.ended.body_done': `Our agreement with ${them} has run its course. ${given}`,
  'Deals.ended.body_defeated': `Our agreement with ${them} ended, as one of us is out of the game. ${given}`,
  'Deals.ended.body_enemy-defeated': `Our agreement with ${them} is over, as whoever it was against is out of the game. ${given}`,
  'Deals.ended.body_uncovered': `Our agreement with ${them} is over, as what was lent can no longer be spared, or can’t reach whoever borrowed it. ${given}`,
  'Deals.ended.body_war': `Our agreement with ${them} ended as we went to war. ${given}`,
  'Deals.ended.body_war-by-us': `Our agreement with ${them} ended as we went to war with them, and we are held to have broken it. ${given}`,
  'Deals.ended.body_war-by-them': `Our agreement with ${them} ended as they went to war with us. ${given}`,
  'Deals.ended.body_not-given-by-us': `We couldn’t give what we had promised, so our agreement with ${them} is broken. ${given}`,
  'Deals.ended.body_not-given-by-them': `The $t({{civilization}}.plural, { "ns": "civilization" }) didn’t give what they had promised, so our agreement is broken. ${given}`,
  'Deals.ended.body_broken-off-by-us': `We broke off our agreement with ${them}. ${given}`,
  'Deals.ended.body_broken-off-by-them': `The $t({{civilization}}.plural, { "ns": "civilization" }) broke off our agreement. ${given}`,
});
