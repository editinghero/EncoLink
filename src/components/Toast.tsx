import { AlertCircle, Check, Info } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { ToastItem } from '../types/encolink';

interface ToastProps {
  toast: ToastItem | null;
}

export function Toast({ toast }: ToastProps) {
  return (
    <div className="fixed bottom-20 md:bottom-7 inset-x-0 z-50 flex justify-center px-4 pointer-events-none">
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 14, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 460, damping: 32 }}
            role="status"
            aria-live="polite"
            className="pointer-events-auto flex items-center gap-2.5 px-5 py-3 rounded-full bg-card text-card-foreground shadow-lift border border-border text-sm font-semibold max-w-sm"
          >
            {toast.type === 'success' && (
              <Check className="w-4 h-4 text-success shrink-0" />
            )}
            {toast.type === 'error' && (
              <AlertCircle className="w-4 h-4 text-destructive shrink-0" />
            )}
            {toast.type === 'info' && (
              <Info className="w-4 h-4 text-primary shrink-0" />
            )}
            <span className="truncate">{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
