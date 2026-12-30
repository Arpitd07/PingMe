import { cn } from 'cn';
import { Check, CheckCheck, CircleAlert, Clock } from 'lucide-react';
import { motion } from 'motion/react';

import { formatTime } from '@/lib/format';

export interface ThreadItem {
  /** The clientId where there is one, so a bubble keeps its identity once the server replies. */
  key: string;
  isMine: boolean;
  text: string | null;
  imageUrl: string | null;
  createdAt: string;
  state: 'sending' | 'failed' | 'sent' | 'seen';
  retry?: () => void;
}

const STATE_ICON = {
  sending: { Icon: Clock, label: 'Sending' },
  failed: { Icon: CircleAlert, label: 'Not sent' },
  sent: { Icon: Check, label: 'Sent' },
  seen: { Icon: CheckCheck, label: 'Seen' },
} as const satisfies Record<ThreadItem['state'], object>;

interface MessageBubbleProps {
  item: ThreadItem;
  isLastOfGroup: boolean;
  shouldAnimate: boolean;
  onOpenImage: (url: string) => void;
}

export const MessageBubble = ({
  item,
  isLastOfGroup,
  shouldAnimate,
  onOpenImage,
}: MessageBubbleProps) => {
  const { Icon, label } = STATE_ICON[item.state];
  const { imageUrl } = item;
  return (
    <motion.div
      initial={shouldAnimate ? { opacity: 0, y: 10, scale: 0.97 } : false}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 500, damping: 35 }}
      className={cn('flex flex-col', item.isMine ? 'items-end' : 'items-start')}
    >
      <div
        className={cn(
          'max-w-[85%] rounded-2xl p-1 shadow-xs sm:max-w-[70%]',
          item.isMine ? 'bg-primary text-primary-foreground' : 'bg-card ring-1 ring-border',
          isLastOfGroup && (item.isMine ? 'rounded-br-sm' : 'rounded-bl-sm'),
        )}
      >
        {imageUrl && (
          <button type="button" onClick={() => onOpenImage(imageUrl)} className="block">
            <img src={imageUrl} alt="Shared" className="max-h-72 rounded-xl object-cover" />
          </button>
        )}
        <div className="flex flex-wrap items-end justify-end gap-x-2 px-2 py-0.5">
          {item.text && (
            <p className="mr-auto text-[0.95rem] whitespace-pre-wrap [overflow-wrap:anywhere]">
              {item.text}
            </p>
          )}
          <span
            className={cn(
              'flex items-center gap-1 text-[0.7rem] leading-4',
              item.isMine ? 'text-primary-foreground/75' : 'text-muted-foreground',
            )}
          >
            {formatTime(item.createdAt)}
            {item.isMine && (
              <Icon
                aria-label={label}
                className={cn('size-3.5', item.state === 'seen' && 'text-sky-200')}
              />
            )}
          </span>
        </div>
      </div>
      {item.state === 'failed' && (
        <button type="button" onClick={item.retry} className="mt-1 text-xs text-destructive">
          Not sent. Tap to retry.
        </button>
      )}
    </motion.div>
  );
};
