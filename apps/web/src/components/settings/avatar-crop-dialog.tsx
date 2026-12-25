'use client';

import { useState } from 'react';
import Cropper, { type Area, type Point } from 'react-easy-crop';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';

const MAX_ZOOM = 4;

type AvatarCropDialogProps = {
  src: string;
  isSaving: boolean;
  onCancel: () => void;
  onSave: (area: Area) => void;
};

export function AvatarCropDialog({ src, isSaving, onCancel, onSave }: AvatarCropDialogProps) {
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);

  function close() {
    if (!isSaving) onCancel();
  }

  return (
    <Modal
      open
      title="Crop your avatar"
      description="Drag the photo to choose what goes in the circle. Scroll or use the slider to zoom."
      onClose={close}
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-background">
        <Cropper
          image={src}
          crop={crop}
          zoom={zoom}
          maxZoom={MAX_ZOOM}
          aspect={1}
          cropShape="round"
          showGrid={false}
          onCropChange={setCrop}
          onZoomChange={setZoom}
          onCropComplete={(_, pixels) => setArea(pixels)}
        />
      </div>

      <label className="mt-4 flex items-center gap-3 text-sm text-muted">
        Zoom
        <input
          type="range"
          min={1}
          max={MAX_ZOOM}
          step={0.01}
          value={zoom}
          onChange={(event) => setZoom(Number(event.target.value))}
          className="w-full cursor-pointer accent-brand"
        />
      </label>

      <div className="mt-6 flex justify-end gap-3">
        <Button type="button" variant="secondary" onClick={close} disabled={isSaving}>
          Cancel
        </Button>
        <Button
          type="button"
          onClick={() => area && onSave(area)}
          disabled={!area}
          loading={isSaving}
          loadingLabel="Saving avatar"
        >
          Save avatar
        </Button>
      </div>
    </Modal>
  );
}
