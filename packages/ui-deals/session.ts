import {
  interactionLabel,
  negotiationLine,
  playerName,
} from '@civ-clone/ui-client/lib/interactionLabels';
import type {
  Put,
  PutFailure,
  TableData,
  WouldReply,
} from '@civ-clone/deals/rows';
import type { Interactions } from '@civ-clone/ui-protocol/types';
import type { OfferDealContext } from '@civ-clone/ui-client/lib/offerDeals';
import PluginRequest from '@civ-clone/ui-protocol/Requests/PluginRequest';
import type { TalksChoiceContext } from '@civ-clone/ui-client/lib/talksChoices';
import { civilizationPlural } from '@civ-clone/ui-client/lib/names';
import { t } from 'i18next';

const asText = { interpolation: { escapeValue: false } };

// How many of the last things said in talks are shown over the table.
const LINES = 3;

/** What the table's window is for: talks, or an offer to another person. Everything it says and does that isn't the table. */
export type TableSession = {
  /** What this table is, for what was left on it to be found again. */
  key: string;
  title: string;
  /** Over what the other player gives. */
  theirs: string;
  /** On the button that puts a deal, and over it where it needs saying. */
  put: string;
  /** What's said over the table. */
  said: () => { speaker: string | null; text: string }[];
  table: () => Promise<TableData | null>;
  /** Puts what's on the table, or agrees to theirs as it stands: the answer to give, or why it can't be. */
  putOn: (
    put: Put[],
    standing: boolean
  ) => Promise<PutFailure | { answer: string }>;
  /** What the other player says would make a deal work, where they are there to be asked. */
  would?: {
    ask: (put: Put[]) => Promise<PutFailure | WouldReply>;
    /** Who says it. */
    speaker: string;
  };
  /** Every answer there is beside the deal, by its id. */
  answers: { id: string; label: string }[];
  /** The answer that agrees to theirs, where it has to be asked first whether it still can be. */
  checked?: string;
  /** The answer that ends it all, if there is one: then it can't be closed without. */
  leave: string | null;
  /** Gives an answer. Whether the window is then its own to close. */
  answer: (id: string) => boolean;
};

const isLeaving = ({ value }: { value: unknown }): boolean =>
  (value as Interactions)._ === 'Terminate';

/** The table in talks: each answer is one of the choices at this step of them. */
export const talksSession = ({
  answer,
  choice,
  choices,
  negotiation,
  transport,
  us,
}: TalksChoiceContext): TableSession => {
  const them =
      negotiation?.players?.find((player) => player.id !== us?.id) ?? null,
    leader = them === null ? '' : playerName(them);

  return {
    key: choice.id,
    title: t('Deals.title', { leader }),
    theirs: t('Deals.other', { leader, ...asText }),
    put: t('Deals.put'),
    said: () =>
      (negotiation?.interactions ?? [])
        .slice(-LINES)
        .map((interaction) => negotiationLine(interaction, us)),
    table: () =>
      transport.request(
        new PluginRequest<TableData | null>('deals:table', {
          choiceId: choice.id,
        })
      ),
    putOn: (put) =>
      transport.request(
        new PluginRequest<PutFailure | { answer: string }>('deals:put', {
          choiceId: choice.id,
          put,
        })
      ),
    would: {
      ask: (put) =>
        transport.request(
          new PluginRequest<PutFailure | WouldReply>('deals:would', {
            choiceId: choice.id,
            put,
          })
        ),
      speaker: leader,
    },
    answers: choices
      .filter(({ id }) => id !== choice.id)
      .map(({ id, value }) => ({
        id,
        label: interactionLabel(value as Interactions, true),
      })),
    leave: choices.find(isLeaving)?.id ?? null,
    answer: (id) => {
      answer(id);

      return false;
    },
  };
};

/** The table with another person, who answers on their own turn: what's put on it is sent them. */
export const offerSession = ({
  answer,
  civilization,
  offer,
  send,
  transport,
}: OfferDealContext): TableSession => {
  const nation = civilizationPlural(civilization);
  let toSend: Put[] = [];

  return {
    key: `${civilization}:${offer?.id ?? ''}`,
    title: t('Deals.offer.title', { nation }),
    theirs: t('Deals.offer.other', { nation, ...asText }),
    put: t('Deals.offer.put'),
    said: () => [
      {
        speaker: null,
        text: t(offer === null ? 'Deals.offer.new' : 'Deals.offer.theirs', {
          nation,
          ...asText,
        }),
      },
    ],
    table: () =>
      transport.request(
        new PluginRequest<TableData | null>('deals:between', {
          civilization,
          answering: offer?.id ?? null,
        })
      ),
    putOn: async (put, standing) => {
      const failure = await transport.request(
        new PluginRequest<PutFailure | null>('deals:sendable', {
          civilization,
          put,
          accepting: standing ? offer?.id ?? null : null,
        })
      );

      toSend = put;

      return failure ?? { answer: standing ? 'accept' : 'send' };
    },
    answers:
      offer === null
        ? []
        : [
            { id: 'accept', label: t('Deals.offer.accept') },
            { id: 'decline', label: t('Deals.offer.decline') },
          ],
    checked: 'accept',
    leave: null,
    answer: (id) => {
      if (id === 'send') {
        send(toSend);
      } else {
        answer(id === 'accept');
      }

      return true;
    },
  };
};
