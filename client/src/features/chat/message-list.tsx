import { ArrowDown, LoaderCircle } from 'lucide-react';
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { formatDay, isSameDay } from '@/lib/format';

import { MessageBubble } from './message-bubble';
import type { ThreadItem } from './message-bubble';

const STICK_DISTANCE_PX = 80;
const JUMP_DISTANCE_PX = 300;
const GROUP_GAP_MS = 5 * 60 * 1000;

const isSameGroup = (a: ThreadItem, b: ThreadItem) =>
  a.isMine === b.isMine &&
  isSameDay(a.createdAt, b.createdAt) &&
  Date.parse(b.createdAt) - Date.parse(a.createdAt) < GROUP_GAP_MS;

const TypingDots = () => (
  <div
    aria-label="Typing"
    className="mt-2 flex w-fit gap-1 rounded-2xl rounded-bl-sm bg-card px-4 py-3 ring-1 ring-border"
  >
    {[0, 150, 300].map(delay => (
      <span
        key={delay}
        style={{ animationDelay: `${delay}ms` }}
        className="size-1.5 animate-bounce rounded-full bg-muted-foreground"
      />
    ))}
  </div>
);

interface MessageListProps {
  items: ThreadItem[];
  isTyping: boolean;
  hasOlder: boolean;
  isLoadingOlder: boolean;
  onLoadOlder: () => void;
}

export const MessageList = ({
  items,
  isTyping,
  hasOlder,
  isLoadingOlder,
  onLoadOlder,
}: MessageListProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const isStuckRef = useRef(true);
  const heightBeforeOlderRef = useRef<number | null>(null);
  const [showJump, setShowJump] = useState(false);
  const [openImage, setOpenImage] = useState<string | null>(null);
  // Only messages that arrive while the conversation is open animate in.
  const [openedAt] = useState(() => Date.now());

  const firstKey = items[0]?.key;
  const last = items.at(-1);

  const scrollToBottom = () => {
    const container = containerRef.current;
    if (container) container.scrollTop = container.scrollHeight;
  };

  // Covers new messages, the typing bubble and images that grow as they load.
  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    const observer = new ResizeObserver(() => {
      if (isStuckRef.current) scrollToBottom();
    });
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  // Keeps the reader's place when older messages are added above it.
  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container || heightBeforeOlderRef.current === null) return;
    container.scrollTop += container.scrollHeight - heightBeforeOlderRef.current;
    heightBeforeOlderRef.current = null;
  }, [firstKey]);

  // Sending always brings you to your own message.
  useLayoutEffect(() => {
    if (last?.state !== 'sending') return;
    isStuckRef.current = true;
    scrollToBottom();
  }, [last?.key, last?.state]);

  const loadOlder = () => {
    if (!hasOlder || isLoadingOlder) return;
    heightBeforeOlderRef.current = containerRef.current?.scrollHeight ?? null;
    onLoadOlder();
  };

  const onScroll = () => {
    const container = containerRef.current;
    if (!container) return;
    const distance = container.scrollHeight - container.scrollTop - container.clientHeight;
    isStuckRef.current = distance < STICK_DISTANCE_PX;
    setShowJump(distance > JUMP_DISTANCE_PX);
    if (container.scrollTop < STICK_DISTANCE_PX) loadOlder();
  };

  return (
    <div className="relative min-h-0 flex-1 bg-muted/40">
      <div
        ref={containerRef}
        onScroll={onScroll}
        className="h-full overflow-y-auto [overflow-anchor:none]"
      >
        <div ref={contentRef} className="flex min-h-full flex-col justify-end px-3 py-4 sm:px-6">
          {hasOlder && (
            <Button variant="ghost" size="sm" className="mx-auto" onClick={loadOlder}>
              {isLoadingOlder && <LoaderCircle className="animate-spin" />}
              Load earlier messages
            </Button>
          )}
          {items.map((item, index) => {
            const previous = items[index - 1];
            const next = items[index + 1];
            const startsDay = !previous || !isSameDay(previous.createdAt, item.createdAt);
            const joinsPrevious = previous !== undefined && isSameGroup(previous, item);
            return (
              <Fragment key={item.key}>
                {startsDay && (
                  <p className="mx-auto my-3 rounded-full bg-card px-3 py-1 text-xs text-muted-foreground ring-1 ring-border">
                    {formatDay(item.createdAt)}
                  </p>
                )}
                <div className={joinsPrevious ? 'mt-0.5' : 'mt-3'}>
                  <MessageBubble
                    item={item}
                    isLastOfGroup={!next || !isSameGroup(item, next)}
                    shouldAnimate={Date.parse(item.createdAt) > openedAt}
                    onOpenImage={setOpenImage}
                  />
                </div>
              </Fragment>
            );
          })}
          {isTyping && <TypingDots />}
        </div>
      </div>

      {showJump && (
        <Button
          variant="outline"
          size="icon-lg"
          onClick={scrollToBottom}
          aria-label="Jump to latest message"
          className="absolute right-4 bottom-4 rounded-full shadow-md"
        >
          <ArrowDown />
        </Button>
      )}

      <Dialog open={openImage !== null} onOpenChange={open => !open && setOpenImage(null)}>
        <DialogContent className="p-2 sm:max-w-3xl" aria-describedby={undefined}>
          <DialogTitle className="sr-only">Shared image</DialogTitle>
          {openImage && (
            <img src={openImage} alt="Shared" className="max-h-[80dvh] w-full object-contain" />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
