// Upgrade prompt shown on the 3rd Ask SalesSpot question.
//  Step 1 (plans): a 3-tier pricing page (Trial / Premium / Enterprise) with a
//  monthly/annual toggle.
//  Step 2 (checkout): the chosen plan with Pay Now / Schedule Meeting and an
//  inline scheduler (Enterprise: scheduler only). Theme-aware via the app's --sl-* tokens.
import { useEffect, useState } from 'react';
import {
  X, Sparkles, Check, ArrowRight, ArrowLeft,
  ChevronLeft, ChevronRight, CreditCard, CalendarDays, Minus,
} from 'lucide-react';

interface Props {
  open: boolean;
  remaining: number;
  onClose: () => void;
  /** Fired on "Pay Now" so the host can lift the usage limit. */
  onPaid?: () => void;
}

type PlanId = 'trial' | 'premium' | 'enterprise';
type Billing = 'monthly' | 'annual';

// A feature row: `tier` set means the plan lacks it and names the tier that adds it.
interface Feature { label: string; tier?: string }
interface Plan {
  id: PlanId;
  name: string;
  tagline: string;
  price: Record<Billing, number> | null;   // null = custom pricing
  features: Feature[];
}

const PLANS: Plan[] = [
  {
    id: 'trial',
    name: 'Trial',
    tagline: 'Try AI answers on your revenue data',
    price: { monthly: 0, annual: 0 },
    features: [
      { label: 'A few SalesSpot AI questions' },
      { label: 'Live revenue & cadence dashboards' },
      { label: 'Drill-down & underlying data', tier: 'Premium' },
      { label: 'CSV, Excel & PDF exports', tier: 'Premium' },
      { label: 'Dedicated onboarding', tier: 'Enterprise' },
    ],
  },
  {
    id: 'premium',
    name: 'Premium',
    tagline: 'For revenue teams running daily on AI',
    price: { monthly: 499, annual: 399 },
    features: [
      { label: 'Unlimited SalesSpot AI questions' },
      { label: 'Live revenue & cadence dashboards' },
      { label: 'Drill-down & underlying data' },
      { label: 'CSV, Excel & PDF exports' },
      { label: 'Dedicated onboarding', tier: 'Enterprise' },
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    tagline: 'For global sales orgs with custom needs',
    price: null,
    features: [
      { label: 'Everything in Premium' },
      { label: 'Unlimited seats · SSO & SCIM' },
      { label: 'Dedicated onboarding' },
      { label: 'Named account team & 99.9% SLA' },
      { label: 'Data residency options' },
    ],
  },
];

const usd = (n: number) => `$${n.toLocaleString()}`;

const SLOTS = ['9:00 AM', '9:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DOW = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const DOW_FULL = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function TrialModal({ open, remaining, onClose, onPaid }: Props) {
  const [step, setStep] = useState<'plans' | 'checkout'>('plans');
  const [billing, setBilling] = useState<Billing>('annual');
  const [plan, setPlan] = useState<PlanId>('premium');
  const [monthOffset, setMonthOffset] = useState(0);
  const [selDay, setSelDay] = useState<number | null>(null);
  const [selSlot, setSelSlot] = useState<string | null>(null);
  const [done, setDone] = useState<null | 'paid' | 'booked'>(null);

  // Reset the whole flow whenever the modal is (re)opened.
  useEffect(() => {
    if (!open) return;
    setStep('plans'); setPlan('premium'); setMonthOffset(0); setSelDay(null); setSelSlot(null); setDone(null);
  }, [open]);

  const today = new Date();
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const view = new Date(today.getFullYear(), today.getMonth() + monthOffset, 1);
  const y = view.getFullYear();
  const m = view.getMonth();
  const firstDow = new Date(y, m, 1).getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const dayAvail = (day: number) => {
    const d = new Date(y, m, day);
    return d >= startOfToday && d.getDay() !== 0 && d.getDay() !== 6;
  };

  // Pre-select the first available weekday when entering checkout / changing month.
  useEffect(() => {
    if (step !== 'checkout') return;
    let first: number | null = null;
    for (let d = 1; d <= daysInMonth; d++) if (dayAvail(d)) { first = d; break; }
    setSelDay(first);
    setSelSlot(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monthOffset, step]);

  if (!open) return null;

  const selDate = selDay ? new Date(y, m, selDay) : null;
  const chosen = PLANS.find((p) => p.id === plan)!;
  const choose = (id: PlanId) => { setPlan(id); setStep('checkout'); };
  const slotsHead = selDate ? `${DOW_FULL[selDate.getDay()]}, ${MONTHS[m].slice(0, 3)} ${selDay}` : '';

  return (
    <div className="sl-trial-overlay" onClick={onClose}>
      <div className={`sl-trial-modal${step === 'plans' && !done ? ' is-pricing' : ''}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <button className="sl-trial-close" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>

        {/* ---- success confirmation ---- */}
        {done ? (
          <div className="sl-trial-body" style={{ textAlign: 'center' }}>
            <div className="sl-trial-icon" style={{ margin: '0 auto' }}>
              <Check size={24} />
            </div>
            <h2 className="sl-trial-title" style={{ marginTop: 18 }}>
              {done === 'paid' ? 'Welcome to Premium' : 'Meeting scheduled'}
            </h2>
            <p className="sl-trial-sub">
              {done === 'paid'
                ? <>SalesSpot <strong>Premium</strong> is active and your question limit is lifted. You can keep asking SalesSpot AI right away.</>
                : <>You&rsquo;re booked with <strong>Brian</strong> on <strong>{MONTHS[m]} {selDay}</strong> at <strong>{selSlot}</strong>. A calendar invite is on its way.</>}
            </p>
            <button className="sl-trial-cta" onClick={onClose}>Done</button>
            <p className="sl-trial-fine">Demo experience — no payment is taken and no meeting is booked.</p>
          </div>
        ) : step === 'plans' ? (
          /* ---- step 1: 3-tier pricing ---- */
          <div className="sl-trial-body">
            <div className="ps-price-head">
              <div className="sl-trial-eyebrow"><Sparkles size={13} /> SalesSpot plans</div>
              <h2 className="sl-trial-title">Choose the plan that fits your team</h2>
              <p className="sl-trial-sub">
                {remaining > 0
                  ? <>You have <strong>{remaining}</strong> free question{remaining === 1 ? '' : 's'} left on the trial.</>
                  : <>You&rsquo;ve reached your free-trial limit.</>}
              </p>
              <div className="ps-billing" role="tablist" aria-label="Billing period">
                <button className={billing === 'monthly' ? 'on' : ''} onClick={() => setBilling('monthly')}>Monthly</button>
                <button className={billing === 'annual' ? 'on' : ''} onClick={() => setBilling('annual')}>
                  Annual <span className="ps-billing-save">Save 20%</span>
                </button>
              </div>
            </div>

            <div className="ps-tiers">
              {PLANS.map((p) => (
                <div key={p.id} className={`ps-tier is-${p.id}`}>
                  {p.id === 'trial' && <span className="ps-tier-tag">Current plan</span>}
                  {p.id === 'premium' && <span className="ps-tier-tag is-rec">Recommended</span>}
                  <h3 className="ps-tier-name">{p.name}</h3>
                  <p className="ps-tier-tagline">{p.tagline}</p>
                  <div className="ps-tier-price">
                    {p.price === null ? <strong>Custom</strong>
                      : p.price[billing] === 0 ? <strong>Free</strong>
                      : <><strong>{usd(p.price[billing])}</strong><span>/ month{billing === 'annual' ? ', billed annually' : ''}</span></>}
                  </div>
                  <ul className="ps-tier-features">
                    {p.features.map((f) => (
                      <li key={f.label} className={f.tier ? 'is-off' : ''}>
                        {f.tier ? <Minus size={14} /> : <Check size={14} />}
                        <span>{f.label}{f.tier && <em>{f.tier}</em>}</span>
                      </li>
                    ))}
                  </ul>
                  {p.id === 'trial' && <button className="ps-tier-btn is-current" disabled>Your plan</button>}
                  {p.id === 'premium' && (
                    <button className="ps-tier-btn is-primary" onClick={() => choose('premium')}>
                      Upgrade to Premium <ArrowRight size={16} />
                    </button>
                  )}
                  {p.id === 'enterprise' && (
                    <button className="ps-tier-btn" onClick={() => choose('enterprise')}>Talk to sales</button>
                  )}
                </div>
              ))}
            </div>

            <p className="sl-trial-fine">
              Demo experience — no payment is taken. Talk to your SalesSpot account team for production pricing.
            </p>
          </div>
        ) : (
          /* ---- step 2: checkout (query pack + scheduler) ---- */
          <div className="sl-trial-body">
            <button className="plg-back" onClick={() => setStep('plans')}>
              <ArrowLeft size={16} /> Back
            </button>

            <div className="plg-offer">
              <div className="plg-offer-top">
                <span className="plg-offer-name">SalesSpot {chosen.name}</span>
                <span className="plg-offer-price">
                  {chosen.price ? `${usd(chosen.price[billing])}/mo` : 'Custom'}
                </span>
              </div>
              <p className="plg-offer-sub">
                {chosen.price
                  ? `${billing === 'annual' ? 'Billed annually' : 'Billed monthly'} · unlimited SalesSpot AI questions, starting now`
                  : 'Pick a time and our team will scope pricing for your sales org'}
              </p>
            </div>

            <div className="plg-actions">
              {chosen.price && (
                <button className="plg-btn sec" onClick={() => { setDone('paid'); onPaid?.(); }}>
                  <CreditCard size={16} /> Pay Now
                </button>
              )}
              <button
                className="plg-btn pri"
                disabled={!selDay || !selSlot}
                onClick={() => setDone('booked')}
              >
                <CalendarDays size={16} /> Schedule Meeting
              </button>
            </div>

            <div className="plg-sched">
              <div className="plg-sched-head">
                <div className="plg-cal-ic"><span className="cal-top" /><span className="cal-day">{selDay ?? '—'}</span></div>
                <div className="plg-sched-title">Schedule with Brian</div>
                <div className="plg-sched-meta">30 min · Account Manager</div>
              </div>

              <div className="plg-month">
                <button className="plg-nav" onClick={() => setMonthOffset((o) => Math.max(0, o - 1))} aria-label="Previous month"><ChevronLeft size={16} /></button>
                <span>{MONTHS[m]} {y}</span>
                <button className="plg-nav" onClick={() => setMonthOffset((o) => o + 1)} aria-label="Next month"><ChevronRight size={16} /></button>
              </div>

              <div className="plg-grid">
                {DOW.map((d) => <div key={d} className="plg-dow">{d}</div>)}
                {Array.from({ length: firstDow }).map((_, i) => <span key={`b${i}`} />)}
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const day = i + 1;
                  const avail = dayAvail(day);
                  const sel = selDay === day;
                  return (
                    <button
                      key={day}
                      className={`plg-cell ${sel ? 'sel' : avail ? 'avail' : 'dim'}`}
                      disabled={!avail}
                      onClick={() => { setSelDay(day); setSelSlot(null); }}
                    >{day}</button>
                  );
                })}
              </div>

              {selDay && (
                <>
                  <div className="plg-slots-head">{slotsHead}</div>
                  <div className="plg-slots">
                    {SLOTS.map((s) => (
                      <button
                        key={s}
                        className={`plg-slot ${selSlot === s ? 'on' : ''}`}
                        onClick={() => setSelSlot(s)}
                      >{s}</button>
                    ))}
                  </div>
                </>
              )}

              <p className="sl-trial-fine">Demo experience — no payment is taken and no meeting is booked.</p>
              <button className="sl-trial-dismiss" onClick={onClose}>Maybe later</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
