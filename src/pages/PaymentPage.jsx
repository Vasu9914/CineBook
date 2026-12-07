import React, { useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useBookingStore } from '../store/useBookingStore';
import { paymentApi } from '../api/paymentApi';
import { bookingApi } from '../api/bookingApi';
import { SeatTimer } from '../components/SeatTimer';
import { FormField, inputClass } from '../components/FormField';
import { ArrowLeft, Lock, ShieldCheck, CreditCard, Loader2 } from 'lucide-react';
import { formatDate } from '../utils/dateUtils';
import { toast } from 'react-toastify';
import confetti from 'canvas-confetti';

const DEFAULT_POSTER = 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=800&q=80';

const STEP_UI = {
  initiating: { label: 'Initializing payment...', width: '25%' },
  ordering: { label: 'Creating secure order...', width: '50%' },
  modal: { label: 'Waiting for Razorpay checkout...', width: '75%' },
  verifying: { label: 'Verifying payment...', width: '100%' },
  success: { label: 'Payment confirmed! Redirecting...', width: '100%' },
};

const createRandomId = (prefix) =>
  typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${prefix}_${Date.now()}`;

const getIdempotencyKey = (bookingRef) => {
  const storageKey = `payment_idempotency_${bookingRef}`;
  try {
    const existing = sessionStorage.getItem(storageKey);
    if (existing) return existing;
    const created = createRandomId('idemp');
    sessionStorage.setItem(storageKey, created);
    return created;
  } catch {
    return createRandomId('idemp');
  }
};

const isSuccessResult = (res) => Boolean(res && (res.success === true || res.status === 'SUCCESS'));

export const PaymentPage = () => {
  const navigate = useNavigate();
  const { selectedShow, selectedSeats, holdExpiresAt, activeBooking } = useBookingStore();

  const basePrice = selectedShow?.price || 250;
  const seatsTotal = (selectedSeats || []).reduce(
    (sum, s) => sum + (s[0] >= 'I' ? Math.round(basePrice * 1.2) : basePrice),
    0
  );
  const convenienceFee = 20;
  const defaultTotal = seatsTotal > 0 ? seatsTotal + convenienceFee : 299;

  const [bookingRefInput, setBookingRefInput] = useState(
    () => activeBooking?.bookingReference || `BOOK-${String(Date.now()).slice(-5)}`
  );
  const [amountInput, setAmountInput] = useState(defaultTotal);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentStep, setCurrentStep] = useState(null);
  const isExecutingRef = useRef(false);

  if (!selectedShow && !activeBooking) {
    return (
      <div className="py-20 text-center text-slate-300">
        <p>No active booking process found.</p>
        <Link to="/" className="text-red-400 underline text-sm mt-2 inline-block">
          Return to Home
        </Link>
      </div>
    );
  }

  const resetProcessing = () => {
    setIsProcessing(false);
    setCurrentStep(null);
    isExecutingRef.current = false;
  };

  const finalizeBooking = async (bookingRef, paymentReference) => {
    setCurrentStep('success');
    toast.success(`Payment verified successfully! (${paymentReference})`);
    try {
      await bookingApi.confirmBooking(bookingRef);
    } catch (err) {
      console.warn('Booking confirm status:', err.message);
    }
    try {
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
    } catch {
      // Ignore confetti errors in non-DOM/restricted environments.
    }
    setTimeout(() => navigate(`/booking/confirm?ref=${bookingRef}`), 1200);
  };

  const openRazorpayModal = ({ order, cleanAmount, cleanBookingRef, paymentReference }) => {
    setCurrentStep('modal');
    const orderAmount = order?.amount ? Number(order.amount) : Math.round(cleanAmount * 100);

    const razorpay = new window.Razorpay({
      key: order?.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID || '',
      amount: Math.max(orderAmount, 100),
      currency: order?.currency || 'INR',
      name: 'CineBook Movies',
      description: `Booking Reference: ${cleanBookingRef}`,
      ...(order?.orderId ? { order_id: order.orderId } : {}),
      handler: async (response) => {
        setCurrentStep('verifying');
        try {
          const result = await paymentApi.verifyRazorpayPayment({
            razorpayPaymentId: response.razorpay_payment_id,
            razorpayOrderId: response.razorpay_order_id || order?.orderId,
            razorpaySignature: response.razorpay_signature,
          });
          if (!isSuccessResult(result)) throw new Error(result?.message || 'Payment verification failed');
          await finalizeBooking(cleanBookingRef, paymentReference);
        } catch (vErr) {
          try {
            const syncResult = await paymentApi.syncPayment(paymentReference);
            if (isSuccessResult(syncResult)) {
              await finalizeBooking(cleanBookingRef, paymentReference);
              return;
            }
          } catch (syncErr) {
            console.warn('Sync fallback failed:', syncErr.message);
          }
          toast.error(vErr.response?.data?.message || vErr.message || 'Payment verification failed');
          setCurrentStep(null);
        } finally {
          setIsProcessing(false);
          isExecutingRef.current = false;
        }
      },
      prefill: { name: 'Movie Buff', email: 'user@example.com', contact: '9999999999' },
      theme: { color: '#0ea5e9' },
      modal: {
        ondismiss: () => {
          resetProcessing();
          toast.info('Payment checkout dismissed');
        },
      },
    });

    razorpay.on('payment.failed', (resp) => {
      toast.error(`Payment failed: ${resp.error?.description || 'Gateway error'}`);
      resetProcessing();
    });
    razorpay.open();
  };

  const handlePayNow = async (e) => {
    e?.preventDefault();

    const cleanBookingRef = bookingRefInput?.trim();
    const cleanAmount = Number(amountInput);
    if (!cleanBookingRef) return toast.warning('Please enter a valid Booking Reference.');
    if (!cleanAmount || cleanAmount <= 0) return toast.warning('Please enter a valid payment Amount.');
    if (isExecutingRef.current) return;

    if (typeof window === 'undefined' || !window.Razorpay) {
      toast.error('Razorpay checkout SDK is not loaded.');
      return;
    }

    isExecutingRef.current = true;
    setIsProcessing(true);
    setCurrentStep('initiating');

    let openedModal = false;
    try {
      const payRecord = await paymentApi.processPayment({
        bookingReference: cleanBookingRef,
        amount: cleanAmount,
        currency: 'INR',
        idempotencyKey: getIdempotencyKey(cleanBookingRef),
      });

      const paymentReference = payRecord?.paymentReference;
      if (!paymentReference) throw new Error('Payment initiation failed: No paymentReference returned.');

      setCurrentStep('ordering');
      const order = await paymentApi.createRazorpayOrder(paymentReference);

      openedModal = true;
      openRazorpayModal({ order, cleanAmount, cleanBookingRef, paymentReference });
    } catch (err) {
      toast.error(`Payment Failed: ${err.response?.data?.message || err.message || 'Payment processing failed'}`);
      setCurrentStep(null);
    } finally {
      if (!openedModal) {
        setIsProcessing(false);
        isExecutingRef.current = false;
      }
    }
  };

  const stepInfo = STEP_UI[currentStep];

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-white/10 pb-4 gap-4">
        <div>
          <Link
            to="/booking/summary"
            className="inline-flex items-center text-xs font-medium text-zinc-400 hover:text-white transition-colors mb-1"
          >
            <ArrowLeft className="w-4 h-4 mr-1" /> Back to Summary
          </Link>
          <h1 className="text-2xl font-bold text-white tracking-tight">Checkout</h1>
          <p className="text-xs text-zinc-400 mt-0.5">Complete your ticket reservation</p>
        </div>

        {holdExpiresAt && (
          <SeatTimer
            expiresAt={holdExpiresAt}
            onExpire={() => {
              toast.error('Session expired!');
              navigate('/');
            }}
          />
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-zinc-900/70 p-5 rounded-xl border border-white/10 space-y-4 h-fit">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="text-sm font-semibold text-white">Order Summary</h2>
            <span className="text-[10px] font-semibold bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded border border-amber-500/20">
              PENDING
            </span>
          </div>

          {selectedShow && (
            <div className="flex space-x-3 items-center">
              <img
                src={selectedShow.moviePoster || DEFAULT_POSTER}
                alt={selectedShow.movieTitle}
                className="w-14 h-20 object-cover rounded-lg border border-white/10"
              />
              <div>
                <h3 className="text-sm font-semibold text-white line-clamp-1">{selectedShow.movieTitle}</h3>
                <p className="text-xs text-zinc-400 mt-0.5">{selectedShow.theatreName} · {selectedShow.screenName}</p>
                <p className="text-xs text-zinc-400">{formatDate(selectedShow.date)} · {selectedShow.startTime}</p>
              </div>
            </div>
          )}

          <div className="border-t border-white/10 pt-3 space-y-2 text-xs">
            {selectedSeats?.length > 0 && (
              <div className="flex justify-between text-zinc-300">
                <span>Seats ({selectedSeats.join(', ')})</span>
                <span>₹{seatsTotal}</span>
              </div>
            )}
            <div className="flex justify-between text-zinc-400">
              <span>Convenience Fee</span>
              <span>₹{convenienceFee}</span>
            </div>
            <div className="border-t border-white/10 pt-2 flex justify-between text-sm font-bold text-white">
              <span>Total</span>
              <span>₹{defaultTotal}</span>
            </div>
          </div>
        </div>

        <div className="md:col-span-2 bg-zinc-900/70 p-6 rounded-xl border border-white/10 space-y-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div>
              <h2 className="text-base font-semibold text-white">Payment Details</h2>
              <p className="text-xs text-zinc-400 mt-0.5">Pay securely via Razorpay</p>
            </div>
            <span className="text-xs font-medium text-zinc-300 flex items-center bg-zinc-950 px-2.5 py-1 rounded-md border border-white/10">
              <CreditCard className="w-3.5 h-3.5 mr-1.5 text-zinc-400" />
              Razorpay
            </span>
          </div>

          <form onSubmit={handlePayNow} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Booking Reference">
                <input
                  type="text"
                  value={bookingRefInput}
                  onChange={(e) => setBookingRefInput(e.target.value)}
                  disabled={isProcessing}
                  required
                  placeholder="BOOK-12345"
                  className={`${inputClass('red')} font-mono !bg-zinc-950 !border-white/10 !rounded-lg`}
                />
              </FormField>

              <FormField label="Amount (INR)">
                <div className="relative">
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    disabled={isProcessing}
                    required
                    placeholder="299.00"
                    className={`${inputClass('red')} font-mono !bg-zinc-950 !border-white/10 !rounded-lg pr-12`}
                  />
                  <span className="absolute right-3.5 top-2.5 text-xs font-semibold text-zinc-500">INR</span>
                </div>
              </FormField>
            </div>

            {isProcessing && stepInfo && (
              <div className="bg-zinc-950 border border-white/10 rounded-lg p-3.5 space-y-2.5">
                <div className="flex items-center space-x-2 text-xs font-medium text-zinc-300">
                  <Loader2 className="w-4 h-4 text-red-500 animate-spin" />
                  <span>{stepInfo.label}</span>
                </div>
                <div className="w-full bg-zinc-800 h-1 rounded-full overflow-hidden">
                  <div className="bg-red-600 h-full transition-all duration-300" style={{ width: stepInfo.width }} />
                </div>
              </div>
            )}

            <div className="pt-2 space-y-2.5">
              <button
                type="submit"
                disabled={isProcessing}
                className="w-full py-3 px-4 bg-red-600 hover:bg-red-500 text-white font-semibold text-sm rounded-lg flex items-center justify-center space-x-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>{`Pay ₹${amountInput || 0}`}</span>
                  </>
                )}
              </button>

              <p className="flex items-center justify-center text-[11px] text-zinc-500">
                <ShieldCheck className="w-3.5 h-3.5 text-zinc-400 mr-1.5" />
                Encrypted checkout powered by Razorpay
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
