import {
  BreakOffAgreement,
  agreedBy,
  agreedFor,
  breakOffById,
} from '../agreed';
import Action from '@civ-clone/core-player/Rules/Action';
import Agreement, { agreements } from '@civ-clone/core-agreement/Agreement';
import Civilization from '@civ-clone/core-civilization/Civilization';
import Deal from '@civ-clone/core-deal/Deal';
import Game from '@civ-clone/core-game/Game';
import GoldEachTurnTerm from '@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm';
import JointResearchTerm from '@civ-clone/base-deal-term-joint-research/JointResearchTerm';
import MandatoryPlayerAction from '@civ-clone/core-player/MandatoryPlayerAction';
import Player from '@civ-clone/core-player/Player';
import { brokenAgreements } from '@civ-clone/core-agreement/BrokenAgreement';
import { expect } from 'chai';
import { makeAgreement } from '@civ-clone/core-agreement/agreeing';
import register from '../registerRules';

class Greek extends Civilization {}
class Roman extends Civilization {}
class Zulu extends Civilization {}

const setUp = () => {
    const game = new Game();

    register(game);

    const [greek, roman, zulu] = [Greek, Roman, Zulu].map((Type) => {
      const player = new Player(game.rules);

      player.setCivilization(new Type());
      game.players.register(player);

      return player;
    });

    return { game, greek, roman, zulu };
  },
  // What is offered, without the rest of a game's actions.
  offered = (game: Game, player: Player) =>
    game.rules
      .process(Action, player)
      .flat()
      .filter((action) => action instanceof BreakOffAgreement);

describe('agreements, as a player is told of them', (): void => {
  it('says what each gives from each side, and for how long', (): void => {
    const { game, greek, roman, zulu } = setUp(),
      agreement = makeAgreement(
        game,
        new Deal(
          greek,
          roman,
          new GoldEachTurnTerm(greek, roman, 5),
          new GoldEachTurnTerm(roman, greek, 2)
        )
      )!;

    agreement.countTurn(greek);

    expect([greek, roman].map((player) => agreedBy(game, player)[0].gold)).eql([
      -3, 3,
    ]);

    const told = (player: Player) =>
      agreedBy(game, player).map(({ id, rows, with: other }) => [
        id === agreement.id(),
        other,
        rows.map(({ amount, from, kind, left }) => [from, kind, amount, left]),
      ]);

    expect(told(greek)).eql([
      [
        true,
        'Roman',
        [
          ['own', 'GoldEachTurnTerm', 5, 29],
          ['other', 'GoldEachTurnTerm', 2, 30],
        ],
      ],
    ]);
    expect(told(roman)).eql([
      [
        true,
        'Greek',
        [
          ['other', 'GoldEachTurnTerm', 5, 29],
          ['own', 'GoldEachTurnTerm', 2, 30],
        ],
      ],
    ]);
    expect(told(zulu)).eql([]);
  });

  it('says what each puts into joint research', (): void => {
    const { game, greek, roman } = setUp();

    makeAgreement(
      game,
      new Deal(
        greek,
        roman,
        new JointResearchTerm(greek, roman, 3),
        new JointResearchTerm(roman, greek, 3)
      )
    );
    [greek, roman].forEach((player) =>
      expect(
        agreedBy(game, player)[0].rows.map(({ amount, from }) => [from, amount])
      ).eql(
        player === greek
          ? [
              ['own', 3],
              ['other', 3],
            ]
          : [
              ['other', 3],
              ['own', 3],
            ]
      )
    );
    expect([greek, roman].map((player) => agreedBy(game, player)[0].gold)).eql([
      -3, -3,
    ]);
  });

  it('leaves out what is no longer given, but for an agreement that is over', (): void => {
    const { greek, roman } = setUp(),
      agreement = new Agreement(
        greek,
        roman,
        [
          new GoldEachTurnTerm(greek, roman, 5),
          new GoldEachTurnTerm(roman, greek, 2),
        ],
        1,
        0
      );

    agreement.countTurn(greek);
    expect(agreedFor(agreement, greek).rows.map(({ from }) => from)).eql([
      'other',
    ]);
    expect(agreedFor(agreement, greek).gold).eql(2);
    agreement.countTurn(roman);
    expect(agreedFor(agreement, greek).rows).eql([]);
    expect(agreedFor(agreement, greek, agreement.terms()).rows.length).eql(2);
  });

  it('lets a player break off one of their own, and nobody else', (): void => {
    const { game, greek, roman, zulu } = setUp(),
      [first, second] = [5, 6].map(
        (amount) =>
          makeAgreement(
            game,
            new Deal(greek, roman, new GoldEachTurnTerm(greek, roman, amount))
          )!
      ),
      left = () =>
        game
          .extension(agreements)
          .entries()
          .map((agreement) => agreement.id());

    expect(
      [greek, roman, zulu].map((player) => offered(game, player).length)
    ).eql([1, 1, 0]);
    expect(
      offered(game, greek)[0] instanceof (MandatoryPlayerAction as any)
    ).eql(false);

    [undefined, null, 'nothing', {}].forEach((id) =>
      expect(breakOffById(game, greek, id)).eql(false)
    );
    expect(breakOffById(game, zulu, first.id())).eql(false);
    expect(left()).eql([first.id(), second.id()]);

    expect(breakOffById(game, roman, first.id())).eql(true);
    expect(left()).eql([second.id()]);
    expect(
      [greek, roman].map(
        (player) => game.extension(brokenAgreements).brokenBy(player).length
      )
    ).eql([0, 1]);
    // Pressed twice.
    expect(breakOffById(game, roman, first.id())).eql(false);

    breakOffById(game, greek, second.id());
    expect(offered(game, greek).length).eql(0);
  });
});
