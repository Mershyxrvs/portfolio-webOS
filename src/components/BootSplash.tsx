import { motion } from 'framer-motion';
import { content } from '../content/content';

export function BootSplash({ onSkip }: { onSkip: () => void }) {
  return (
    <motion.button
      type="button"
      data-testid="boot-splash"
      aria-label="Skip boot splash"
      onClick={onSkip}
      className="fixed inset-0 z-[100] flex cursor-pointer flex-col items-center justify-center gap-8 bg-black text-white"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      <span className="text-7xl" aria-hidden="true">{content.identity.avatarInitials}</span>
      <span className="h-1.5 w-52 overflow-hidden rounded-full bg-white/25">
        <span className="boot-bar block h-full rounded-full bg-white" />
      </span>
      <span className="text-sm text-white/60">{content.copy.shell.bootSkipHint}</span>
    </motion.button>
  );
}
