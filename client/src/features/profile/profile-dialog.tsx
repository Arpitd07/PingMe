import { useQueryClient } from '@tanstack/react-query';
import { Camera, LoaderCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { UserAvatar } from '@/components/user-avatar';
import { useCurrentUser } from '@/features/auth/current-user';
import { updateMe, uploadImage } from '@/lib/api';

import { DeleteAccountForm } from './delete-account-form';

const ProfileForm = ({ onSaved }: { onSaved: () => void }) => {
  const me = useCurrentUser();
  const queryClient = useQueryClient();
  const [fullName, setFullName] = useState(me.fullName);
  const [bio, setBio] = useState(me.bio);
  const [photo, setPhoto] = useState<{ file: File; previewUrl: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo.previewUrl);
    },
    [photo],
  );

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    try {
      const avatarUrl = photo ? await uploadImage(photo.file) : undefined;
      queryClient.setQueryData(['me'], await updateMe({ fullName, bio, avatarUrl }));
      onSaved();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save');
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="grid gap-4">
      <label className="relative mx-auto cursor-pointer">
        <UserAvatar
          user={{ fullName, avatarUrl: photo?.previewUrl ?? me.avatarUrl }}
          className="size-24 text-2xl"
        />
        <span className="absolute right-0 bottom-0 rounded-full bg-primary p-2 text-primary-foreground">
          <Camera className="size-4" />
        </span>
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          aria-label="Change photo"
          onChange={event => {
            const file = event.target.files?.[0];
            if (file) setPhoto({ file, previewUrl: URL.createObjectURL(file) });
          }}
        />
      </label>
      <div className="grid gap-2">
        <Label htmlFor="profile-name">Name</Label>
        <Input
          id="profile-name"
          value={fullName}
          onChange={event => setFullName(event.target.value)}
          maxLength={60}
          required
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="profile-bio">Bio</Label>
        <Textarea
          id="profile-bio"
          value={bio}
          onChange={event => setBio(event.target.value)}
          maxLength={280}
        />
      </div>
      <Button type="submit" size="lg" disabled={isSaving}>
        {isSaving && <LoaderCircle className="animate-spin" />}
        Save profile
      </Button>
    </form>
  );
};

const DELETE_WARNING_ID = 'delete-account-warning';

export const ProfileDialog = ({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) => {
  const [isDeleting, setIsDeleting] = useState(false);

  const changeOpen = (next: boolean) => {
    // Reopening always starts on the profile, never halfway into deleting it.
    if (!next) setIsDeleting(false);
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogContent aria-describedby={isDeleting ? DELETE_WARNING_ID : undefined}>
        <DialogHeader>
          <DialogTitle>{isDeleting ? 'Delete account' : 'Edit profile'}</DialogTitle>
        </DialogHeader>
        {isDeleting ? (
          <DeleteAccountForm warningId={DELETE_WARNING_ID} onCancel={() => setIsDeleting(false)} />
        ) : (
          <>
            <ProfileForm onSaved={() => changeOpen(false)} />
            <Button
              variant="link"
              className="justify-self-center text-destructive"
              onClick={() => setIsDeleting(true)}
            >
              Delete account
            </Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
