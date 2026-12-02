'use client';

import React, { useState } from 'react';
import { useWallet } from '@/context/WalletContext';
import { CircleData, formatNGN, formatUSDC } from '@/lib/stellar';
import { X, PlusCircle, AlertCircle, Loader2 } from 'lucide-react';

interface CreateCircleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateSuccess: (newCircle: CircleData) => void;
}

const ALLOWED_PERIOD_DAYS = [1, 7, 14, 30] as const;

export const CreateCircleModal: React.FC<CreateCircleModalProps> = ({
  isOpen,
  onClose,
  onCreateSuccess,
}) => {
  const { address, isConnected, connect } = useWallet();
  const [amount, setAmount] = useState('50');
  const [maxMembers, setMaxMembers] = useState('4');
  const [periodDays, setPeriodDays] = useState('7');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [touched, setTouched] = useState({ amount: false, maxMembers: false });

  if (!isOpen) return null;

  const parsedAmount = Number(amount);
  const parsedMembers = Number(maxMembers);
  const parsedPeriodDays = Number(periodDays);

  const amountError =
    amount.trim() === '' || !Number.isFinite(parsedAmount) || parsedAmount < 1
      ? 'Contribution must be at least 1 USDC.'
      : null;

  const membersError =
    maxMembers.trim() === '' ||
    !Number.isInteger(parsedMembers) ||
    parsedMembers < 2 ||
    parsedMembers > 20
      ? 'Max members must be a whole number between 2 and 20.'
      : null;

  const periodError = !ALLOWED_PERIOD_DAYS.includes(parsedPeriodDays as (typeof ALLOWED_PERIOD_DAYS)[number])
    ? 'Select a valid round frequency.'
    : null;

  const isFormValid = !amountError && !membersError && !periodError;

  const safeUsdc = !amountError ? parsedAmount : 0;
  const potTotal = isFormValid ? parsedAmount * parsedMembers : 0;

  const handleClose = () => {
    if (isSubmitting) return;
    setSubmitError(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setTouched({ amount: true, maxMembers: true });

    if (!isFormValid) {
      return;
    }

    if (!isConnected || !address) {
      try {
        await connect();
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Wallet connection was rejected.';
        setSubmitError(message);
      }
      return;
    }

    setIsSubmitting(true);
    try {
      // Simulate Soroban create_circle(admin, token, amount, period_secs, max_members) submission
      await new Promise((res) => setTimeout(res, 800));

      const newCircle: CircleData = {
        id: Math.floor(Math.random() * 900) + 100,
        admin: address,
        token: 'USDC (Stellar Testnet)',
        amount: parsedAmount,
        periodSecs: parsedPeriodDays * 86400,
        maxMembers: parsedMembers,
        status: 'Created',
        currentRound: 0,
        members: [address],
        payoutOrder: [address],
      };

      onCreateSuccess(newCircle);
      setAmount('50');
      setMaxMembers('4');
      setPeriodDays('7');
      setTouched({ amount: false, maxMembers: false });
      onClose();
    } catch (err: unknown) {
      console.error('Failed to create circle:', err);
      const message = err instanceof Error ? err.message : 'Failed to deploy savings circle.';
      setSubmitError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-circle-title"
    >
      <div className="bg-[#18181b] border border-zinc-700 rounded-2xl max-w-md w-full p-6 relative shadow-2xl">
        <button
          type="button"
          onClick={handleClose}
          disabled={isSubmitting}
          className="absolute top-4 right-4 text-zinc-400 hover:text-white p-2 min-h-[44px] min-w-[44px] flex items-center justify-center transition disabled:opacity-40"
          aria-label="Close dialog"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-black border border-zinc-700 flex items-center justify-center text-white shrink-0">
            <PlusCircle className="w-5 h-5" />
          </div>
          <div>
            <h2 id="create-circle-title" className="text-lg font-bold text-white font-mono">
              Create Savings Circle
            </h2>
            <p className="text-xs text-zinc-400 font-mono">Configure ROSCA parameters on Stellar</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="circle-amount-input"
              className="block text-xs font-semibold uppercase text-zinc-300 font-mono mb-1.5"
            >
              Contribution Per Member (USDC)
            </label>
            <div className="relative">
              <input
                id="circle-amount-input"
                type="number"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setTouched((prev) => ({ ...prev, amount: true }));
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, amount: true }))}
                min={1}
                step="any"
                required
                aria-invalid={Boolean(touched.amount && amountError)}
                className={`w-full bg-black border rounded-lg px-4 py-3 pr-16 text-white font-mono focus:outline-none min-h-[44px] ${
                  touched.amount && amountError
                    ? 'border-rose-500 focus:border-rose-400'
                    : 'border-zinc-700 focus:border-white'
                }`}
              />
              <span className="absolute right-4 top-3 text-xs text-zinc-400 font-mono font-bold">
                USDC
              </span>
            </div>
            {touched.amount && amountError ? (
              <p className="text-[11px] text-rose-400 font-mono mt-1 flex items-center gap-1" role="alert">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{amountError}</span>
              </p>
            ) : (
              <span className="text-[11px] text-zinc-400 font-mono mt-1 block">
                Estimated: {formatNGN(safeUsdc)} per round
              </span>
            )}
          </div>

          <div>
            <label
              htmlFor="circle-members-input"
              className="block text-xs font-semibold uppercase text-zinc-300 font-mono mb-1.5"
            >
              Max Members (Circle Size)
            </label>
            <input
              id="circle-members-input"
              type="number"
              value={maxMembers}
              onChange={(e) => {
                setMaxMembers(e.target.value);
                setTouched((prev) => ({ ...prev, maxMembers: true }));
              }}
              onBlur={() => setTouched((prev) => ({ ...prev, maxMembers: true }))}
              min={2}
              max={20}
              step={1}
              required
              aria-invalid={Boolean(touched.maxMembers && membersError)}
              className={`w-full bg-black border rounded-lg px-4 py-3 text-white font-mono focus:outline-none min-h-[44px] ${
                touched.maxMembers && membersError
                  ? 'border-rose-500 focus:border-rose-400'
                  : 'border-zinc-700 focus:border-white'
              }`}
            />
            {touched.maxMembers && membersError ? (
              <p className="text-[11px] text-rose-400 font-mono mt-1 flex items-center gap-1" role="alert">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{membersError}</span>
              </p>
            ) : (
              <span className="text-[11px] text-zinc-400 font-mono mt-1 block">
                Between 2 and 20 members
              </span>
            )}
          </div>

          <div>
            <label
              htmlFor="circle-frequency-select"
              className="block text-xs font-semibold uppercase text-zinc-300 font-mono mb-1.5"
            >
              Round Frequency (Days)
            </label>
            <select
              id="circle-frequency-select"
              value={periodDays}
              onChange={(e) => setPeriodDays(e.target.value)}
              className="w-full bg-black border border-zinc-700 rounded-lg px-4 py-3 text-white font-mono focus:outline-none focus:border-white min-h-[44px]"
            >
              <option value="1">1 Day (Daily)</option>
              <option value="7">7 Days (Weekly)</option>
              <option value="14">14 Days (Bi-Weekly)</option>
              <option value="30">30 Days (Monthly)</option>
            </select>
          </div>

          {/* Live Pot Summary Box */}
          <div className="bg-black border border-zinc-800 p-3.5 rounded-xl flex items-center justify-between font-mono">
            <div>
              <span className="text-[10px] text-zinc-400 uppercase tracking-wider block">
                Total Round Pot
              </span>
              <span className="text-lg font-bold text-white tabular-nums">
                {formatUSDC(potTotal)} USDC
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-zinc-400 block">Naira Equivalent</span>
              <span className="text-xs font-medium text-zinc-300 tabular-nums">
                ~ {formatNGN(potTotal)}
              </span>
            </div>
          </div>

          {submitError && (
            <div
              className="bg-rose-950/50 border border-rose-800/70 text-rose-300 text-xs font-mono p-3 rounded-lg flex items-start gap-2"
              role="alert"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{submitError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || (isConnected && !isFormValid)}
            className="w-full py-3.5 min-h-[48px] rounded-lg bg-white hover:bg-zinc-200 text-black font-bold text-sm uppercase tracking-wider transition disabled:opacity-50 disabled:cursor-not-allowed touch-target flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Deploying to Soroban...</span>
              </>
            ) : !isConnected ? (
              <span>Connect Wallet to Deploy</span>
            ) : (
              <span>Create Circle</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
