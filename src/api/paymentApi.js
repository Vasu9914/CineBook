import { apiClient } from './axiosInstances';
import { getStoredUser } from '../utils/tokenUtils';

const getCurrentUserId = (overrideId) => Number(overrideId ?? getStoredUser()?.id ?? 1);

const postWithFallback = async (urls, payload) => {
  for (let i = 0; i < urls.length; i++) {
    try {
      return (await apiClient.post(urls[i], payload)).data;
    } catch (err) {
      const isLast = i === urls.length - 1;
      if (isLast || err.response?.status !== 404) throw err;
    }
  }
};

export const paymentApi = {
  processPayment: async ({ bookingReference, amount, currency = 'INR', idempotencyKey, paymentId }) => {
    const payload = {
      bookingReference,
      amount: Number(amount),
      currency: currency || 'INR',
      userId: getCurrentUserId(),
      idempotencyKey: idempotencyKey || `idemp_${bookingReference}_${Date.now()}`,
      ...(paymentId !== undefined ? { paymentId: Number(paymentId) } : {}),
    };
    return (await apiClient.post('/api/payments', payload)).data;
  },

  createRazorpayOrder: (paymentReference) =>
    postWithFallback([
      `/api/payments/${paymentReference}/orders`,
      `/api/payments/${paymentReference}/create-order`,
    ]),

  syncPayment: async (paymentReference) =>
    (await apiClient.post(`/api/payments/${paymentReference}/sync`)).data,

  verifyPayment: async (paymentReference, extra = {}) =>
    (await apiClient.post('/api/payments/verify', { paymentReference, ...extra })).data,

  verifyRazorpayPayment: ({ razorpayPaymentId, razorpayOrderId, razorpaySignature }) =>
    postWithFallback(
      ['/api/payments/verify/razorpay', '/api/payments/verify-razorpay', '/api/payments/verify'],
      { razorpayPaymentId, razorpayOrderId, razorpaySignature }
    ),

  getPaymentByRef: async (paymentReference) =>
    (await apiClient.get(`/api/payments/${paymentReference}`)).data,

  getPaymentByBookingRef: async (bookingReference) => {
    const { data } = await apiClient.get(`/api/payments/by-booking/${bookingReference}`);
    return Array.isArray(data) ? data[0] : data;
  },

  retryPayment: async (paymentReference) =>
    (await apiClient.post(`/api/payments/${paymentReference}/retry`)).data,

  requestRefund: async (paymentReference, refundData) => {
    const payload = {
      idempotencyKey: refundData.idempotencyKey || `idemp_ref_${paymentReference}_${Date.now()}`,
      userId: getCurrentUserId(refundData.userId),
      paymentId: refundData.paymentId !== undefined ? Number(refundData.paymentId) : 1,
      amount: Number(refundData.amount),
    };
    return (await apiClient.post(`/api/payments/${paymentReference}/refunds`, payload)).data;
  },

  getRefundsByPayment: async (paymentReference) =>
    (await apiClient.get(`/api/payments/${paymentReference}/refunds`)).data,

  getRefundByRef: async (refundReference) =>
    (await apiClient.get(`/api/refunds/${refundReference}`)).data,

  triggerDummyWebhook: async (paymentReference, status = 'SUCCESS', transactionId = 'TXN-999') =>
    (await apiClient.post('/api/payments/webhooks/dummy', { paymentReference, status, transactionId })).data,
};
