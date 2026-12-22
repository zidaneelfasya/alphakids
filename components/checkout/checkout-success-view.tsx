'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Receipt, Clock } from 'lucide-react';
import { formatRupiah } from '@/lib/utils';

interface CheckoutSuccessViewProps {
  orderNumber: string | null;
  programTitle: string | null;
  programCover: string | null;
  totalAmount: number | null;
  recipientName: string;
  redirectUrl: string;
  countdownSeconds?: number;
}

interface FireworkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  rotation: number;
  rotationSpeed: number;
  shape: 'rect' | 'circle';
}

const BRAND_CONFETTI_COLORS = ['#21b1db', '#ef599a', '#FFCC07', '#94BE3E', '#996AAC'];

export function CheckoutSuccessView({
  orderNumber,
  programTitle,
  programCover,
  totalAmount,
  recipientName,
  redirectUrl,
  countdownSeconds = 5,
}: CheckoutSuccessViewProps) {
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [secondsLeft, setSecondsLeft] = useState(countdownSeconds);

  // 1. Firework / Confetti burst effect ("efek petasan") on mount
  useEffect(() => {
    if (shouldReduceMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const particles: FireworkParticle[] = [];

    const spawnBurst = (originX: number, originY: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const speed = 3 + Math.random() * 6.5;
        particles.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2.5,
          size: 4 + Math.random() * 5,
          color: BRAND_CONFETTI_COLORS[Math.floor(Math.random() * BRAND_CONFETTI_COLORS.length)],
          alpha: 1,
          decay: 0.011 + Math.random() * 0.01,
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.25,
          shape: Math.random() > 0.4 ? 'rect' : 'circle',
        });
      }
    };

    // Launch 3 celebratory firework bursts (center, left, right)
    const w = window.innerWidth;
    const h = window.innerHeight;
    spawnBurst(w * 0.5, h * 0.32, 55);
    const t1 = window.setTimeout(() => spawnBurst(w * 0.28, h * 0.38, 40), 260);
    const t2 = window.setTimeout(() => spawnBurst(w * 0.72, h * 0.38, 40), 520);

    let animFrameId = 0;
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.14; // gravity
        p.vx *= 0.985; // air drag
        p.rotation += p.rotationSpeed;
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;

        if (p.shape === 'rect') {
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (particles.length > 0) {
        animFrameId = window.requestAnimationFrame(render);
      }
    };

    animFrameId = window.requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.cancelAnimationFrame(animFrameId);
    };
  }, [shouldReduceMotion]);

  // 2. Countdown timer with automatic redirect to the newly purchased program
  useEffect(() => {
    if (secondsLeft <= 0) {
      router.push(redirectUrl);
      return;
    }

    const timer = window.setTimeout(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [secondsLeft, redirectUrl, router]);

  const progressPercent =
    countdownSeconds > 0 ? Math.max(0, Math.min(100, (secondsLeft / countdownSeconds) * 100)) : 0;

  return (
    <>
      {/* Celebratory Confetti / Firework Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        data-testid="celebration-confetti"
        className="fixed inset-0 pointer-events-none z-50"
      />

      <motion.div
        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-lg mx-auto"
      >
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-7 sm:p-9 shadow-xl shadow-slate-900/5 text-center space-y-6">
          {/* Animated Checkmark Seal */}
          <div className="relative mx-auto size-24 flex items-center justify-center">
            {!shouldReduceMotion && (
              <motion.span
                aria-hidden="true"
                initial={{ scale: 0.7, opacity: 0.7 }}
                animate={{ scale: 1.35, opacity: 0 }}
                transition={{ duration: 1.2, ease: 'easeOut' }}
                className="absolute inset-0 rounded-full bg-emerald-400/30"
              />
            )}
            <motion.div
              initial={shouldReduceMotion ? { scale: 1 } : { scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 320, damping: 20 }}
              className="relative size-20 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border-2 border-emerald-500 flex items-center justify-center shadow-md shadow-emerald-500/15"
            >
              <svg
                viewBox="0 0 52 52"
                className="size-10 text-emerald-500"
                fill="none"
                aria-hidden="true"
              >
                <motion.path
                  d="M14 27.2L22.2 35.4L38.5 18.5"
                  stroke="currentColor"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={shouldReduceMotion ? { pathLength: 1 } : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.55, delay: 0.18, ease: 'easeOut' }}
                />
              </svg>
            </motion.div>
          </div>

          {/* Heading & Copy */}
          <div className="space-y-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
              Pembayaran Terkonfirmasi
            </span>
            <h1 className="text-2xl sm:text-3xl font-semibold font-sans tracking-tight text-slate-900 dark:text-white">
              Pembayaran Berhasil!
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed max-w-md mx-auto">
              Terima kasih, <span className="font-medium text-slate-800 dark:text-slate-200">{recipientName}</span>. Akses program belajar Anda di Alpha Kids kini siap digunakan.
            </p>
          </div>

          {/* Purchased Program & Order Summary */}
          {(programTitle || orderNumber) && (
            <div className="rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 p-4 text-left space-y-3">
              {programTitle && (
                <div className="flex items-center gap-3.5">
                  <div className="relative size-14 rounded-xl overflow-hidden bg-[#E8F8FA] dark:bg-slate-800 shrink-0 border border-slate-200/60 dark:border-slate-700">
                    <Image
                      src={programCover?.trim() || '/assets/img/hero_1.webp'}
                      alt={programTitle}
                      fill
                      sizes="56px"
                      className="object-cover"
                      unoptimized
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-[11px] font-medium text-[#21b1db] block">
                      Program Aktif
                    </span>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {programTitle}
                    </p>
                  </div>
                </div>
              )}

              <div className="pt-2.5 border-t border-slate-200/60 dark:border-slate-700/60 flex flex-wrap items-center justify-between gap-2 text-xs">
                {orderNumber && (
                  <div className="text-slate-500 dark:text-slate-400">
                    No. Pesanan:{' '}
                    <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                      {orderNumber}
                    </span>
                  </div>
                )}
                {totalAmount !== null && (
                  <div className="font-semibold text-slate-900 dark:text-white tabular-nums">
                    {totalAmount === 0 ? 'Gratis' : formatRupiah(totalAmount)}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Auto-Redirect Countdown Box */}
          <div className="space-y-2.5">
            <div className="inline-flex items-center justify-center gap-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              <Clock className="size-4 text-[#21b1db]" />
              <span>
                Mengalihkan ke ruang kelas Anda dalam{' '}
                <span
                  data-testid="redirect-countdown"
                  className="inline-flex items-center justify-center min-w-[1.5rem] px-1.5 py-0.5 rounded-md bg-[#E8F8FA] dark:bg-cyan-950/60 text-[#1891b4] dark:text-cyan-300 font-semibold tabular-nums"
                >
                  {secondsLeft}
                </span>{' '}
                detik...
              </span>
            </div>

            <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#21b1db] transition-all duration-1000 ease-linear"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col gap-2.5 pt-1">
            <Link
              href={redirectUrl}
              className="group inline-flex items-center justify-between w-full pl-6 pr-2 py-2 rounded-full bg-[#ef599a] hover:bg-[#df488a] text-white font-semibold text-xs sm:text-sm shadow-lg shadow-[#ef599a]/20 transition-all hover:scale-[1.01] active:scale-[0.99]"
            >
              <span>Buka Program Sekarang</span>
              <span className="size-9 rounded-full bg-white text-[#ef599a] flex items-center justify-center shrink-0 shadow-sm transition-transform duration-200 group-hover:scale-105 group-hover:translate-x-0.5">
                <ArrowRight className="size-4 stroke-[2.5]" />
              </span>
            </Link>

            <Link
              href="/dashboard/transactions"
              className="inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-[#21b1db] transition-colors"
            >
              <Receipt className="size-3.5" />
              <span>Lihat Riwayat Transaksi</span>
            </Link>
          </div>
        </div>
      </motion.div>
    </>
  );
}
