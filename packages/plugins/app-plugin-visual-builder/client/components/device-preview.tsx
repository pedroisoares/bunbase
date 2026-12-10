import { useTranslation } from '@nocobase/i18n/client';
import { Monitor, RotateCw, Smartphone, Tablet } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { useHref } from 'react-router';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import { Button } from './ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/dialog.js';

type PreviewDevice = 'phone' | 'tablet' | 'desktop';

/** The screens a page is previewed on, by the width in CSS pixels the browser gives the page. */
const PREVIEW_DEVICES: Readonly<
  Record<
    PreviewDevice,
    {
      readonly width: number;
      readonly height: number;
      readonly icon: typeof Monitor;
    }
  >
> = {
  phone: { width: 390, height: 780, icon: Smartphone },
  tablet: { width: 768, height: 960, icon: Tablet },
  desktop: { width: 1280, height: 800, icon: Monitor },
};

/**
 * Shows the page at `path` as a phone, a tablet or a computer shows it: the application in a frame as wide as that
 * screen, so its own layout rules (blocks side by side or stacked, the menu folded) apply as they would there. The
 * frame shows the page as saved; with `unsaved`, it says that the changes being made are not in it yet.
 */
export function DevicePreviewButton(props: {
  readonly path: string;
  readonly unsaved?: boolean;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const [device, setDevice] = useState<PreviewDevice>();
  return (
    <>
      <Button variant='outline' size='sm' onClick={() => setDevice('phone')}>
        <Smartphone data-icon='inline-start' />
        {t('preview.open')}
      </Button>
      {device ? (
        <DevicePreviewDialog
          path={props.path}
          device={device}
          unsaved={props.unsaved === true}
          onDevice={setDevice}
          onClose={() => setDevice(undefined)}
        />
      ) : null}
    </>
  );
}

function DevicePreviewDialog(props: {
  readonly path: string;
  readonly device: PreviewDevice;
  readonly unsaved: boolean;
  readonly onDevice: (device: PreviewDevice) => void;
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const href = useHref(props.path);
  // Changing the key loads the page again, as after saving it in another tab.
  const [load, setLoad] = useState(0);
  const { width, height } = PREVIEW_DEVICES[props.device];
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <DialogContent className='max-h-[95dvh] gap-3 overflow-hidden sm:max-w-[min(95vw,1340px)]'>
        <DialogHeader>
          <DialogTitle>{t('preview.title')}</DialogTitle>
          <DialogDescription>
            {props.unsaved ? t('preview.unsaved') : t('preview.description')}
          </DialogDescription>
        </DialogHeader>
        <div className='flex flex-wrap items-center gap-2'>
          <div
            role='radiogroup'
            aria-label={t('preview.device')}
            className='inline-flex rounded-lg border p-0.5'
          >
            {(Object.keys(PREVIEW_DEVICES) as PreviewDevice[]).map((key) => {
              const Icon = PREVIEW_DEVICES[key].icon;
              const chosen = key === props.device;
              return (
                <button
                  key={key}
                  type='button'
                  role='radio'
                  aria-checked={chosen}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm ${
                    chosen
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-muted'
                  }`}
                  onClick={() => props.onDevice(key)}
                >
                  <Icon aria-hidden className='size-4' />
                  {t(`preview.devices.${key}`)}
                  <span className='text-xs opacity-70'>
                    {PREVIEW_DEVICES[key].width}px
                  </span>
                </button>
              );
            })}
          </div>
          <Button
            variant='ghost'
            size='sm'
            onClick={() => setLoad(load + 1)}
            title={t('preview.reload')}
          >
            <RotateCw data-icon='inline-start' />
            {t('preview.reload')}
          </Button>
        </div>
        <div className='max-h-[75dvh] overflow-auto rounded-lg border bg-muted/40 p-3'>
          <iframe
            key={load}
            title={t('preview.frame', {
              device: t(`preview.devices.${props.device}`),
            })}
            src={href}
            width={width}
            height={height}
            style={{ width, height }}
            className='mx-auto block rounded-md border bg-background shadow-sm'
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
