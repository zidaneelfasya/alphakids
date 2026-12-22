import crypto from 'crypto';
import {
  PaymentGateway,
  PaymentProvider,
  CreatePaymentParams,
  CreatePaymentResult,
  WebhookValidationResult,
  NormalizedPaymentEvent,
  PaymentGatewayError,
} from '../types';

export interface MidtransConfig {
  serverKey: string;
  clientKey?: string;
  isProduction: boolean;
}

export class MidtransGatewayAdapter implements PaymentGateway {
  public readonly provider: PaymentProvider = 'MIDTRANS';
  private config: MidtransConfig;

  constructor(config: MidtransConfig) {
    if (!config.serverKey) {
      throw new Error('MidtransGatewayAdapter requires serverKey.');
    }
    this.config = config;
  }

  private get snapApiUrl(): string {
    return this.config.isProduction
      ? 'https://app.midtrans.com/snap/v1/transactions'
      : 'https://app.sandbox.midtrans.com/snap/v1/transactions';
  }

  private get coreApiBaseUrl(): string {
    return this.config.isProduction
      ? 'https://api.midtrans.com'
      : 'https://api.sandbox.midtrans.com';
  }

  private normalizeMidtransStatus(
    transactionStatus: string,
    fraudStatus: string
  ): NormalizedPaymentEvent['status'] {
    if (transactionStatus === 'capture') {
      if (fraudStatus === 'accept' || !fraudStatus) return 'SETTLEMENT';
      if (fraudStatus === 'challenge') return 'PENDING';
      return 'FAILED';
    }
    if (transactionStatus === 'settlement') return 'SETTLEMENT';
    if (['cancel', 'deny'].includes(transactionStatus)) return 'FAILED';
    if (transactionStatus === 'expire') return 'EXPIRED';
    return 'PENDING';
  }

  async createPayment(params: CreatePaymentParams): Promise<CreatePaymentResult> {
    const authString = Buffer.from(`${this.config.serverKey}:`).toString('base64');

    const payload = {
      transaction_details: {
        order_id: params.orderNumber,
        gross_amount: Math.round(params.amount),
      },
      customer_details: {
        first_name: params.customer.name,
        email: params.customer.email,
        phone: params.customer.phone || '',
      },
      item_details: params.items.map((item) => ({
        id: item.id,
        price: Math.round(item.price),
        quantity: item.quantity,
        name: item.name.slice(0, 50),
      })),
      callbacks: {
        finish:
          params.finishUrl ||
          `${
            process.env.NEXT_PUBLIC_APP_URL ||
            process.env.NEXT_PUBLIC_SITE_URL ||
            (process.env.VERCEL_PROJECT_PRODUCTION_URL
              ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
              : null) ||
            (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null) ||
            'http://localhost:3000'
          }/checkout/success?order_id=${encodeURIComponent(params.orderNumber)}`,
      },
    };

    try {
      const response = await fetch(this.snapApiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Basic ${authString}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || !data.token) {
        const errorDetail = Array.isArray(data.error_messages)
          ? data.error_messages.join(', ')
          : typeof data.error === 'string'
          ? data.error
          : typeof data.status_message === 'string'
          ? data.status_message
          : 'Gagal membuat transaksi Midtrans Snap';
        throw new PaymentGatewayError('MIDTRANS', errorDetail, data);
      }

      return {
        success: true,
        provider: 'MIDTRANS',
        providerPaymentId: params.orderNumber,
        token: data.token,
        checkoutUrl: data.redirect_url,
        rawResponse: data,
      };
    } catch (err: unknown) {
      if (err instanceof PaymentGatewayError) throw err;
      throw new PaymentGatewayError(
        'MIDTRANS',
        err instanceof Error ? err.message : 'Koneksi ke Midtrans gagal',
        err
      );
    }
  }

  async verifyAndParseWebhook(
    payload: unknown
  ): Promise<WebhookValidationResult> {
    if (!payload || typeof payload !== 'object') {
      return { isValid: false, errorMessage: 'Invalid webhook payload structure' };
    }

    const data = payload as Record<string, unknown>;
    const orderId = String(data.order_id || '');
    const statusCode = String(data.status_code || '');
    const grossAmount = String(data.gross_amount || '');
    const signatureKey = String(data.signature_key || '');
    const transactionStatus = String(data.transaction_status || '');
    const fraudStatus = String(data.fraud_status || '');

    if (!orderId || !statusCode || !grossAmount || !signatureKey) {
      return { isValid: false, errorMessage: 'Missing required signature verification fields' };
    }

    // SHA512(order_id + status_code + gross_amount + ServerKey)
    const expectedSignature = crypto
      .createHash('sha512')
      .update(`${orderId}${statusCode}${grossAmount}${this.config.serverKey}`)
      .digest('hex');

    const providedBuf = Buffer.from(signatureKey, 'utf8');
    const expectedBuf = Buffer.from(expectedSignature, 'utf8');

    const signatureValid =
      providedBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(providedBuf, expectedBuf);

    if (!signatureValid) {
      return { isValid: false, errorMessage: 'Invalid Midtrans signature key', statusCode: 401 };
    }

    const normalizedStatus = this.normalizeMidtransStatus(transactionStatus, fraudStatus);

    const event: NormalizedPaymentEvent = {
      provider: 'MIDTRANS',
      providerPaymentId: String(data.transaction_id || orderId),
      orderNumber: orderId,
      grossAmount: parseFloat(grossAmount) || 0,
      status: normalizedStatus,
      rawStatus: transactionStatus,
      transactionTime: String(data.transaction_time || ''),
      paymentType: String(data.payment_type || ''),
      signatureValid: true,
      rawPayload: payload,
    };

    return { isValid: true, event };
  }

  /**
   * Server-to-server status inquiry to Midtrans Core API (/v2/{order_id}/status).
   * Safely reconciles orders when the user returns from Snap before/without webhook delivery.
   */
  async getTransactionStatus(orderNumber: string): Promise<NormalizedPaymentEvent | null> {
    const authString = Buffer.from(`${this.config.serverKey}:`).toString('base64');
    const url = `${this.coreApiBaseUrl}/v2/${encodeURIComponent(orderNumber)}/status`;

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Basic ${authString}`,
        },
        cache: 'no-store',
      });

      const data = (await response.json()) as Record<string, unknown>;
      if (!response.ok || String(data.status_code || '') === '404') {
        return null;
      }

      const transactionStatus = String(data.transaction_status || '');
      const fraudStatus = String(data.fraud_status || '');
      const grossAmount = String(data.gross_amount || '0');

      if (!transactionStatus) return null;

      return {
        provider: 'MIDTRANS',
        providerPaymentId: String(data.transaction_id || orderNumber),
        orderNumber: String(data.order_id || orderNumber),
        grossAmount: parseFloat(grossAmount) || 0,
        status: this.normalizeMidtransStatus(transactionStatus, fraudStatus),
        rawStatus: transactionStatus,
        transactionTime: String(data.transaction_time || ''),
        paymentType: String(data.payment_type || ''),
        signatureValid: true,
        rawPayload: data,
      };
    } catch (err) {
      console.error('[Midtrans] Failed to query transaction status:', err);
      return null;
    }
  }
}
