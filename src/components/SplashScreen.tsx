import { useEffect } from 'react';
import { motion } from 'motion/react';

interface SplashScreenProps {
  onFinish: () => void;
}

export function SplashScreen({ onFinish }: SplashScreenProps) {
  useEffect(() => {
    const timer = window.setTimeout(onFinish, 1450);
    return () => window.clearTimeout(timer);
  }, [onFinish]);

  return (
    <motion.div
      className="kagoz-splash"
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      onClick={onFinish}
      aria-label="KAGOZ চালু হচ্ছে"
    >
      <div className="kagoz-splash-inner">
        <div className="kagoz-splash-mark">
          <motion.div
            className="kagoz-splash-ring"
            initial={{ scale: 0.72, opacity: 0 }}
            animate={{ scale: [0.72, 1.18, 1.3], opacity: [0, 0.55, 0] }}
            transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
          />
          <motion.div
            className="kagoz-splash-iconwrap"
            initial={{ scale: 0.65, opacity: 0, rotate: -6 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          >
            <img
              src="/assets/aistudio/IMG-20261209-WA0027_634514bc.jpg"
              alt="KAGOZ লোগো"
              className="kagoz-splash-img"
            />
          </motion.div>
        </div>

        <motion.div
          className="kagoz-splash-text"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        >
          <strong>KAGOZ</strong>
          <motion.span
            className="kagoz-splash-line"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ delay: 0.42, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          />
          <small>THOUGHTS, KEPT WELL.</small>
        </motion.div>
      </div>
    </motion.div>
  );
}
