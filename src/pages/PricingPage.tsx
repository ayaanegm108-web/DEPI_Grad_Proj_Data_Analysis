import React, { useEffect, useState } from 'react';
import {
  Check,
  Building2,
  UserCheck,
  CreditCard,
  Smartphone,
  FileText,
  X,
  Lock,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { AppRole, Language } from '../types';
import { PRICING_TIERS } from '../data/nycData';

interface PricingPageProps {
  language: Language;
  activeRole: AppRole;
  activePlanId: string;
  onSelectPlan: (planId: string) => void;
}

type PaymentMethod = 'card' | 'apple_pay' | 'municipal_po';

interface CheckoutPlan {
  id: string;
  name: string;
  audience: string;
  monthlyPrice: number;
  annualPrice: number;
}

interface ReceiptState {
  referenceId: string;
  planName: string;
  amountLabel: string;
  methodLabel: string;
  timestamp: string;
}

function formatCardNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatExpiry(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length >= 3) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return digits;
}

export const PricingPage: React.FC<PricingPageProps> = ({
  language,
  activeRole,
  activePlanId,
  onSelectPlan,
}) => {
  const [audience, setAudience] = useState<'citizens' | 'municipal'>(
    activeRole === 'citizen' ? 'citizens' : 'municipal'
  );
  const [annualBilling, setAnnualBilling] = useState<boolean>(true);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Interactive Checkout Modal State
  const [checkoutPlan, setCheckoutPlan] = useState<CheckoutPlan | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [cardName, setCardName] = useState('Maya Lin-Rodriguez');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [agencyName, setAgencyName] = useState('NYC Office of Civic Intelligence');
  const [poNumber, setPoNumber] = useState('NYC-PO-2026-4418');
  const [billingEmail, setBillingEmail] = useState('procurement@nyc.gov.example');
  const [formError, setFormError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<ReceiptState | null>(null);

  useEffect(() => {
    setAudience(activeRole === 'citizen' ? 'citizens' : 'municipal');
  }, [activeRole]);

  const tiers = PRICING_TIERS[audience];

  const openCheckout = (tier: CheckoutPlan) => {
    setCheckoutPlan(tier);
    setPaymentMethod(tier.audience.toLowerCase().includes('municipal') || tier.monthlyPrice >= 500 ? 'municipal_po' : 'card');
    setFormError(null);
    setReceipt(null);
  };

  const closeCheckout = () => {
    setCheckoutPlan(null);
    setFormError(null);
    setReceipt(null);
  };

  const handleConfirmPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutPlan) return;

    const unitMonthly = annualBilling
      ? checkoutPlan.annualPrice
      : checkoutPlan.monthlyPrice;
    const isFree = unitMonthly === 0;

    if (!isFree) {
      if (paymentMethod === 'card') {
        const digits = cardNumber.replace(/\D/g, '');
        if (!cardName.trim()) {
          setFormError('Please enter the cardholder full name.');
          return;
        }
        if (digits.length < 15) {
          setFormError('Please enter a valid 16-digit Visa or Mastercard number.');
          return;
        }
        if (!/^\d{2}\/\d{2}$/.test(cardExpiry)) {
          setFormError('Please enter a valid expiration date (MM/YY).');
          return;
        }
        if (cardCvc.replace(/\D/g, '').length < 3) {
          setFormError('Please enter a valid 3- or 4-digit CVC code.');
          return;
        }
      } else if (paymentMethod === 'municipal_po') {
        if (!agencyName.trim() || !poNumber.trim() || !billingEmail.includes('@')) {
          setFormError(
            'Please provide NYC Agency Name, Purchase Order number, and valid billing email.'
          );
          return;
        }
      }
    }

    setFormError(null);
    const billedTotal = annualBilling ? unitMonthly * 12 : unitMonthly;
    const tax = isFree ? 0 : Number((billedTotal * 0.08875).toFixed(2));
    const grandTotal = Number((billedTotal + tax).toFixed(2));

    const refPrefix =
      paymentMethod === 'municipal_po'
        ? 'PO'
        : paymentMethod === 'apple_pay'
        ? 'APAY'
        : 'CARD';
    const refId = `CP-${refPrefix}-${Math.floor(100000 + Math.random() * 900000)}`;

    const methodLabel = isFree
      ? 'Civic Free License ($0.00)'
      : paymentMethod === 'card'
      ? `Credit/Debit Card (•••• ${cardNumber.replace(/\D/g, '').slice(-4) || '4242'})`
      : paymentMethod === 'apple_pay'
      ? 'Apple Pay / Digital Wallet'
      : `Municipal Purchase Order (${poNumber.trim()}) · Net-30`;

    onSelectPlan(checkoutPlan.id);

    setReceipt({
      referenceId: refId,
      planName: checkoutPlan.name,
      amountLabel: isFree
        ? '$0.00 / Free Forever'
        : `$${grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (${annualBilling ? 'Annual' : 'Monthly'})`,
      methodLabel,
      timestamp: new Date().toLocaleString('en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
    });

    setStatusNotice(
      `Activated ${checkoutPlan.name} (${annualBilling ? 'Annual' : 'Monthly'} billing) · Receipt ${refId}.`
    );
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-10">
      {/* Header + Segmented Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#059669] dark:text-[#10B981]">
            {language === 'ar'
              ? 'خطط المواطنين والهيئات البلدية'
              : 'Transparent Civic & Municipal Licensing'}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-white">
            {language === 'ar' ? 'الخطط والأسعار' : 'Plans & Institutional Licensing'}
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Citizens always access 311 hazard reporting and our 12-level 3D Safety Academy free of charge. Municipal tiers unlock multi-agency Power BI workspaces, Executive Borough PDFs, and tract-level equity modeling.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {/* Audience Toggle */}
          <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-[#0F1624] border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setAudience('citizens')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                audience === 'citizens'
                  ? 'bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Citizens & Individuals</span>
            </button>
            <button
              type="button"
              onClick={() => setAudience('municipal')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                audience === 'municipal'
                  ? 'bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Municipal Officials & Agencies</span>
            </button>
          </div>

          {/* Monthly / Annual Billing Switch */}
          <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-[#0F1624] border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setAnnualBilling(false)}
              className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !annualBilling
                  ? 'bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setAnnualBilling(true)}
              className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                annualBilling
                  ? 'bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Annual (Save 20%)
            </button>
          </div>
        </div>
      </div>

      {statusNotice && (
        <div className="p-4 rounded-md border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/35 text-xs font-medium text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0 text-[#10B981]" />
          <span>{statusNotice}</span>
        </div>
      )}

      {/* Tier Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {tiers.map((tier) => {
          const price = annualBilling ? tier.annualPrice : tier.monthlyPrice;
          const isCurrent = activePlanId === tier.id;
          return (
            <div
              key={tier.id}
              className={`p-7 rounded-lg border bg-white dark:bg-[#0F1624] flex flex-col justify-between ${
                isCurrent
                  ? 'border-[#10B981]'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {tier.audience}
                  </span>
                  {isCurrent && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#059669] dark:text-[#10B981]">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Active Plan</span>
                    </span>
                  )}
                </div>
                <div className="mt-2 flex items-baseline justify-between gap-4">
                  <h2 className="text-2xl font-bold text-[#0F172A] dark:text-white">
                    {tier.name}
                  </h2>
                  <div className="text-end">
                    <span className="text-3xl font-bold text-[#0F172A] dark:text-white tabular-nums">
                      ${price.toLocaleString()}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {' '}
                      / month
                    </span>
                  </div>
                </div>
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {tier.description}
                </p>

                {/* Concrete Limits Matrix */}
                <dl className="mt-6 divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800 text-xs">
                  {tier.limits.map((lim) => (
                    <div
                      key={lim.label}
                      className="py-3 flex items-center justify-between gap-4"
                    >
                      <dt className="text-slate-600 dark:text-slate-400">{lim.label}</dt>
                      <dd className="font-semibold text-[#0F172A] dark:text-white text-end">
                        {lim.value.replace('4 Missions', '12 Levels (4 Boroughs)')}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <button
                type="button"
                onClick={() => openCheckout(tier)}
                style={{
                  backgroundColor: isCurrent ? undefined : 'var(--cp-accent)',
                }}
                className={`mt-6 w-full py-2.5 px-4 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  isCurrent
                    ? 'border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-[#0F172A] dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700'
                    : 'text-white hover:opacity-95'
                }`}
              >
                {isCurrent
                  ? 'Manage Active Plan'
                  : price === 0
                  ? 'Activate Civic Free'
                  : `Subscribe & Activate (${tier.name})`}
              </button>
            </div>
          );
        })}
      </div>

      {/* Institutional Comparison Table */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-base font-semibold text-[#0F172A] dark:text-white">
            Full Feature & Capacity Matrix
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090D16] text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 text-start font-medium">Capability</th>
                <th className="py-3 px-4 text-start font-medium">Civic Free</th>
                <th className="py-3 px-4 text-start font-medium">Neighborhood Pro</th>
                <th className="py-3 px-4 text-start font-medium">Borough Command</th>
                <th className="py-3 px-4 text-start font-medium">Citywide Enterprise</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {[
                {
                  cap: '200m Geospatial Duplicate Merger',
                  c1: '200m Radius',
                  c2: '500m + Export',
                  c3: 'District Clustering',
                  c4: 'Multi-Agency Auto-Merge',
                },
                {
                  cap: '3D Civic Safety Academy',
                  c1: '12 Levels (4 Boroughs)',
                  c2: '12 Levels + Certs',
                  c3: 'Board Training Pack',
                  c4: 'Custom Borough Drills',
                },
                {
                  cap: 'What-If Resource & SLA Simulator',
                  c1: 'Official Role Only',
                  c2: 'Block Presets',
                  c3: '25 Analyst Seats',
                  c4: 'Unlimited Seats',
                },
                {
                  cap: 'Power BI Publish Hub',
                  c1: 'Citizen Transparency Page',
                  c2: '1 Custom Embed',
                  c3: '4 Stakeholder Pages',
                  c4: 'Agency Tenant Embeds',
                },
                {
                  cap: 'Executive Borough PDF & CSV Export',
                  c1: 'Personal 311 PDF',
                  c2: 'Block PDF + CSV',
                  c3: 'Executive Borough PDFs',
                  c4: 'Automated Agency Feeds',
                },
              ].map((row) => (
                <tr key={row.cap}>
                  <td className="py-3 px-4 font-semibold text-[#0F172A] dark:text-white">
                    {row.cap}
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{row.c1}</td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{row.c2}</td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{row.c3}</td>
                  <td className="py-3 px-4 font-medium text-[#0F172A] dark:text-white">
                    {row.c4}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Interactive Checkout & Payment Modal */}
      {checkoutPlan && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Checkout and Payment"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
        >
          <div className="w-full max-w-2xl rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1624] shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090D16] flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-[#10B981]">
                  {receipt
                    ? 'Payment Confirmed · License Activated'
                    : 'City Pulse Secure Checkout'}
                </div>
                <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
                  {checkoutPlan.name} ·{' '}
                  {annualBilling ? 'Annual Plan (20% Off)' : 'Monthly Plan'}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeCheckout}
                aria-label="Close checkout modal"
                className="p-1.5 rounded-md text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800 dark:text-slate-300 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {receipt ? (
              /* Instant Confirmation Receipt */
              <div className="p-6 space-y-6">
                <div className="p-5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-[#10B981] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-base font-bold text-[#0F172A] dark:text-white">
                      {receipt.planName} is now active on your workspace
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                      Your institutional license and plan badge have been updated immediately. Retain the confirmation reference below for your billing or municipal procurement records.
                    </p>
                  </div>
                </div>

                <dl className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg text-xs">
                  <div className="px-4 py-3 flex justify-between gap-4">
                    <dt className="text-slate-500 dark:text-slate-400">Reference / Receipt ID</dt>
                    <dd className="font-mono-tabular font-bold text-[#0F172A] dark:text-[#38BDF8]">
                      {receipt.referenceId}
                    </dd>
                  </div>
                  <div className="px-4 py-3 flex justify-between gap-4">
                    <dt className="text-slate-500 dark:text-slate-400">Subscribed Plan</dt>
                    <dd className="font-semibold text-[#0F172A] dark:text-white">
                      {receipt.planName}
                    </dd>
                  </div>
                  <div className="px-4 py-3 flex justify-between gap-4">
                    <dt className="text-slate-500 dark:text-slate-400">Payment Method</dt>
                    <dd className="font-medium text-[#0F172A] dark:text-white">
                      {receipt.methodLabel}
                    </dd>
                  </div>
                  <div className="px-4 py-3 flex justify-between gap-4">
                    <dt className="text-slate-500 dark:text-slate-400">Total Authorized</dt>
                    <dd className="font-mono-tabular font-bold text-[#059669] dark:text-[#10B981]">
                      {receipt.amountLabel}
                    </dd>
                  </div>
                  <div className="px-4 py-3 flex justify-between gap-4">
                    <dt className="text-slate-500 dark:text-slate-400">Timestamp</dt>
                    <dd className="font-mono-tabular text-slate-600 dark:text-slate-300">
                      {receipt.timestamp}
                    </dd>
                  </div>
                </dl>

                <button
                  type="button"
                  onClick={closeCheckout}
                  style={{ backgroundColor: 'var(--cp-accent)' }}
                  className="w-full py-2.5 px-4 rounded-md text-xs font-semibold text-white hover:opacity-95 cursor-pointer"
                >
                  Return to City Pulse Plans
                </button>
              </div>
            ) : (
              /* Checkout Form */
              <form onSubmit={handleConfirmPayment} className="p-6 space-y-6">
                {(() => {
                  const unitMonthly = annualBilling
                    ? checkoutPlan.annualPrice
                    : checkoutPlan.monthlyPrice;
                  const isFree = unitMonthly === 0;
                  const subtotal = annualBilling ? unitMonthly * 12 : unitMonthly;
                  const savings =
                    annualBilling && !isFree
                      ? (checkoutPlan.monthlyPrice - checkoutPlan.annualPrice) * 12
                      : 0;
                  const tax = isFree ? 0 : Number((subtotal * 0.08875).toFixed(2));
                  const total = Number((subtotal + tax).toFixed(2));

                  return (
                    <>
                      {/* Itemized Billing Summary */}
                      <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090D16] space-y-2 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-600 dark:text-slate-300">
                            {checkoutPlan.name} ({annualBilling ? '12 months' : '1 month'})
                          </span>
                          <span className="font-mono-tabular font-semibold text-[#0F172A] dark:text-white">
                            ${subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                        {savings > 0 && (
                          <div className="flex justify-between text-[#059669] dark:text-[#10B981]">
                            <span>Annual Billing Savings (20%)</span>
                            <span className="font-mono-tabular font-semibold">
                              -${savings.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </span>
                          </div>
                        )}
                        {!isFree && (
                          <div className="flex justify-between text-slate-500 dark:text-slate-400">
                            <span>NYC Municipal Sales Tax (8.875%)</span>
                            <span className="font-mono-tabular">
                              ${tax.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </span>
                          </div>
                        )}
                        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between text-sm font-bold text-[#0F172A] dark:text-white">
                          <span>Total Due Today</span>
                          <span className="font-mono-tabular">
                            ${total.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                      </div>

                      {!isFree && (
                        <>
                          {/* Payment Method Selector */}
                          <div className="space-y-2">
                            <label className="block text-xs font-semibold text-[#0F172A] dark:text-white">
                              Select Payment Method
                            </label>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                              {(
                                [
                                  {
                                    id: 'card',
                                    label: 'Credit / Debit Card',
                                    sub: 'Visa · Mastercard',
                                    icon: CreditCard,
                                  },
                                  {
                                    id: 'apple_pay',
                                    label: 'Apple Pay / Wallet',
                                    sub: 'Express Digital Pay',
                                    icon: Smartphone,
                                  },
                                  {
                                    id: 'municipal_po',
                                    label: 'Municipal PO',
                                    sub: 'NYC Net-30 Invoice',
                                    icon: FileText,
                                  },
                                ] as const
                              ).map((m) => {
                                const Icon = m.icon;
                                const selected = paymentMethod === m.id;
                                return (
                                  <button
                                    key={m.id}
                                    type="button"
                                    onClick={() => {
                                      setPaymentMethod(m.id);
                                      setFormError(null);
                                    }}
                                    className={`p-3 rounded-lg border text-start transition-colors cursor-pointer ${
                                      selected
                                        ? 'border-[#10B981] bg-emerald-50/70 dark:bg-emerald-950/30'
                                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                                    }`}
                                  >
                                    <Icon
                                      className={`w-4 h-4 mb-1.5 ${
                                        selected ? 'text-[#10B981]' : 'text-slate-500 dark:text-slate-400'
                                      }`}
                                    />
                                    <div className="text-xs font-semibold text-[#0F172A] dark:text-white">
                                      {m.label}
                                    </div>
                                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                      {m.sub}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Method-Specific Interactive Inputs */}
                          {paymentMethod === 'card' && (
                            <div className="space-y-3">
                              <div>
                                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                                  Cardholder Name
                                </label>
                                <input
                                  type="text"
                                  value={cardName}
                                  onChange={(e) => setCardName(e.target.value)}
                                  placeholder="Full name on card"
                                  className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#090D16] text-[#0F172A] dark:text-white"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                                  Card Number (Visa / Mastercard)
                                </label>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  value={cardNumber}
                                  onChange={(e) =>
                                    setCardNumber(formatCardNumber(e.target.value))
                                  }
                                  placeholder="4532 8910 2234 5678"
                                  className="w-full px-3 py-2 text-xs font-mono-tabular rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#090D16] text-[#0F172A] dark:text-white"
                                />
                              </div>
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                                    Expiration (MM/YY)
                                  </label>
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    value={cardExpiry}
                                    onChange={(e) =>
                                      setCardExpiry(formatExpiry(e.target.value))
                                    }
                                    placeholder="08/29"
                                    className="w-full px-3 py-2 text-xs font-mono-tabular rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#090D16] text-[#0F172A] dark:text-white"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                                    Security Code (CVC)
                                  </label>
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={4}
                                    value={cardCvc}
                                    onChange={(e) =>
                                      setCardCvc(e.target.value.replace(/\D/g, ''))
                                    }
                                    placeholder="424"
                                    className="w-full px-3 py-2 text-xs font-mono-tabular rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#090D16] text-[#0F172A] dark:text-white"
                                  />
                                </div>
                              </div>
                            </div>
                          )}

                          {paymentMethod === 'apple_pay' && (
                            <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090D16] space-y-2">
                              <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A] dark:text-white">
                                <Smartphone className="w-4 h-4 text-[#38BDF8]" />
                                <span>Express Digital Wallet Authorization</span>
                              </div>
                              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                                One-click biometric verification via Apple Pay / Digital Wallet. No card digits are stored in browser memory.
                              </p>
                            </div>
                          )}

                          {paymentMethod === 'municipal_po' && (
                            <div className="space-y-3">
                              <div>
                                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                                  NYC Agency / Municipal Department
                                </label>
                                <input
                                  type="text"
                                  value={agencyName}
                                  onChange={(e) => setAgencyName(e.target.value)}
                                  className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#090D16] text-[#0F172A] dark:text-white"
                                />
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                                    Purchase Order Number
                                  </label>
                                  <input
                                    type="text"
                                    value={poNumber}
                                    onChange={(e) => setPoNumber(e.target.value)}
                                    className="w-full px-3 py-2 text-xs font-mono-tabular rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#090D16] text-[#0F172A] dark:text-white"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                                    Procurement Billing Email
                                  </label>
                                  <input
                                    type="email"
                                    value={billingEmail}
                                    onChange={(e) => setBillingEmail(e.target.value)}
                                    className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#090D16] text-[#0F172A] dark:text-white"
                                  />
                                </div>
                              </div>
                            </div>
                          )}
                        </>
                      )}

                      {formError && (
                        <div className="p-3 rounded-md border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>{formError}</span>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                        <div className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                          <Lock className="w-3.5 h-3.5 text-[#10B981]" />
                          <span>256-bit TLS Encrypted Civic Checkout</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={closeCheckout}
                            className="px-4 py-2 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            style={{ backgroundColor: 'var(--cp-accent)' }}
                            className="px-5 py-2 rounded-md text-xs font-semibold text-white hover:opacity-95 cursor-pointer"
                          >
                            {isFree
                              ? 'Confirm Free Activation'
                              : paymentMethod === 'apple_pay'
                              ? `Pay $${total.toLocaleString(undefined, { minimumFractionDigits: 2 })} with Apple Pay`
                              : paymentMethod === 'municipal_po'
                              ? 'Authorize Municipal PO'
                              : `Pay $${total.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
                          </button>
                        </div>
                      </div>
                    </>
                  );
                })()}
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
