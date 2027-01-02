# plugin-deals

Deals for civ-clone: what two players give each other, put together on a table. Computer players judge a deal, answer with
one of their own, and trade with each other.

## Packages

| Package      | What it is                                                                                                                                |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `deals`      | The add-on: what terms are worth, judging a deal, putting one back, the table's flow, trading.                                            |
| `deals-civ2` | Civilization II: the table in its talks, and what its computer players make of treaties and wars.                                         |
| `deals-civ1` | Civilization: the audience a person with an embassy may ask a leader for, with the table in it.                                           |
| `deals-civ3` | Civilization III: the same with any leader they have met, who deals by how it feels about them.                                           |
| `deals-civ4` | Civilization IV: the same with any leader who’ll hear them, for what either has learnt to trade, and the trades they come to people with. |
| `ui-deals`   | The table on the page: its window, its words, and what the page asks of the game for it.                                                  |

What a deal is, and how one is checked and carried out, are
[`core-deal`](https://github.com/civ-clone/core-deal). What runs over time is
[`core-agreement`](https://github.com/civ-clone/core-agreement). Each kind of term is a package of its own.

## How a computer player judges a deal

Every term is worth something to each side, in gold (`TermValue`, whose answers are added up):

- **Gold** is its face value. Gold each turn is all of it together, less what the computer player doubts it will ever see. It only
  pays for something given over time too: what is handed over now is paid for now, as a promise can be broken.
- **Joint research** gives both players, at the end, research worth all the gold the two put in. To whoever puts some in,
  it is worth that less what it expects back, and to the other, what it expects to see. Putting some in also helps a rival
  catch up, which counts against it as it does with an advance, and more the further ahead the player is. So does the
  rival's own part, to a player who is ahead. All of it counts for less from someone without the gold to see it through.
  A computer player agrees only with the gold for all it would owe, and keeps that back from other deals until the
  research is done. What it spends in its own cities isn't held back.
- **An advance** is what it would cost to research, up to half less as more players know it. Each one on a deal counts
  towards what the next would cost, as if they were learnt one after another. Giving one away costs 0.6 of that, and no
  less than 0.3 of what the giver's own next advance would cost.
- **Maps** are a quarter of a gold for each tile the other hasn't seen, and half that to give.
- **A unit** is its cost, and half as much again to give.
- **A resource lent** in Civilization III is 1 gold a turn for each citizen it would make happy, or for each city that could
  build with it, and nothing to one that has it or can't use it yet. Its lender wants about a third of that for each source, use or
  not, and never lends its last.
- **Communications** with somebody the player hasn't met are 25 gold in Civilization III, and 12 to give. Both see whom one of
  them has met and the other hasn't, as in the game. Two people can't offer it to each other yet, nor an embassy or an embargo.
- **A trade embargo** in Civilization III is 60 gold to somebody at war with whoever it's on, and costs whoever joins it 20.
  It's nothing either way from somebody at war with them too, or in an embargo on them already. A leader not at war with
  them joins none on anybody it likes as well as whoever asks, or has any agreement with.
- **A city** is 20 gold for each of its people and half what its buildings cost, less what the computer player doubts of
  whoever gives it, as they could come back for it. That is less than Settlers cost for a new one, so founding cities to
  sell doesn't pay. One that the same player gave away before, and has back, is worth nothing. A computer player never gives one of its own, and can't be asked to.

It agrees if it gets more than it gives by its margin, which is 10% and whatever the rule set adds (`DealMargin`). The
margin is never below nothing, so no run of deals leaves it worse off by its own count. It won't agree at any price to what
a rule refuses (`DealRefused`), or to what nothing puts a value on.

Short of that, it puts back the deal it would take (`counterTo`): as much from the other in joint research, less gold of its
own, more of the other player's, gold each turn, or an advance. For a person it goes further: several of those together,
then less of what they asked for. One that is at war with them asks for peace along with it.

A person can ask **What would make this work?** before they put a deal (`askedOn`). What the computer player would take goes
on the table in its place. It may say that it would want something for it that it only names once the deal is put, as
Civilization II's talks do, or that nothing would do, and what is in the way. Asking says nothing in the talks and
costs no patience, and what it says it would take is agreed to if it is put next. Without an embassy, it doesn't say that it
hasn't the gold for something, only that it won't. Someone who offers enough for it, and keeps asking, can still work out how
much it has, as they could by putting one deal after another.

With something on only one side, the same button asks for the other. **What do you want for this?** has the computer player
name its price for what it would give. **What would you give me for this?** has it say what it would give for what the
player would (`giveFor`): as much gold as it would agree to, or advances and its map where it hasn't that much, or gold each
turn for what runs. Without an embassy it offers gold only where it has enough for all it would pay, or for all that is left to pay on top of an advance, as less would say how
much it has. It may have nothing to offer, though it would take what it's given. Proposed as it is, that is still a present.

Computer players that trade with each other pay gold each turn for what runs over time, such as a loan, and ask for no
more of it than they have a use for.

## What can be asked for

- **An advance** that the other has and the player lacks, with or without an embassy, as in Civilization.
- **Gold**, any amount. How much they have is only shown with an embassy, and with gold each turn, what they gain a turn: their cities', where taxes are collected, and their agreements'.
- **Another plugin's kind** of term, where it has a `TermAsked` rule. Asked for more of one that's an amount than it has to give,
  such as a resource to lend, a computer player answers as if asked for as many as there are, embassy or not, and puts that
  on the table with its price. One it has none of comes off, or is named as what it won't give where there's nothing else.

## Agreements

- What a player has running is in the **Agreements** report, in the Game menu: what each side gives, for how many more turns,
  and a way to break it off. Both players are told when one ends, and why. `@civ-clone/deals/agreed` has what it's made of.

## Under Civilization II

- A person can put a deal on the table wherever the talks' menu is, and in place of a yes or a no to most of what the
  computer player raises. That stands until a deal settles it or they answer it.
- Help in a war it is fighting, or means to, is worth what its talks would pay an ally for it, and a quarter of
  that from anyone else. However many wars are on a deal, they're worth no more than half of its gold between them.
- A treaty, a war or a withdrawal costs what the talks would ask for it put on its own, and what they would refuse is
  refused, so the table is no way round them. A deal that is just one of the menu's own proposals is that proposal.
- Each deal put costs patience, as a proposal does.
- A worse attitude or reputation means a wider margin, and promises that count for less. Being given more than it wanted
  warms a computer player, as a gift does.
- A player its rules hold no talks with (`ConductsDiplomacy`), as a city state, can still be traded with: a person who has met
  them and isn't at war with them opens talks from the Foreign Advisor, and the table is all there is in them, with no
  treaty, war or unit on it. They hear 4 deals before they have had enough, and get over one every third turn.

## Under Civilization

- A person with an embassy may ask a leader for an audience, from the Intelligence Report. The table is all there is in it.
  Leaders still come to them as they always have.
- What a leader asks for or offers in a meeting of its own can be answered with a deal: its tribute, a swap of knowledge
  or its peace. It takes anything worth three quarters of a tribute in its place, then goes on as if it had been
  paid. Calls to war, or to end a treaty, are only for a yes or a no.
- A leader hears 4 deals before it has had enough, and gets over one each turn.
- Two who have met are at war until they make peace. One that means to fight wants the tribute it would have demanded for
  that. Any other makes peace for nothing, but not again for 16 turns, and not with one it holds a grudge against.
- A leader hands nothing to someone it is fighting, or means to fight though they're at peace, unless peace comes with it,
  and nothing at all to one it holds a grudge against. Late in a game every leader may mean to fight the one who leads it. An aggressive one has a wider margin.
- Promises over time are only made at peace, and end with it.

## Between two people

- In a game with more than one person, the Intelligence Report has **Offer a deal…** for each of the others they've met.
  The same table opens, outside any talks. What's put on it is sent as an offer (`base-diplomacy`'s `lib/offers`), and the
  other answers on their own turn: they agree to it, decline it, or change it and send that back, which declines the
  first. It lapses if they haven't answered by the end of that turn.
- Gold, gold each turn, advances, maps, units, cities and joint research can be on one, and the rule set's peace. A war, a
  withdrawal, an alliance, a ceasefire, a treaty's end and an advance still to be picked can't. Each kind of term has a
  `TermOffered` rule that says so, so another plugin's kind needs one of its own (`packages/deals/offered.ts`).
- Joint research can only be offered with an embassy, as how much can go into it tells what the other's next advance costs.
- The sender is told why they can't give something, but never that the other can't: that would say what they have. Without
  an embassy the table doesn't say how much gold they have either. It does show which advances each has that the other
  lacks, and a city that isn't there to give is one they haven't seen.
- When it's accepted, all of it has to still be possible, or none of it happens.

## Trading between computer players

Each two look at each other every 10 turns, at the start of a turn. One asks for what it would most like, the other names
its price, and the first takes it if it's worth it and leaves it half of its gold. If not, it offers an advance in place of gold.
Joint research is put with as much from each, up to what both could see through. A rule set has to say who trades (`MayTrade`).
A rule set can have the other count what it's offered for more than it is (`TradeRate`), so that more comes of it. Civilization
III does, by its level. It never applies to a person's deals.

## Checking it in a game

`node integration/window.js <a web-renderer checkout>` tests the table's window there, and checks the page's types.

`node integration/run.js <a web-renderer checkout>` copies the packages into that checkout's `node_modules`, takes
them out of its `package.json`'s conflicts with Civilization III if they're there, then plays
games from the same seeds with and without the add-on, saves and loads them, and reports what was traded. Use a checkout
that is only for this.

## Under Civilization III

- A person can ask any leader they've met for an audience, with no embassy. The rest is as in Civilization, and shares its
  code (`deals/leaders`).
- What a leader wants on top goes by how it feels about them (`MARGIN_FOR_ATTITUDE`): nothing more if it's polite, two fifths
  more if it's furious. That is besides the tenth that every player wants. What it's handed over all it wanted warms it, for
  a while. A promise doesn't, as it can still be broken off, nor does what it demanded. Computer players' trades with each
  other don't either.
- Two civilizations meet in peace, so that first peace isn't held against a person who asks for another soon after.
- Embassies can be exchanged or sold once either player knows Writing. A right of passage needs Map Making, and an
  embassy between the two, and neither a furious leader nor one who knows you broke one off ever gives one.
- What is given each turn, and a right of passage, runs for 20 turns. Maps, of the world or of a territory alone, are traded
  once either player knows Navigation. There is no joint research.
- Workers in the capital can be given to somebody who has a capital for them to go to. They stay of the people they were.
  A leader with Workers for each of its cities pays no more for others than they cost to build.
