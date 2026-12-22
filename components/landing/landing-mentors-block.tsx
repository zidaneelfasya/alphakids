'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { ScallopedBadge, DotGrid } from '@/components/landing/wonder-decorations';
import type { MentorsSectionContent } from '@/lib/cms';

interface LandingMentorsBlockProps {
  content: MentorsSectionContent;
}

export function LandingMentorsBlock({ content }: LandingMentorsBlockProps) {
  const shouldReduceMotion = useReducedMotion();
  const [currentPage, setCurrentPage] = useState(0);

  // 8 Unique Mentors featuring orang1.webp through orang8.webp with unique abstract shapes
  const allMentors = [
    {
      name: content?.mentor1Name || 'Kak Budi Prasetyo, S.Si.',
      role: content?.mentor1Role || 'Mentor OSN Matematika SD & SMP',
      institution: content?.mentor1Institution || 'Institut Teknologi Bandung (ITB)',
      achievement: content?.mentor1Achievement || 'Medalis Perak OSN Matematika',
      avatar: content?.mentor1Avatar || 'https://yxbjqatnmoqvanawxjyk.supabase.co/storage/v1/object/public/cms/orang1.webp',
      shape: '63% 37% 54% 46% / 40% 58% 42% 60%',
      decoration: null,
    },
    {
      name: content?.mentor2Name || 'Kak Sarah Amelia, M.Sc.',
      role: content?.mentor2Role || 'Mentor OSN IPA / Sains Terpadu',
      institution: content?.mentor2Institution || 'Universitas Gadjah Mada (UGM)',
      achievement: content?.mentor2Achievement || 'Peraih Emas OSN IPA Nasional',
      avatar: content?.mentor2Avatar || 'https://yxbjqatnmoqvanawxjyk.supabase.co/storage/v1/object/public/cms/orang2.webp',
      shape: '40% 60% 38% 62% / 62% 38% 62% 38%',
      decoration: (
        <svg
          viewBox="0 0 100 100"
          className="absolute -top-3 -left-3 size-14 text-[#FFCC07] pointer-events-none z-0"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
        >
          <path d="M 50,50 m -15,0 a 15,15 0 1,0 30,0 a 15,15 0 1,0 -30,0 m -10,0 a 25,25 0 1,0 50,0 a 25,25 0 1,0 -50,0" />
        </svg>
      ),
    },
    {
      name: content?.mentor3Name || 'Kak Nadia Utami, S.Pd.',
      role: content?.mentor3Role || 'Mentor OSN IPS Terpadu',
      institution: content?.mentor3Institution || 'Universitas Indonesia (UI)',
      achievement: content?.mentor3Achievement || 'Finalis OSN IPS & Peneliti Muda',
      avatar: content?.mentor3Avatar || 'https://yxbjqatnmoqvanawxjyk.supabase.co/storage/v1/object/public/cms/orang4.webp',
      shape: '38% 62% 65% 35% / 58% 40% 60% 42%',
      decoration: null,
    },
    {
      name: content?.mentor4Name || 'Kak Jacob Rama, S.T.',
      role: content?.mentor4Role || 'Logika & Eksplorasi Sains',
      institution: content?.mentor4Institution || 'Institut Teknologi Sepuluh Nopember (ITS)',
      achievement: content?.mentor4Achievement || 'Juara 1 Lomba Inovasi Ilmiah',
      avatar: content?.mentor4Avatar || 'https://yxbjqatnmoqvanawxjyk.supabase.co/storage/v1/object/public/cms/orang3.webp',
      shape: '68% 32% 60% 40% / 36% 64% 36% 64%',
      decoration: (
        <div className="absolute -top-4 -right-4 pointer-events-none opacity-80 scale-75 z-0">
          <DotGrid className="w-16 h-20" />
        </div>
      ),
    },
    {
      name: 'Kak Kevin Alamsyah, S.Si.',
      role: 'Juara ONMIPA & Fisika Seru',
      institution: 'Institut Teknologi Bandung (ITB)',
      achievement: 'Medalis Emas ONMIPA Fisika',
      avatar: '/assets/img/orang5.webp',
      shape: '55% 45% 68% 32% / 42% 60% 40% 58%',
      decoration: (
        <div className="absolute -top-3.5 -left-3.5 pointer-events-none opacity-80 scale-75 z-0">
          <ScallopedBadge className="size-14 text-[#FFCC07]" />
        </div>
      ),
    },
    {
      name: 'Kak Dimas Prayoga, S.Kom.',
      role: 'Algoritma & Pemecahan Masalah',
      institution: 'Universitas Indonesia (UI)',
      achievement: 'Finalis ICPC Asia Regional',
      avatar: '/assets/img/orang6.webp',
      shape: '42% 58% 35% 65% / 58% 42% 58% 42%',
      decoration: null,
    },
    {
      name: 'Kak Zahra Aulia, S.Si.',
      role: 'Sains Kreatif & Biologi Eksperimen',
      institution: 'Universitas Gadjah Mada (UGM)',
      achievement: 'Medalis Perunggu OSN Biologi',
      avatar: '/assets/img/orang7.webp',
      shape: '65% 35% 48% 52% / 38% 62% 38% 62%',
      decoration: (
        <div className="absolute -top-4 -right-4 pointer-events-none opacity-80 scale-75 z-0">
          <DotGrid className="w-16 h-20" />
        </div>
      ),
    },
    {
      name: 'Kak Fajar Ramadhan, S.Pd.',
      role: 'Matematika Nalaria Realistik',
      institution: 'Universitas Negeri Yogyakarta (UNY)',
      achievement: 'Pelatih Pembinaan Olimpiade SD',
      avatar: '/assets/img/orang8.webp',
      shape: '36% 64% 58% 42% / 50% 38% 62% 50%',
      decoration: null,
    },
  ];

  const MENTORS_PER_PAGE = 4;
  const totalPages = Math.ceil(allMentors.length / MENTORS_PER_PAGE);

  const handleNext = () => {
    setCurrentPage((prev) => (prev + 1) % totalPages);
  };

  const handlePrev = () => {
    setCurrentPage((prev) => (prev - 1 + totalPages) % totalPages);
  };

  const visibleMentors = allMentors.slice(
    currentPage * MENTORS_PER_PAGE,
    (currentPage + 1) * MENTORS_PER_PAGE
  );

  return (
    <section id="mentor" className="py-24 sm:py-32 bg-[#21b1db] text-white relative overflow-hidden">
      {/* Top-Left: Bright Yellow Scalloped Sunburst Badge */}
      <div className="absolute top-8 left-8 sm:top-14 sm:left-14 z-10 pointer-events-none">
        <ScallopedBadge className="size-20 sm:size-24 text-[#FFCC07]" />
      </div>

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 relative z-20">
        {/* Centered Heading with Badge and Subtitle */}
        <motion.div
          initial={shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="text-center max-w-3xl mx-auto mb-14 sm:mb-18"
        >
          {/* Badge */}
          <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#FFCC07] text-white text-xs font-bold uppercase tracking-wider mb-4 shadow-[0_2px_4px_rgba(0,0,0,0.14)] drop-shadow-[0_1px_1px_rgba(0,0,0,0.25)]">
            <span>{content?.badge || 'MENTOR ALPHA KIDS'}</span>
          </div>

          <h2 className="text-3xl sm:text-5xl lg:text-[3.25rem] font-semibold font-sans tracking-tight leading-[1.2] text-white">
            {content?.titlePart1 || 'Berprestasi di bidangnya,'} <br />
            <span className="font-sans italic font-normal text-[#FFCC07]">
              {content?.titleHighlight || 'terlatih dalam mengajar.'}
            </span>
          </h2>

          <p className="text-sm sm:text-base text-cyan-50/90 max-w-2xl mx-auto mt-4 font-normal leading-relaxed">
            {content?.subtitle || 'Mentor Alpha Kids dipilih berdasarkan kompetensi akademik, pengalaman, dan kemampuan pedagogik untuk membantu anak memahami materi dengan lebih efektif.'}
          </p>
        </motion.div>

        {/* Mentors Row with Navigation Controls */}
        <motion.div
          initial={shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.55, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
          className="relative flex items-center justify-center px-0 sm:px-6 md:px-10"
        >
          {/* Left Arrow Button */}
          <button
            type="button"
            onClick={handlePrev}
            className="flex absolute -left-2 sm:-left-4 md:-left-6 lg:-left-6 xl:-left-12 z-30 size-11 sm:size-12 rounded-full bg-white/15 hover:bg-white/30 active:scale-90 text-white items-center justify-center transition-all shadow-xl backdrop-blur-md cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-white"
            aria-label="Mentor sebelumnya"
          >
            <ChevronLeft className="size-6 transition-transform group-hover:-translate-x-0.5" />
          </button>

          {/* Mentors Animated Grid Container with Staggered Blur Reveal */}
          <div className="w-full max-w-5xl overflow-hidden py-4">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={currentPage}
                initial="initial"
                animate="animate"
                exit="exit"
                className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8 w-full"
              >
                {visibleMentors.map((m, idx) => (
                  <motion.div
                    key={m.name}
                    initial={
                      shouldReduceMotion
                        ? { opacity: 0 }
                        : {
                            opacity: 0,
                            filter: 'blur(14px)',
                            y: 12,
                            scale: 0.94,
                          }
                    }
                    animate={
                      shouldReduceMotion
                        ? { opacity: 1 }
                        : {
                            opacity: 1,
                            filter: 'blur(0px)',
                            y: 0,
                            scale: 1,
                          }
                    }
                    exit={
                      shouldReduceMotion
                        ? { opacity: 0 }
                        : {
                            opacity: 0,
                            filter: 'blur(10px)',
                            y: -8,
                            scale: 0.96,
                          }
                    }
                    transition={{
                      duration: shouldReduceMotion ? 0 : 0.4,
                      delay: shouldReduceMotion ? 0 : idx * 0.08, // Sequential staggered blur reveal
                      ease: [0.22, 1, 0.36, 1], // Fluid cubic-bezier
                    }}
                    className="flex flex-col items-center text-center group will-change-[filter,opacity,transform]"
                  >
                    {/* Abstract Organic Avatar (No hover scale jumping - clean & steady) */}
                    <div className="relative mb-4">
                      {m.decoration}
                      <div
                        style={{ borderRadius: m.shape }}
                        className="relative z-10 size-32 sm:size-36 md:size-40 overflow-hidden shadow-xl shadow-cyan-950/25"
                      >
                        <Image
                          src={m.avatar}
                          alt={m.name}
                          fill
                          className="object-cover"
                          sizes="(max-width: 768px) 160px, 180px"
                          unoptimized={
                            m.avatar.startsWith('http') &&
                            !m.avatar.includes('.supabase.co') &&
                            !m.avatar.includes('images.unsplash.com') &&
                            !m.avatar.includes('api.dicebear.com')
                          }
                        />
                      </div>
                    </div>

                    {/* Nama */}
                    <h3 className="font-sans font-semibold text-base sm:text-lg text-white mb-1.5">
                      {m.name}
                    </h3>

                    {/* Asal Instansi & Prestasi */}
                    <div className="flex flex-col items-center gap-1.5 w-full max-w-[210px]">
                      {m.institution && (
                        <span className="inline-flex items-center text-[11px] font-medium text-white bg-white/20 backdrop-blur-xs px-3 py-0.5 rounded-full shadow-[0_2px_4px_rgba(0,0,0,0.14)] text-center leading-tight">
                          {m.institution}
                        </span>
                      )}
                      {m.achievement && (
                        <span className="inline-flex items-center text-[10.5px] font-bold text-white bg-[#FFCC07] px-3 py-0.5 rounded-full shadow-[0_2px_4px_rgba(0,0,0,0.14)] drop-shadow-[0_1px_1px_rgba(0,0,0,0.3)] text-center leading-tight">
                          {m.achievement}
                        </span>
                      )}
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right Arrow Button */}
          <button
            type="button"
            onClick={handleNext}
            className="flex absolute -right-2 sm:-right-4 md:-right-6 lg:-right-6 xl:-right-12 z-30 size-11 sm:size-12 rounded-full bg-white/15 hover:bg-white/30 active:scale-90 text-white items-center justify-center transition-all shadow-xl backdrop-blur-md cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-white"
            aria-label="Mentor selanjutnya"
          >
            <ChevronRight className="size-6 transition-transform group-hover:translate-x-0.5" />
          </button>
        </motion.div>

        {/* Carousel Dot Indicators */}
        <div className="flex items-center justify-center gap-2 pt-6 sm:pt-8 z-30">
          {Array.from({ length: totalPages }).map((_, pageIdx) => (
            <button
              key={pageIdx}
              type="button"
              onClick={() => setCurrentPage(pageIdx)}
              aria-label={`Buka halaman mentor ${pageIdx + 1}`}
              className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                pageIdx === currentPage
                  ? 'w-7 bg-[#FFCC07] shadow-sm shadow-amber-950/20'
                  : 'w-2 bg-white/35 hover:bg-white/60'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
