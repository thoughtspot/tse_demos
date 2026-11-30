// Profile-menu demo control for the SalesSpot AI usage pool: shows questions
// used, sets the question limit (warning one before it) and resets usage to 0.
// The SalesSpot AI tab listens for POOL_CHANGED and refreshes its counter.
import { useCallback, useEffect, useState } from 'react';
import { Gauge, Minus, Plus, RotateCcw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  getUsagePool, setUsagePool, poolWarningFor, announcePoolChange,
  POOL_CHANGED, POOL_DEFAULT_LIMIT, UsagePoolState,
} from '../lib/thoughtspot';

export default function UsagePoolMenu() {
  const { username, password } = useAuth();
  const [pool, setPool] = useState<UsagePoolState | null>(null);
  const [limit, setLimit] = useState(POOL_DEFAULT_LIMIT);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const p = await getUsagePool(username, password);
      setPool(p);
      if (p.limit != null) setLimit(p.limit);
      setError('');
    } catch (e: any) {
      setError(e.message);
    }
  }, [username, password]);

  useEffect(() => {
    load();
    window.addEventListener(POOL_CHANGED, load);
    return () => window.removeEventListener(POOL_CHANGED, load);
  }, [load]);

  const apply = async () => {
    if (!pool) return;
    setBusy(true);
    try {
      await setUsagePool(username, password, pool.userId, limit, poolWarningFor(limit));
      announcePoolChange();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const used = pool?.usage ?? 0;
  const cap = pool?.limit ?? null;
  const pct = cap ? Math.min(100, (used / cap) * 100) : 0;
  const changed = pool?.hasPool && cap !== limit;

  return (
    // Clicks inside must not toggle the profile menu closed.
    <div className="pool-menu" onClick={(e) => e.stopPropagation()}>
      <div className="topbar-menu-label">SalesSpot AI usage</div>
      <div className="pool-menu-body">
        {error ? (
          <p className="pool-menu-note">Usage pool unavailable: {error}</p>
        ) : !pool ? (
          <p className="pool-menu-note">Checking usage pool…</p>
        ) : (
          <>
            <div className="pool-menu-stat">
              <Gauge size={15} />
              {pool.hasPool
                ? <span><strong>{used}</strong> of {cap ?? '∞'} questions used</span>
                : <span>No usage pool yet</span>}
            </div>
            {pool.hasPool && cap != null && (
              <div className={`pool-menu-bar${pool.isAtLimit ? ' is-limit' : pool.isAtWarning ? ' is-warn' : ''}`}>
                <span style={{ width: `${pct}%` }} />
              </div>
            )}
            <div className="pool-menu-row">
              <span>Question limit</span>
              <div className="pool-menu-stepper">
                <button onClick={() => setLimit((l) => Math.max(1, l - 1))} disabled={busy || limit <= 1} aria-label="Fewer questions"><Minus size={13} /></button>
                <strong>{limit}</strong>
                <button onClick={() => setLimit((l) => Math.min(999, l + 1))} disabled={busy} aria-label="More questions"><Plus size={13} /></button>
              </div>
            </div>
            <p className="pool-menu-note">Warning banner at {poolWarningFor(limit)} {poolWarningFor(limit) === 1 ? 'question' : 'questions'}.</p>
            <button className="pool-menu-apply" onClick={apply} disabled={busy}>
              <RotateCcw size={13} />
              {!pool.hasPool ? `Create ${limit}-question pool` : changed ? `Set limit to ${limit} & reset` : 'Reset usage to 0'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
