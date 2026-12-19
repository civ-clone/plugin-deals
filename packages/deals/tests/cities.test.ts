import {
  BrokenAgreement,
  brokenAgreements,
} from '@civ-clone/core-agreement/BrokenAgreement';
import { EVERY, lookForDeals } from '../trade';
import {
  generateGenerator,
  generateWorld,
} from '@civ-clone/core-world/tests/lib/buildWorld';
import Advance from '@civ-clone/core-science/Advance';
import AdvanceTerm from '@civ-clone/base-deal-term-advance/AdvanceTerm';
import BuildCost from '@civ-clone/core-city-build/Rules/BuildCost';
import City from '@civ-clone/core-city/City';
import CityGrowth from '@civ-clone/core-city-growth/CityGrowth';
import CityImprovement from '@civ-clone/core-city-improvement/CityImprovement';
import { CityGiven, citiesGiven } from '../CityGiven';
import CityTerm from '@civ-clone/base-deal-term-city/CityTerm';
import Civilization from '@civ-clone/core-civilization/Civilization';
import Cost from '@civ-clone/core-science/Rules/Cost';
import Deal from '@civ-clone/core-deal/Deal';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import GoldTerm from '@civ-clone/base-deal-term-gold/GoldTerm';
import MayTrade from '../Rules/MayTrade';
import Player from '@civ-clone/core-player/Player';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import PlayerTreasury from '@civ-clone/core-treasury/PlayerTreasury';
import TermAsked from '../Rules/TermAsked';
import TermInRules from '@civ-clone/core-deal/Rules/TermInRules';
import { carryOut } from '@civ-clone/core-deal/carryOut';
import { choicesOf } from '@civ-clone/core-deal/terms';
import { counterTo } from '../counter';
import { expect } from 'chai';
import { judge } from '../judge';
import { kindIs } from '@civ-clone/core-deal/criteria';
import { kindsIn } from '../kinds';
import { register as registerAdvance } from '@civ-clone/base-deal-term-advance/registerRules';
import { register as registerAgreements } from '@civ-clone/core-agreement/registerRules';
import { register as registerCity } from '@civ-clone/base-deal-term-city/registerRules';
import { register as registerGold } from '@civ-clone/base-deal-term-gold/registerRules';
import register from '../registerRules';
import { rowOf } from '../rows';
import { termWorth } from '../worth';

class Greek extends Civilization {}
class Pottery extends Advance {}
class Temple extends CityImprovement {}

const setUp = async () => {
  const game = new Game();

  registerAgreements(game);
  registerGold(game);
  registerAdvance(game);
  registerCity(game);
  register(game);
  game.rules.register(
    ...[AdvanceTerm, GoldTerm].map(
      (kind) => new TermInRules(kindIs(kind), new Effect((): boolean => true))
    ),
    new Cost(new Effect((): number => 100) as any),
    new BuildCost(new Effect(() => ({ value: () => 60 })) as any),
    new MayTrade(new Effect((): boolean => true))
  );

  const world = await generateWorld(
      generateGenerator(20, 20),
      game.rules,
      game.landMasses
    ),
    [a, b] = [500, 500].map((gold) => {
      const player = new Player(game.rules),
        treasury = new PlayerTreasury(
          player,
          Gold,
          game.cityBuilds,
          game.rules
        );

      treasury.set(gold);
      player.setCivilization(new Greek());
      game.players.register(player);
      game.playerTreasuries.register(treasury);
      game.playerResearch.register(
        new PlayerResearch(player, game.advances, game.rules)
      );

      return player;
    });

  return {
    a,
    b,
    // One of `size`, with a Temple where it's asked for.
    city: (player: Player, at: number, size: number = 1, built = false) => {
      const city = new City(
          player,
          world.get(at, at),
          `City ${at}`,
          game.rules,
          game.workedTiles
        ),
        growth = new CityGrowth(city, game.rules);

      Array.from({ length: size - 1 }, () => growth.grow());
      game.cities.register(city);
      game.cityGrowth.register(growth);

      if (built) {
        game.cityImprovements.register(new Temple(city, game.rules));
      }

      return city;
    },
    game,
  };
};

