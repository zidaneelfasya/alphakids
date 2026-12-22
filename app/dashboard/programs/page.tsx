import Image from 'next/image';
import Link from 'next/link';
import { requireAuth } from '@/lib/auth/guards';
import { db, programAccess, programs } from '@/lib/db';
import { eq, and, desc } from 'drizzle-orm';
import { GraduationCap, ArrowRight, BookOpen, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

function shouldUnoptimizeImage(url: string): boolean {
  if (!url.startsWith('http://') && !url.startsWith('https://')) return false;
  try {
    const { hostname } = new URL(url);
    return !(
      hostname === 'api.dicebear.com' ||
      hostname === 'images.unsplash.com' ||
      hostname.endsWith('.supabase.co')
    );
  } catch {
    return true;
  }
}

export default async function MemberProgramsPage() {
  const { user } = await requireAuth('/dashboard/programs');

  // Fetch user's active program access via Drizzle
  const activePrograms = await db
    .select({
      id: programAccess.id,
      status: programAccess.status,
      grantedAt: programAccess.grantedAt,
      programId: programs.id,
      title: programs.title,
      slug: programs.slug,
      description: programs.description,
      coverImage: programs.coverImage,
      ageRange: programs.ageRange,
      level: programs.level,
    })
    .from(programAccess)
    .innerJoin(programs, eq(programAccess.programId, programs.id))
    .where(and(eq(programAccess.userId, user.id), eq(programAccess.status, 'active')))
    .orderBy(desc(programAccess.grantedAt));

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-semibold font-sans text-slate-900 dark:text-white">
          Program Belajar Saya
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Akses materi, rekaman, tautan pertemuan live, dan grup komunitas program Anda.
        </p>
      </div>

      {activePrograms.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-12 text-center max-w-lg mx-auto shadow-sm my-8">
          <div className="w-16 h-16 rounded-2xl bg-[#E8F8FA] dark:bg-cyan-950/60 text-[#21b1db] flex items-center justify-center mx-auto mb-4">
            <GraduationCap className="w-8 h-8 stroke-[1.75]" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-2 font-sans">
            Belum Ada Program Terdaftar
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 font-normal">
            Anda belum terdaftar dalam program pelatihan Alpha Kids. Temukan program seru yang sesuai dengan minat dan usia si kecil sekarang!
          </p>
          <Button asChild className="bg-[#21b1db] hover:bg-[#1da0c7] font-semibold text-white rounded-full shadow-md shadow-[#21b1db]/20">
            <Link href="/programs">
              <BookOpen className="w-4 h-4 mr-2" />
              Jelajahi Katalog Program
            </Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {activePrograms.map((prog) => {
            const coverSrc = prog.coverImage?.trim() || '/assets/img/hero_1.webp';

            return (
              <div
                key={prog.id}
                className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col group"
              >
                {/* Program Cover Image */}
                <div className="relative aspect-[16/10] w-full bg-[#E8F8FA] dark:bg-slate-800 overflow-hidden border-b border-slate-100 dark:border-slate-800">
                  <Image
                    src={coverSrc}
                    alt={prog.title}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    unoptimized={shouldUnoptimizeImage(coverSrc)}
                  />
                  <div className="absolute inset-x-0 top-0 p-3.5 flex items-center justify-between gap-2 bg-gradient-to-b from-slate-950/35 to-transparent">
                    <span className="text-[11px] font-semibold tracking-wider uppercase px-2.5 py-1 rounded-full bg-emerald-500/95 text-white shadow-xs">
                      Akses Aktif
                    </span>
                    {prog.level && (
                      <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white/95 dark:bg-slate-900/90 text-slate-800 dark:text-slate-100 shadow-xs">
                        {prog.level}
                      </span>
                    )}
                  </div>
                </div>

                {/* Program Info */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      {prog.ageRange && (
                        <span className="text-xs font-semibold text-[#21b1db]">
                          Usia {prog.ageRange}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 dark:text-slate-500">
                        <Calendar className="w-3 h-3" />
                        {new Date(prog.grantedAt).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    <h3 className="font-semibold text-slate-900 dark:text-white group-hover:text-[#21b1db] transition-colors line-clamp-2">
                      {prog.title}
                    </h3>
                    {prog.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 line-clamp-2 leading-relaxed font-normal">
                        {prog.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800">
                    <Button
                      asChild
                      className="w-full bg-[#21b1db] hover:bg-[#1da0c7] text-white font-semibold text-xs rounded-full shadow-xs"
                    >
                      <Link href={`/dashboard/programs/${prog.slug}`}>
                        <span>Masuk Ruang Kelas</span>
                        <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
