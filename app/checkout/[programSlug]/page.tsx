import { notFound, redirect } from 'next/navigation';
import { db, programs, programAccess } from '@/lib/db';
import { eq, and, desc } from 'drizzle-orm';
import { requireAuth } from '@/lib/auth/guards';
import { LandingNavbar } from '@/components/landing/landing-navbar';
import { LandingFooter } from '@/components/landing/landing-footer';
import { CheckoutView } from '@/components/checkout/checkout-view';
import {
  getCmsSection,
  DEFAULT_CONTACT,
  ContactSectionContent,
  formatWhatsAppUrl,
} from '@/lib/cms';

interface CheckoutPageProps {
  params: Promise<{
    programSlug: string;
  }>;
}

export const dynamic = 'force-dynamic';

export default async function CheckoutPage({ params }: CheckoutPageProps) {
  const { programSlug } = await params;
  const { user, profile } = await requireAuth(`/checkout/${programSlug}`);

  // 1. Fetch Program (with category), active programs for navbar, and CMS contact in parallel
  const [program, activePrograms, contactCms] = await Promise.all([
    db.query.programs.findFirst({
      where: and(eq(programs.slug, programSlug), eq(programs.isActive, true)),
      with: {
        category: true,
      },
    }),
    db.query.programs.findMany({
      where: eq(programs.isActive, true),
      orderBy: [desc(programs.createdAt)],
      with: {
        category: true,
      },
    }),
    getCmsSection<ContactSectionContent>('contact', DEFAULT_CONTACT),
  ]);

  if (!program) {
    notFound();
  }

  // 2. Check if user already has active access
  const [access] = await db
    .select()
    .from(programAccess)
    .where(
      and(
        eq(programAccess.userId, user.id),
        eq(programAccess.programId, program.id),
        eq(programAccess.status, 'active')
      )
    )
    .limit(1);

  if (access) {
    redirect(`/dashboard/programs/${program.slug}?notice=already_enrolled`);
  }

  const supportWhatsAppUrl = formatWhatsAppUrl(
    contactCms.whatsappNumber,
    `Halo Admin Alpha Kids, saya butuh bantuan untuk checkout program "${program.title}".`
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF9] dark:bg-slate-950 text-foreground font-sans antialiased">
      <LandingNavbar
        user={user}
        programs={activePrograms}
        whatsappNumber={contactCms.whatsappNumber}
        supportEmail={contactCms.supportEmail}
      />
      <main className="flex-1 pt-24 sm:pt-28 pb-16 sm:pb-20">
        <CheckoutView
          program={{
            id: program.id,
            title: program.title,
            slug: program.slug,
            price: program.price,
            age_range: program.ageRange,
            level: program.level,
            cover_image: program.coverImage,
            category_name: program.category?.name || null,
          }}
          user={{
            name: profile?.full_name || user.email?.split('@')[0] || 'Peserta',
            email: user.email || '',
            phone: profile?.phone,
          }}
          supportWhatsAppUrl={supportWhatsAppUrl}
        />
      </main>
      <LandingFooter />
    </div>
  );
}
