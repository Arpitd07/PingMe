import { X } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { UserAvatar } from '@/components/user-avatar';
import type { PublicProfile } from '@/types/api';

import { ImageDialog } from './image-dialog';
import { useMessages } from './use-chats';

export const ChatDetails = ({ peer, onClose }: { peer: PublicProfile; onClose: () => void }) => {
  const { data: messages } = useMessages(peer.id);
  const [openImage, setOpenImage] = useState<string | null>(null);
  const images = (messages ?? []).flatMap(({ id, imageUrl }) =>
    imageUrl ? [{ id, imageUrl }] : [],
  );

  return (
    <aside className="absolute inset-0 z-10 flex flex-col bg-surface lg:static lg:w-80 lg:shrink-0 lg:border-l">
      <header className="flex h-16 shrink-0 items-center justify-end border-b px-3">
        <Button variant="ghost" size="icon-lg" onClick={onClose} aria-label="Close details">
          <X />
        </Button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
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
                <button
                  type="button"
                  aria-label="Open photo"
                  onClick={() => setOpenImage(image.imageUrl)}
                  className="block w-full overflow-hidden rounded-md"
                >
                  <img src={image.imageUrl} alt="" className="aspect-square w-full object-cover" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <ImageDialog url={openImage} onClose={() => setOpenImage(null)} />
    </aside>
  );
};
