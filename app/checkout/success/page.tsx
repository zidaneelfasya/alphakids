import { db, orders, programs } from '@/lib/db';
import { eq, and, desc } from 'drizzle-orm';
import { requireAuth } from '@/lib/auth/guards';
import { LandingNavbar } from '@/components/landing/landing-navbar';
import { LandingFooter } from '@/components/landing/landing-footer';
import { CheckoutSuccessView } from '@/components/checkout/checkout-success-view';
import {
  getCmsSection,
  DEFAULT_CONTACT,
  ContactSectionContent,
} from '@/lib/cms';

export const metadata = {
  title: 'Pembayaran Berhasil — Alpha Kids',
  description: 'Pembayaran program Alpha Kids Anda telah berhasil diproses.',
};

export const dynamic = 'force-dynamic';

interface CheckoutSuccessPageProps {
  searchParams: Promise<{
    order_id?: string;
    order?: string;
    transaction_status?: string;
    status_code?: string;
  }>;
}

export default async function CheckoutSuccessPage({
  searchParams,
}: CheckoutSuccessPageProps) {
  const params = await searchParams;
  const orderNumber = (params.order_id || params.order || '').trim();
  const returnPath = orderNumber
    ? `/checkout/success?order_id=${encodeURIComponent(orderNumber)}`
    : '/checkout/success';

  const { user, profile } = await requireAuth(returnPath);

  const [orderRecord, activePrograms, contactCms] = await Promise.all([
    orderNumber
      ? db.query.orders.findFirst({
          where: and(eq(orders.orderNumber, orderNumber), eq(orders.userId, user.id)),
          with: {
            orderItems: {
              with: {
                program: true,
              },
            },
          },
        })
      : Promise.resolve(null),
    db.query.programs.findMany({
      where: eq(programs.isActive, true),
      orderBy: [desc(programs.createdAt)],
      with: {
        category: true,
      },
    }),
    getCmsSection<ContactSectionContent>('contact', DEFAULT_CONTACT),
  ]);

  const purchasedProgram = orderRecord?.orderItems?.[0]?.program || null;
  const redirectUrl = purchasedProgram?.slug
    ? `/dashboard/programs/${purchasedProgram.slug}`
    : '/dashboard/programs';

  const recipientName =
    profile?.full_name ||
    (user.user_metadata?.full_name as string) ||
    user.email?.split('@')[0] ||
    'Peserta';

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF9] dark:bg-slate-950 text-foreground font-sans antialiased">
      <LandingNavbar
        user={user}
        programs={activePrograms}
        whatsappNumber={contactCms.whatsappNumber}
        supportEmail={contactCms.supportEmail}
      />
      <main className="flex-1 flex items-center justify-center pt-24 sm:pt-28 pb-16 sm:pb-20 px-4 sm:px-6">
        <CheckoutSuccessView
          orderNumber={orderRecord?.orderNumber || orderNumber || null}
          programTitle={purchasedProgram?.title || null}
          programCover={purchasedProgram?.coverImage || null}
          totalAmount={orderRecord?.total ?? null}
          recipientName={recipientName}
          redirectUrl={redirectUrl}
          countdownSeconds={5}
        />
      </main>
      <LandingFooter />
    </div>
  );
}
