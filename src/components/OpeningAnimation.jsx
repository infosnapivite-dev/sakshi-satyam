import React, { useRef, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import videoSrc from '../assets/opening-animation.mp4';
import waxSealImg from '../assets/wax-seal.webp';

/**
 * Synthesizes a crisp, physical wax-seal crack/snap sound via Web Audio API.
 * Requires zero external audio files and triggers with zero latency.
 */
function playWaxCrackSound() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
    const now = ctx.currentTime;

    // 1. Crisp initial crack/pop (damped oscillator)
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.08);

    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);

    // 2. Parchment / wax peel rustle (bandpass filtered noise burst)
    const bufferSize = Math.floor(ctx.sampleRate * 0.09);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.Q.setValueAtTime(3.0, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.22, now + 0.02);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now + 0.015);
  } catch (e) {
    // Audio is a purely optional enhancement; gracefully ignore if blocked
  }
}

// Framer motion variants for the physical wax seal removal
const sealVariants = {
  idle: {
    scale: 1,
    y: 0,
    rotate: 0,
    opacity: 1,
    transition: {
      duration: 0.3,
    },
  },
  hover: {
    scale: 1.06,
    y: -3,
    transition: {
      duration: 0.22,
      ease: [0.22, 1, 0.36, 1],
    },
  },
  tap: {
    scale: 0.94,
    y: 1,
    transition: {
      duration: 0.08,
    },
  },
  break: {
    scale: [0.98, 1.04, 1.1],
    y: [0, -6, -16],
    rotate: [0, -2, -5],
    opacity: [1, 0.8, 0],
    filter: [
      'drop-shadow(0 12px 24px rgba(72, 36, 54, 0.42)) blur(0px)',
      'drop-shadow(0 18px 30px rgba(72, 36, 54, 0.25)) blur(1px)',
      'drop-shadow(0 22px 35px rgba(72, 36, 54, 0)) blur(6px)',
    ],
    transition: {
      duration: 1.4,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

/**
 * Opening Animation Video Component with Interactive Wax Seal
 * - Displays the closed envelope with a photorealistic 3D Rose/Terracotta (#ae8273) Wax Seal
 * - Features the couple's monogram logo embossed in antique gold
 * - User clicks/taps the seal to break/peel it off with lifelike physics & audio
 * - Seamlessly transitions into playing the opening animation video
 * - Freezes on final frame upon completion and triggers onEnded()
 */
export default function OpeningAnimation({ onEnded, onStart }) {
  const videoRef = useRef(null);
  const [isBreaking, setIsBreaking] = useState(false);
  const [isSealRemoved, setIsSealRemoved] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);

  // Prime and preload video on iOS immediately when mounted
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = true;
      videoRef.current.defaultMuted = true;
      videoRef.current.load();
    }
  }, []);

  const handleBreakSeal = (e) => {
    if (e) e.stopPropagation();
    if (isBreaking || hasStarted) return;

    setIsBreaking(true);
    playWaxCrackSound();
    onStart?.();

    // CRITICAL FOR IOS: Call play() synchronously inside the user touch/click event handler.
    // iOS Safari revokes media playback permissions if play() is deferred into a setTimeout callback!
    if (videoRef.current) {
      videoRef.current.muted = true;
      videoRef.current.defaultMuted = true;
      const playPromise = videoRef.current.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            setHasStarted(true);
          })
          .catch((err) => {
            console.warn('Playback error:', err);
          });
      }
    }

    // Remove seal from DOM after smooth break animation completes
    setTimeout(() => {
      setIsSealRemoved(true);
    }, 1400);
  };

  const handleVideoEnded = () => {
    if (onEnded) {
      onEnded();
    }
  };

  return (
    <div
      onClick={handleBreakSeal}
      className="relative w-full h-full bg-[#e4b19e] select-none cursor-pointer overflow-hidden flex items-center justify-center gpu-layer"
      style={{
        transform: 'translate3d(0, 0, 0)',
        backfaceVisibility: 'hidden',
        willChange: 'transform, opacity',
      }}
    >
      {/* Opening Envelope Video */}
      <video
        ref={videoRef}
        src={videoSrc}
        muted
        defaultMuted
        playsInline
        webkit-playsinline="true"
        x5-playsinline="true"
        disablePictureInPicture
        disableRemotePlayback
        controls={false}
        loop={false}
        preload="auto"
        autoPlay={false}
        onEnded={handleVideoEnded}
        className="w-full h-full object-cover pointer-events-none gpu-layer"
        style={{
          width: '100%',
          height: 'calc(100% + 3px)',
          display: 'block',
        }}
      />

      {/* Red Maroon Wax Seal Overlay with Logo */}
      <AnimatePresence>
        {!isSealRemoved && (
          <div
            className="absolute inset-0 pointer-events-none z-20 flex flex-col items-center justify-center"
            style={{
              perspective: '1000px',
            }}
          >
            {/* Flap Announcement: "A beautiful beginning awaits..." centered in top half of envelope */}
            <div
              className="absolute pointer-events-none select-none z-10 flex flex-col items-center text-center"
              style={{
                left: '50%',
                top: '42%',
                transform: 'translate(-50%, -50%)',
                width: '90%',
                maxWidth: '320px',
              }}
            >
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={isBreaking ? { opacity: 0, y: -10, filter: 'blur(3px)' } : { opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ duration: isBreaking ? 0.9 : 0.8, ease: [0.16, 1, 0.3, 1] }}
                className="w-full flex flex-col items-center"
              >
                <p className="font-cormorant font-semibold text-[20px] sm:text-[22px] text-[#80484e] leading-[1.22] tracking-[0.025em]">
                  A beautiful beginning
                </p>
                <p className="font-cormorant font-semibold text-[20px] sm:text-[22px] text-[#80484e] leading-[1.22] tracking-[0.025em] mt-0.5">
                  awaits...
                </p>

                {/* Delicate Gold Heart Ornament Divider */}
                <div className="flex items-center justify-center gap-1.5 w-[140px] sm:w-[155px] opacity-80 mt-2 sm:mt-2.5">
                  <div className="h-[0.75px] flex-1 bg-gradient-to-r from-transparent via-[#bfa682] to-[#bfa682]" />
                  <div className="w-[3px] h-[3px] rotate-45 bg-[#bfa682]" />
                  <svg
                    className="w-2.5 h-2.5 fill-[#bfa682] text-[#bfa682] shrink-0"
                    viewBox="0 0 24 24"
                  >
                    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                  </svg>
                  <div className="w-[3px] h-[3px] rotate-45 bg-[#bfa682]" />
                  <div className="h-[0.75px] flex-1 bg-gradient-to-l from-transparent via-[#bfa682] to-[#bfa682]" />
                </div>
              </motion.div>
            </div>

            {/* Wax Seal Positioning Container — Exactly Centered on Flap Junction */}
            <div
              className="absolute pointer-events-auto cursor-pointer flex items-center justify-center select-none"
              style={{
                left: '50%',
                top: '63.8%',
                transform: 'translate(-50%, -50%)',
                width: '118px',
                height: '118px',
              }}
            >
              <motion.div
                onClick={handleBreakSeal}
                variants={sealVariants}
                initial="idle"
                animate={isBreaking ? 'break' : 'idle'}
                whileHover={!isBreaking ? 'hover' : undefined}
                whileTap={!isBreaking ? 'tap' : undefined}
                className="relative w-full h-full flex items-center justify-center select-none"
                aria-label="Break seal to open invitation"
                role="button"
              >
                {/* Ultra-realistic 3D Floral Wax Seal Image */}
                <img
                  src={waxSealImg}
                  alt="Sakshi & Satyam Royal Wax Seal"
                  className="w-full h-full object-contain pointer-events-none select-none drop-shadow-[0_12px_24px_rgba(72,36,54,0.42)]"
                  draggable="false"
                />

                {/* Ambient Pulsing Glow around Seal (idle only) */}
                {!isBreaking && (
                  <motion.div
                    animate={{
                      scale: [1, 1.08, 1],
                      opacity: [0.35, 0.65, 0.35],
                    }}
                    transition={{
                      duration: 2.2,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="absolute inset-0 rounded-full bg-gradient-to-tr from-[#9b6279]/35 via-[#c99f64]/30 to-transparent blur-md pointer-events-none -z-10"
                  />
                )}
              </motion.div>
            </div>

            {/* Bottom Call to Action: "Click to open" */}
            <div
              className="absolute pointer-events-none select-none z-10 flex flex-col items-center text-center"
              style={{
                left: '50%',
                top: 'calc(63.8% + 108px)',
                transform: 'translate(-50%, 0)',
              }}
            >
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={
                  isBreaking
                    ? { opacity: 0, y: 8, filter: 'blur(3px)' }
                    : { opacity: [0.72, 1, 0.72], y: [0, -1.5, 0], filter: 'blur(0px)' }
                }
                transition={
                  isBreaking
                    ? { duration: 0.55, ease: 'easeOut' }
                    : {
                      duration: 2.2,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }
                }
                className="font-cormorant font-semibold text-[13px] sm:text-[14.5px] text-[#80484e] tracking-[0.08em] whitespace-nowrap"
              >
                Click to open
              </motion.p>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Permanent Post-Opening Text: "An invitation, sealed with love."
          Smoothly replaces "Click to open" once the seal is clicked, remaining permanently visible as real typography */}
      {isBreaking && (
        <div
          className="absolute pointer-events-none select-none z-10 flex flex-col items-center text-center left-1/2 -translate-x-1/2"
          style={{
            top: 'calc(63.8% + 82px)',
            width: '300px',
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{
              delay: 0.5,
              duration: 1.0,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="w-full flex flex-col items-center justify-center text-center"
          >
            <p
              className="font-script text-[27px] sm:text-[30px] text-[#80484e] leading-[1.08] tracking-[0.015em] whitespace-nowrap drop-shadow-[0_1px_2px_rgba(255,255,255,0.4)]"
              style={{
                fontFamily: "'Alex Brush', 'Great Vibes', 'Cormorant Garamond', cursive, serif",
              }}
            >
              An invitation,
            </p>
            <p
              className="font-script text-[27px] sm:text-[30px] text-[#80484e] leading-[1.08] tracking-[0.015em] whitespace-nowrap -mt-0.5 sm:-mt-1 drop-shadow-[0_1px_2px_rgba(255,255,255,0.4)]"
              style={{
                fontFamily: "'Alex Brush', 'Great Vibes', 'Cormorant Garamond', cursive, serif",
              }}
            >
              sealed with love.
            </p>

            {/* Delicate Antique Gold Star Ornament Divider */}
            <div className="flex items-center justify-center gap-2 w-[125px] sm:w-[140px] opacity-85 mt-2 sm:mt-2.5">
              <div className="h-[0.75px] flex-1 bg-gradient-to-r from-transparent via-[#bfa682] to-[#bfa682]" />
              <div className="w-[2.5px] h-[2.5px] rounded-full bg-[#bfa682]" />
              <svg
                className="w-3.5 h-3.5 fill-[#bfa682] text-[#bfa682] shrink-0"
                viewBox="0 0 24 24"
              >
                <path d="M12 0 L14.5 9.5 L24 12 L14.5 14.5 L12 24 L9.5 14.5 L0 12 L9.5 9.5 Z" />
              </svg>
              <div className="w-[2.5px] h-[2.5px] rounded-full bg-[#bfa682]" />
              <div className="h-[0.75px] flex-1 bg-gradient-to-l from-transparent via-[#bfa682] to-[#bfa682]" />
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
