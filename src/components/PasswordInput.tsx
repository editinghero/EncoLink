import { useState } from 'react';
import { Eye, EyeOff, KeyRound } from 'lucide-react';
import { motion } from 'motion/react';
import { calculatePasswordStrength } from '../lib/crypto';

interface PasswordInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  showStrength?: boolean;
  onGenerate?: () => void;
  onEnter?: () => void;
  autoFocus?: boolean;
}

const STRENGTH_BAR_COLORS = [
  'bg-destructive',
  'bg-warning',
  'bg-success',
  'bg-primary',
];

const STRENGTH_TEXT_COLORS = [
  'text-destructive',
  'text-warning',
  'text-success',
  'text-primary',
];

export function PasswordInput({
  id,
  label,
  value,
  onChange,
  placeholder = 'Enter password',
  showStrength = false,
  onGenerate,
  onEnter,
  autoFocus = false,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const strength = showStrength ? calculatePasswordStrength(value) : null;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="block text-sm font-medium text-foreground/90"
        >
          {label}
        </label>
        {onGenerate && (
          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.95 }}
            onClick={onGenerate}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary bg-primary/12 hover:bg-primary/20 py-1 px-3 rounded-full whitespace-nowrap shrink-0 transition-colors"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Generate</span>
          </motion.button>
        )}
      </div>

      <div className="relative flex items-center">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && onEnter) {
              e.preventDefault();
              onEnter();
            }
          }}
          placeholder={placeholder}
          autoComplete="off"
          autoFocus={autoFocus}
          className="w-full h-12 pl-4 pr-12 rounded-2xl bg-surface-2/75 border border-border text-foreground placeholder:text-muted-foreground/70 text-[15px] font-mono focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-150"
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute right-1.5 h-9 w-9 flex items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
        >
          {visible ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
        </button>
      </div>

      {showStrength && value.length > 0 && strength && (
        <div className="flex items-center gap-3 pt-1 px-1">
          <div className="flex-1 grid grid-cols-4 gap-1.5">
            {[0, 1, 2, 3].map((step) => (
              <div
                key={step}
                className={`h-1.5 rounded-full transition-colors duration-200 ${
                  step <= strength.score
                    ? STRENGTH_BAR_COLORS[strength.score]
                    : 'bg-secondary'
                }`}
              />
            ))}
          </div>
          <span className={`text-xs font-semibold tabular-nums shrink-0 ${STRENGTH_TEXT_COLORS[strength.score]}`}>
            {strength.label}
          </span>
        </div>
      )}
    </div>
  );
}
