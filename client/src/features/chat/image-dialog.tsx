import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

/** A shared photo at full size. Open while there is a URL to show. */
export const ImageDialog = ({ url, onClose }: { url: string | null; onClose: () => void }) => (
  <Dialog open={url !== null} onOpenChange={open => !open && onClose()}>
    <DialogContent className="p-2 sm:max-w-3xl" aria-describedby={undefined}>
      <DialogTitle className="sr-only">Shared image</DialogTitle>
      {url && <img src={url} alt="Shared" className="max-h-[80dvh] w-full object-contain" />}
    </DialogContent>
  </Dialog>
);
