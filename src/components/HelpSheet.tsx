import { BottomSheet } from './BottomSheet';

interface HelpSheetProps {
  open: boolean;
  onClose: () => void;
}

export function HelpSheet({ open, onClose }: HelpSheetProps) {
  return (
    <BottomSheet open={open} onClose={onClose} title="About EncoLink">
      <div className="space-y-4 text-sm text-muted-foreground leading-relaxed">
        <div className="space-y-1">
          <h3 className="font-semibold text-foreground">
            Client-Side AES-256
          </h3>
          <p>
            Every link is encrypted and decrypted locally in your browser. Passwords and destination URLs never leave your device.
          </p>
        </div>

        <div className="space-y-1">
          <h3 className="font-semibold text-foreground">
            Decrypt & Go vs. Decrypt & Copy
          </h3>
          <p>
            Decrypt & Go opens the destination once and pauses auto-redirect if you return via the back button. Decrypt & Copy reveals and copies the link without leaving the page.
          </p>
        </div>

        <div className="space-y-1">
          <h3 className="font-semibold text-foreground">
            Time-Locked Links
          </h3>
          <p>
            Time-locked URLs verify the current time against server clocks so changing device time cannot bypass restrictions.
          </p>
        </div>
      </div>
    </BottomSheet>
  );
}
