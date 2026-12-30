import { X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { UserAvatar } from '@/components/user-avatar';
import type { PublicProfile } from '@/types/api';

import { useMessages } from './use-chats';

export const ChatDetails = ({ peer, onClose }: { peer: PublicProfile; onClose: () => void }) => {
  const { data: messages } = useMessages(peer.id);
  const images = (messages ?? []).flatMap(({ id, imageUrl }) =>
    imageUrl ? [{ id, imageUrl }] : [],
  );

  return (
    <aside className="absolute inset-0 z-10 overflow-y-auto bg-background p-4 lg:static lg:w-80 lg:shrink-0 lg:border-l">
      <Button variant="ghost" size="icon-lg" onClick={onClose} aria-label="Close details">
        <X />
      </Button>
      <div className="flex flex-col items-center gap-2 text-center">
        <UserAvatar user={peer} className="size-28 text-3xl" />
        <h3 className="text-lg font-semibold">{peer.fullName}</h3>
        <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">{peer.bio}</p>
      </div>
      <h4 className="mt-8 mb-2 text-sm font-medium">Shared photos</h4>
      {images.length === 0 ? (
        <p className="text-sm text-muted-foreground">No photos yet.</p>
      ) : (
        <ul className="grid grid-cols-3 gap-1.5">
          {images.toReversed().map(image => (
            <li key={image.id}>
              <a href={image.imageUrl} target="_blank" rel="noreferrer">
                <img
                  src={image.imageUrl}
                  alt=""
                  className="aspect-square rounded-md object-cover"
                />
              </a>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
};
