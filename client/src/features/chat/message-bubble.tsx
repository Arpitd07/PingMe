import { cn } from 'cn';
import { Check, CheckCheck, CircleAlert, Clock } from 'lucide-react';
import { motion } from 'motion/react';

import { formatTime } from '@/lib/format';
import type { DeliveryState } from '@/lib/message-groups';

export interface ThreadItem {
  /** The clientId where there is one, so a bubble keeps its identity once the server replies. */
  key: string;
  isMine: boolean;
  text: string | null;
  imageUrl: string | null;
  createdAt: string;
  state: DeliveryState;
  retry?: () => void;
}

const STATE_ICON = {
  sending: { Icon: Clock, label: 'Sending' },
  failed: { Icon: CircleAlert, label: 'Not sent' },
  sent: { Icon: Check, label: 'Sent' },
  seen: { Icon: CheckCheck, label: 'Seen' },
} as const satisfies Record<DeliveryState, object>;

interface MessageBubbleProps {
  item: ThreadItem;
  isLastOfGroup: boolean;
  hasMeta: boolean;
  shouldAnimate: boolean;
  onOpenImage: (url: string) => void;
}

export const MessageBubble = ({
  item,
  isLastOfGroup,
  hasMeta,
  shouldAnimate,
  onOpenImage,
}: MessageBubbleProps) => {
  const { Icon, label } = STATE_ICON[item.state];
  const { imageUrl, isMine } = item;
  const time = formatTime(item.createdAt);
  return (
    <motion.div
      initial={shouldAnimate ? { opacity: 0, y: 8 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.16, ease: 'easeOut' }}
      className={cn('flex flex-col gap-0.5', isMine ? 'items-end' : 'items-start')}
    >
      {imageUrl && (
        <button
          type="button"
          onClick={() => onOpenImage(imageUrl)}
          title={time}
          className="max-w-[85%] overflow-hidden rounded-2xl sm:max-w-[65%]"
        >
          <img src={imageUrl} alt="Shared" className="max-h-72 object-cover" />
        </button>
      )}
      {item.text && (
        <p
          title={time}
          className={cn(
            'max-w-[85%] rounded-2xl px-3.5 py-2 text-[0.9375rem] leading-snug sm:max-w-[70%]',
            'whitespace-pre-wrap [overflow-wrap:anywhere]',
            isMine ? 'bg-bubble-mine text-bubble-mine-foreground' : 'bg-bubble-theirs',
            isLastOfGroup && (isMine ? 'rounded-br-sm' : 'rounded-bl-sm'),
          )}
        >
          {item.text}
        </p>
      )}
      {item.state === 'failed' ? (
        <button type="button" onClick={item.retry} className="py-1 text-xs text-destructive">
          Not sent. Tap to retry.
        </button>
      ) : (
        hasMeta && (
          <span className="flex items-center gap-1 px-1 pt-0.5 text-xs text-muted-foreground tabular-nums">
            {time}
            {isMine && (
              <Icon
                aria-label={label}
                className={cn('size-3.5', item.state === 'seen' && 'text-primary')}
              />
            )}
          </span>
        )
      )}
    </motion.div>
  );
};
