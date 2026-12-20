import Civilization from '@civ-clone/core-civilization/Civilization';
import Deal from '@civ-clone/core-deal/Deal';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import Income from '@civ-clone/core-treasury/Rules/Income';
import PlayerTreasury from '@civ-clone/core-treasury/PlayerTreasury';
import GoldEachTurnTerm from '@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm';
import HasEmbassy from '@civ-clone/base-diplomacy/Rules/HasEmbassy';
import JointResearchTerm from '@civ-clone/base-deal-term-joint-research/JointResearchTerm';
import Player from '@civ-clone/core-player/Player';
import { expect } from 'chai';
import { goldPerTurn } from '../gold';
import { makeAgreement } from '@civ-clone/core-agreement/agreeing';
import { perTurnOf } from '../rows';
import register from '../registerRules';

class Greek extends Civilization {}
class Roman extends Civilization {}

const setUp = () => {
  const game = new Game();

  register(game);

  const [greek, roman] = [Greek, Roman].map((Type) => {
    const player = new Player(game.rules);

    player.setCivilization(new Type());
    game.players.register(player);
    game.playerTreasuries.register(
      new PlayerTreasury(player, Gold, undefined, game.rules)
    );

    return player;
  });

  makeAgreement(
    game,
    new Deal(
      greek,
      roman,
      new GoldEachTurnTerm(greek, roman, 5),
      new GoldEachTurnTerm(roman, greek, 2),
      new JointResearchTerm(greek, roman, 3)
    )
  );

  return { game, greek, roman };
};

describe('the gold a player gains each turn', (): void => {
  it('counts what their agreements give and take, research as gone', (): void => {
    const { game, greek, roman } = setUp();

    expect([greek, roman].map((player) => goldPerTurn(game, player))).eql([
      -6, 3,
    ]);
  });

  it("is what their treasury counts, agreements' part with the rest", (): void => {
    const { game, greek } = setUp();

    // A rule set's cities, as its treasury counts them.
    game.rules.register(
      new Income(
        new Effect((treasury: PlayerTreasury) =>
          treasury.player() === greek
            ? [
                { source: 'income', value: 14 },
                { source: 'upkeep', value: -3 },
              ]
            : []
        )
      )
    );

    expect(game.playerTreasuries.getByPlayer(greek)[0].income()).eql([
      { source: 'agreements', value: -6 },
      { source: 'income', value: 14 },
      { source: 'upkeep', value: -3 },
    ]);
    expect(goldPerTurn(game, greek)).eql(5);
  });

  it("tells a player the other's only with an embassy", (): void => {
    const { game, greek, roman } = setUp();

    expect(perTurnOf(game, greek, roman)).eql({ own: -6, other: null });

    game.rules.register(new HasEmbassy(new Effect((): boolean => true)));

    expect(perTurnOf(game, greek, roman)).eql({ own: -6, other: 3 });
  });
});
