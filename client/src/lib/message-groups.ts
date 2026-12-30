import { isSameDay } from './format';

type DeliveryState = 'sending' | 'failed' | 'sent' | 'seen';

interface GroupedMessage {
  isMine: boolean;
  createdAt: string;
  state: DeliveryState;
}

const GROUP_GAP_MS = 5 * 60 * 1000;

/** Whether `next` reads as a continuation of `message`: same author, moments later. */
const isSameGroup = (message: GroupedMessage, next: GroupedMessage) =>
  message.isMine === next.isMine &&
  isSameDay(message.createdAt, next.createdAt) &&
  Date.parse(next.createdAt) - Date.parse(message.createdAt) < GROUP_GAP_MS;

/**
 * Time and delivery status are shown once per group. Your own group splits where the status
 * changes, so an unread message never hides behind a read one.
 */
const showsMeta = (message: GroupedMessage, next: GroupedMessage | undefined) =>
  !next || !isSameGroup(message, next) || (message.isMine && message.state !== next.state);

export { isSameGroup, showsMeta };
export type { DeliveryState };