describe('cities', (): void => {
  it('are worth their people and half what is built in them, less what their giver isn’t trusted', async (): Promise<void> => {
    const { a, b, city, game } = await setUp(),
      worth = (size: number, built: boolean, at: number): number =>
        termWorth(game, new CityTerm(a, b, city(a, at, size, built)), b);

    expect([worth(1, false, 1), worth(3, true, 5)]).eql([16, 72]);

    game
      .extension(brokenAgreements)
      .register(new BrokenAgreement(a, b, 'broken-off', 1));
    expect(worth(3, true, 9)).equal(36);
  });

  it('are taken in payment by a computer player, for no more than that', async (): Promise<void> => {
    const { a, b, city, game } = await setUp(),
      given = city(a, 5, 3, true),
      pays = (gold: number) =>
        judge(
          game,
          new Deal(a, b, new CityTerm(a, b, given), new GoldTerm(b, a, gold)),
          b
        ).answer;

    city(a, 1);
    // 72, less its margin of a tenth.
    expect([pays(65), pays(66)]).eql(['agreed', 'short']);
  });

  it('are worth nothing from whoever gave the same one away before', async (): Promise<void> => {
    const { a, b, city, game } = await setUp(),
      [sold, kept] = [city(a, 5), city(a, 9)],
      worth = (one: City, from = a, to = b): number =>
        termWorth(game, new CityTerm(from, to, one), to);

    // As after it was sold, and taken back, twice.
    for (const _ of [1, 2]) {
      await carryOut(new Deal(a, b, new CityTerm(a, b, sold)), game.rules);
      expect(sold.player() === b).true;
      sold.transfer(a);
    }

    expect([worth(sold), worth(kept)]).eql([0, 16]);
    // Whoever took it hasn't given it.
    expect(worth(sold, b, a)).equal(16);
    expect(game.extension(citiesGiven).length).equal(1);
    expect(game.classes.has('CityGiven')).true;
  });

  it('are never given by one, nor asked of it', async (): Promise<void> => {
    const { a, b, city, game } = await setUp(),
      theirs = city(b, 5),
      deal = new Deal(
        a,
        b,
        new GoldTerm(a, b, 500),
        new CityTerm(b, a, theirs)
      ),
      judged = judge(game, deal, b);

    city(b, 1);
    expect(judged).deep.include({ answer: 'refused' });
    expect((judged as any).refusals.map(({ reason }: any) => reason)).eql([
      'keeps-its-cities',
    ]);
    // Nothing of its own is left to offer.
    expect(counterTo(game, deal, b)).equal(null);
    expect(kindsIn(game)).include(CityTerm);
    expect(game.rules.process(TermAsked, b, a, CityTerm as any).flat()).eql([]);
  });

  it('don’t come between computer players and what they do trade', async (): Promise<void> => {
    const { a, b, city, game } = await setUp();

    [1, 4, 7, 10, 13].forEach((at) => city(b, at, 8, true));
    game.advances.register(Pottery);
    game.playerResearch.getByPlayer(b).addAdvance(Pottery);
    game.turn.set(EVERY - 1);
    expect(choicesOf(b, a, CityTerm, game.rules)).length(5);

    const made = await lookForDeals(game, a);

    expect(made!.terms().map((term) => term.constructor)).eql([
      GoldTerm,
      AdvanceTerm,
    ]);
  });

  it('are told to a page by their name', async (): Promise<void> => {
    const { a, b, city } = await setUp(),
      given = city(a, 5),
      row = rowOf(new CityTerm(a, b, given), a);

    expect([row.about, row.from, row.id]).eql([
      { city: 'City 5', cityFounder: 'Greek' },
      'own',
      `CityTerm:own:${given.id()}`,
    ]);
  });
});
