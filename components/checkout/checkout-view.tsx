'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { formatRupiah } from '@/lib/utils';
import { validateVoucher, VoucherValidationResult } from '@/lib/actions/vouchers';
import { createOrderAndInitiatePayment } from '@/lib/actions/checkout';
import {
  Tag,
  Lock,
  ArrowLeft,
  ArrowRight,
  Loader2,
  CheckCircle2,
  Check,
  X,
  MessageCircle,
} from 'lucide-react';

interface ProgramData {
  id: string;
  title: string;
  slug: string;
  price: number;
  age_range: string | null;
  level: string | null;
  cover_image: string | null;
  category_name?: string | null;
}

interface UserData {
  name: string;
  email: string;
  phone?: string | null;
}

interface CheckoutViewProps {
  program: ProgramData;
  user: UserData;
  supportWhatsAppUrl?: string;
}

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

export function CheckoutView({ program, user, supportWhatsAppUrl }: CheckoutViewProps) {
  const router = useRouter();

  const [voucherCode, setVoucherCode] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState<VoucherValidationResult['voucher'] | null>(
    null
  );
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const [isValidatingVoucher, setIsValidatingVoucher] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const subtotal = program.price;
  const discountTotal = appliedVoucher ? appliedVoucher.discountAmount : 0;
  const finalTotal = Math.max(0, subtotal - discountTotal);
  const coverSrc = program.cover_image?.trim() || '/assets/img/hero_1.webp';

  const handleApplyVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voucherCode.trim()) return;

    setIsValidatingVoucher(true);
    setVoucherError(null);

    try {
      const res = await validateVoucher(voucherCode, subtotal);
      if (!res.valid || !res.voucher) {
        const msg = res.error || 'Kode voucher tidak valid atau sudah tidak aktif.';
        setVoucherError(msg);
        setAppliedVoucher(null);
        toast.error(msg);
      } else {
        setAppliedVoucher(res.voucher);
        setVoucherError(null);
        toast.success(
          `Voucher ${res.voucher.code} diterapkan (-${formatRupiah(res.voucher.discountAmount)})`
        );
      }
    } catch {
      const msg = 'Gagal memvalidasi voucher. Silakan coba lagi.';
      setVoucherError(msg);
      setAppliedVoucher(null);
      toast.error(msg);
    } finally {
      setIsValidatingVoucher(false);
    }
  };

  const handleRemoveVoucher = () => {
    setAppliedVoucher(null);
    setVoucherCode('');
    setVoucherError(null);
    toast.info('Voucher dihapus dari pesanan.');
  };

  const handlePayNow = async () => {
    setIsSubmitting(true);
    setCheckoutError(null);

    try {
      const result = await createOrderAndInitiatePayment(program.id, appliedVoucher?.code);

      if (!result.success || (!result.checkoutUrl && !result.snapToken)) {
        const errMsg =
          result.error || 'Gagal memproses pembayaran. Silakan coba beberapa saat lagi.';
        setCheckoutError(errMsg);
        toast.error(errMsg);
        setIsSubmitting(false);
        return;
      }

      if (result.checkoutUrl) {
        toast.success(
          finalTotal === 0
            ? 'Program berhasil diaktifkan! Membuka ruang kelas...'
            : 'Mengalihkan ke halaman pembayaran resmi...'
        );
        window.location.href = result.checkoutUrl;
      } else if (
        result.snapToken &&
        typeof window !== 'undefined' &&
        (window as unknown as { snap?: { pay: (token: string) => void } }).snap
      ) {
        (window as unknown as { snap: { pay: (token: string) => void } }).snap.pay(
          result.snapToken
        );
        setIsSubmitting(false);
      } else {
        router.push(`/dashboard/transactions?order=${result.orderNumber}`);
      }
    } catch (err: unknown) {
      const errMsg =
        err instanceof Error ? err.message : 'Terjadi gangguan koneksi saat memproses checkout.';
      setCheckoutError(errMsg);
      toast.error(errMsg);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Top Bar: Back Navigation & Security Indicator */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <Link
          href={`/programs/${program.slug}`}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-[#21b1db] transition-colors"
        >
          <ArrowLeft className="size-4" />
          <span>Kembali ke Detail Program</span>
        </Link>

        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          <Lock className="size-3.5 text-[#21b1db]" />
          <span>Checkout Terenkripsi</span>
        </div>
      </div>

      {/* Page Heading */}
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-semibold font-sans tracking-tight text-slate-900 dark:text-white">
          Selesaikan Pendaftaran
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Periksa ringkasan program dan data akun Anda sebelum melanjutkan pembayaran.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left Column: Ringkasan Pesanan & Informasi Akun */}
        <div className="lg:col-span-7 space-y-6">
          {/* Card 1: Ringkasan Pesanan */}
          <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
            <h2 className="text-base font-semibold font-sans text-slate-900 dark:text-white mb-4">
              Ringkasan Pesanan
            </h2>

            <div className="flex flex-col sm:flex-row gap-4 p-4 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800">
              {/* Program Cover Image */}
              <div className="relative w-full sm:w-32 aspect-[16/10] sm:aspect-[4/3] rounded-xl overflow-hidden bg-[#E8F8FA] dark:bg-slate-800 shrink-0 border border-slate-200/60 dark:border-slate-700">
                <Image
                  src={coverSrc}
                  alt={program.title}
                  fill
                  sizes="(max-width: 640px) 100vw, 128px"
                  className="object-cover"
                  unoptimized={shouldUnoptimizeImage(coverSrc)}
                />
              </div>

              {/* Program Details */}
              <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                    {program.category_name && (
                      <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#E8F8FA] dark:bg-cyan-950/60 text-[#1891b4] dark:text-cyan-300">
                        {program.category_name}
                      </span>
                    )}
                    {program.age_range && (
                      <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        Usia {program.age_range}
                      </span>
                    )}
                    {program.level && (
                      <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {program.level}
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white leading-snug">
                    {program.title}
                  </h3>
                </div>

                <div className="flex items-baseline justify-between pt-1">
                  <span className="text-xs text-slate-500 dark:text-slate-400">1x Akses Program</span>
                  <span className="text-sm sm:text-base font-semibold text-[#21b1db] tabular-nums">
                    {subtotal === 0 ? 'Gratis' : formatRupiah(subtotal)}
                  </span>
                </div>
              </div>
            </div>

            {/* Included Benefits (Concise, restrained) */}
            <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-3">
                Yang Anda dapatkan setelah pembayaran lunas
              </p>
              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
                <li className="flex items-center gap-2.5">
                  <Check className="size-3.5 text-[#21b1db] shrink-0" />
                  <span>Akses ruang kelas & materi belajar aktif otomatis di Dashboard</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="size-3.5 text-[#21b1db] shrink-0" />
                  <span>Tautan grup komunitas & jadwal bimbingan mentor terkurasi</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="size-3.5 text-[#21b1db] shrink-0" />
                  <span>Sertifikat kelulusan resmi Alpha Kids setelah menyelesaikan program</span>
                </li>
              </ul>
            </div>
          </section>

          {/* Card 2: Informasi Pendaftaran Akun */}
          <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-base font-semibold font-sans text-slate-900 dark:text-white">
                Informasi Peserta / Wali
              </h2>
              <Link
                href="/dashboard/profile"
                className="text-xs font-medium text-[#21b1db] hover:underline"
              >
                Ubah Profil
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
              <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800">
                <span className="text-[11px] text-slate-400 block mb-0.5">Nama Lengkap</span>
                <span className="font-medium text-slate-900 dark:text-white truncate block">
                  {user.name}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800">
                <span className="text-[11px] text-slate-400 block mb-0.5">Email Akun</span>
                <span className="font-medium text-slate-900 dark:text-white truncate block">
                  {user.email}
                </span>
              </div>
              {user.phone && (
                <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 sm:col-span-2">
                  <span className="text-[11px] text-slate-400 block mb-0.5">No. WhatsApp</span>
                  <span className="font-medium text-slate-900 dark:text-white truncate block">
                    {user.phone}
                  </span>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Right Column: Sticky Rincian Pembayaran */}
        <aside className="lg:col-span-5 lg:sticky lg:top-28">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-5">
            <h2 className="text-base font-semibold font-sans text-slate-900 dark:text-white">
              Rincian Pembayaran
            </h2>

            {/* Voucher Form */}
            {subtotal > 0 && (
              <div>
                <label
                  htmlFor="voucherInput"
                  className="text-xs font-medium text-slate-600 dark:text-slate-400 block mb-2"
                >
                  Kode Voucher (opsional)
                </label>

                {appliedVoucher ? (
                  <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800">
                    <div className="flex items-center gap-2 min-w-0">
                      <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <div className="min-w-0">
                        <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 tracking-wider block">
                          {appliedVoucher.code}
                        </span>
                        <span className="text-[11px] text-emerald-600 dark:text-emerald-400">
                          Potongan {formatRupiah(appliedVoucher.discountAmount)}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveVoucher}
                      aria-label="Hapus voucher"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyVoucher} className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="voucherInput"
                        type="text"
                        placeholder="Masukkan kode voucher"
                        value={voucherCode}
                        onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                        className="w-full h-10 pl-9 pr-3 text-xs uppercase font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 text-slate-900 dark:text-white placeholder:normal-case placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#21b1db]/25 focus:border-[#21b1db] transition-colors"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isValidatingVoucher || !voucherCode.trim()}
                      className="h-10 px-4 text-xs font-semibold rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white transition-colors disabled:opacity-50 cursor-pointer shrink-0"
                    >
                      {isValidatingVoucher ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        'Terapkan'
                      )}
                    </button>
                  </form>
                )}

                {voucherError && (
                  <p className="text-xs text-red-600 dark:text-red-400 mt-1.5">{voucherError}</p>
                )}
              </div>
            )}

            {/* Price Breakdown */}
            <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-2.5 text-xs sm:text-sm">
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                <span>Harga Program</span>
                <span className="font-medium text-slate-900 dark:text-white tabular-nums">
                  {formatRupiah(subtotal)}
                </span>
              </div>

              {discountTotal > 0 && (
                <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
                  <span>Diskon Voucher</span>
                  <span className="font-semibold tabular-nums">
                    - {formatRupiah(discountTotal)}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                <span>Biaya Layanan</span>
                <span className="font-medium text-emerald-600 dark:text-emerald-400">Gratis</span>
              </div>

              <div className="border-t border-slate-200/80 dark:border-slate-800 pt-3.5 mt-3 flex items-baseline justify-between">
                <span className="font-semibold text-slate-900 dark:text-white text-sm sm:text-base">
                  Total Pembayaran
                </span>
                <span className="font-semibold text-xl sm:text-2xl text-slate-900 dark:text-white tabular-nums tracking-tight">
                  {finalTotal === 0 ? 'Gratis' : formatRupiah(finalTotal)}
                </span>
              </div>
            </div>

            {checkoutError && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200/80 dark:border-red-900 text-xs text-red-700 dark:text-red-300 leading-relaxed"
              >
                {checkoutError}
              </div>
            )}

            {/* Single Signature Primary Pill CTA */}
            <button
              type="button"
              onClick={handlePayNow}
              disabled={isSubmitting}
              className="group inline-flex items-center justify-between w-full pl-6 pr-2 py-2 rounded-full bg-[#ef599a] hover:bg-[#df488a] text-white font-semibold text-xs sm:text-sm shadow-lg shadow-[#ef599a]/20 transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60 cursor-pointer"
            >
              <span>
                {isSubmitting
                  ? 'Memproses Pembayaran...'
                  : finalTotal === 0
                  ? 'Aktifkan Program Gratis'
                  : `Bayar Sekarang (${formatRupiah(finalTotal)})`}
              </span>
              <span className="size-9 rounded-full bg-white text-[#ef599a] flex items-center justify-center shrink-0 shadow-sm transition-transform duration-200 group-hover:scale-105 group-hover:translate-x-0.5">
                {isSubmitting ? (
                  <Loader2 className="size-4 animate-spin text-[#ef599a]" />
                ) : (
                  <ArrowRight className="size-4 stroke-[2.5]" />
                )}
              </span>
            </button>

            {/* Restrained Payment Methods & Support Note */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-center">
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Mendukung QRIS, Virtual Account Bank, dan E-Wallet. Pembayaran diproses secara resmi dan terenkripsi.
              </p>
              {supportWhatsAppUrl && (
                <a
                  href={supportWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-[#21b1db] transition-colors"
                >
                  <MessageCircle className="size-3.5" />
                  <span>Butuh bantuan pembayaran? Hubungi Admin</span>
                </a>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
