import { ImagePlus, SendHorizontal, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ClipboardEvent, KeyboardEvent } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
const MAX_TEXT_LENGTH = 4000;
// How often "still typing" is repeated, and how long a pause counts as stopping.
const TYPING_REPEAT_MS = 2000;

export interface Draft {
  text?: string;
  file?: File;
  previewUrl?: string;
}

interface MessageComposerProps {
  onSend: (draft: Draft) => void;
  onTyping: (isTyping: boolean) => void;
}

export const MessageComposer = ({ onSend, onTyping }: MessageComposerProps) => {
  const [text, setText] = useState('');
  const [attachment, setAttachment] = useState<{ file: File; previewUrl: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const lastTypingAtRef = useRef(0);
  const idleTimerRef = useRef<number>(undefined);
  const onTypingRef = useRef(onTyping);
  // Opening the keyboard uninvited on a phone hides half the conversation.
  const [autoFocus] = useState(() => window.matchMedia('(pointer: fine)').matches);

  useEffect(() => {
    onTypingRef.current = onTyping;
  });

  const stopTyping = () => {
    window.clearTimeout(idleTimerRef.current);
    if (lastTypingAtRef.current === 0) return;
    lastTypingAtRef.current = 0;
    onTypingRef.current(false);
  };

  // Leaving the conversation ends the typing indicator.
  useEffect(() => () => stopTyping(), []);

  const noteTyping = (value: string) => {
    setText(value);
    if (!value) return stopTyping();
    window.clearTimeout(idleTimerRef.current);
    idleTimerRef.current = window.setTimeout(stopTyping, TYPING_REPEAT_MS);
    if (Date.now() - lastTypingAtRef.current < TYPING_REPEAT_MS) return;
    lastTypingAtRef.current = Date.now();
    onTyping(true);
  };

  const attach = (file: File | undefined) => {
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type))
      return void toast.error('Choose a PNG, JPEG, WebP or GIF image');
    if (file.size > MAX_IMAGE_BYTES) return void toast.error('Images must be under 10 MB');
    if (attachment) URL.revokeObjectURL(attachment.previewUrl);
    setAttachment({ file, previewUrl: URL.createObjectURL(file) });
  };

  const removeAttachment = () => {
    if (attachment) URL.revokeObjectURL(attachment.previewUrl);
    setAttachment(null);
  };

  const submit = () => {
    const trimmed = text.trim();
    if (!trimmed && !attachment) return;
    onSend({ text: trimmed || undefined, ...attachment });
    setText('');
    setAttachment(null);
    stopTyping();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    // While composing (for example Hindi or Japanese input), Enter picks a suggestion.
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    submit();
  };

  const onPaste = (event: ClipboardEvent) => {
    const [file] = event.clipboardData.files;
    if (!file) return;
    event.preventDefault();
    attach(file);
  };

  return (
    <div className="border-t p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      {attachment && (
        <div className="relative mb-2 w-fit">
          <img src={attachment.previewUrl} alt="To send" className="h-24 rounded-lg" />
          <Button
            variant="secondary"
            size="icon-xs"
            onClick={removeAttachment}
            aria-label="Remove image"
            className="absolute -top-2 -right-2 rounded-full shadow"
          >
            <X />
          </Button>
        </div>
      )}
      <div className="flex items-end gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept={IMAGE_TYPES.join(',')}
          hidden
          onChange={event => {
            attach(event.target.files?.[0]);
            event.target.value = '';
          }}
        />
        <Button
          variant="ghost"
          size="icon-lg"
          className="size-10 rounded-full"
          onClick={() => fileInputRef.current?.click()}
          aria-label="Attach an image"
        >
          <ImagePlus className="size-5" />
        </Button>
        <Textarea
          value={text}
          onChange={event => noteTyping(event.target.value)}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          autoFocus={autoFocus}
          maxLength={MAX_TEXT_LENGTH}
          rows={1}
          placeholder="Message"
          aria-label="Message"
          className="max-h-32 min-h-10 resize-none rounded-3xl bg-muted px-4 py-2"
        />
        <Button
          size="icon-lg"
          className="size-10 rounded-full"
          onClick={submit}
          disabled={!text.trim() && !attachment}
          aria-label="Send"
        >
          <SendHorizontal className="size-5" />
        </Button>
      </div>
    </div>
  );
};
