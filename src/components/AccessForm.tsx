import { useId, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { useOptical } from '../context/OpticalContext';

type FormStatus = 'idle' | 'submitting' | 'confirmed';

interface AccessFormProps {
  onComplete?: () => void;
  compact?: boolean;
}

const FOCUS_OPTIONS = [
  'Glass surfaces and CSS tokens',
  'WebGL fluid and caustic shaders',
  'Scroll-scrubbed product storytelling',
  'Spring motion systems in React',
] as const;

export function AccessForm({ onComplete, compact = false }: AccessFormProps) {
  const { palette } = useOptical();
  const baseId = useId();
  const nameId = `${baseId}-name`;
  const emailId = `${baseId}-email`;
  const focusId = `${baseId}-focus`;
  const errorId = `${baseId}-error`;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [focus, setFocus] = useState<string>(FOCUS_OPTIONS[0]);
  const [status, setStatus] = useState<FormStatus>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setErrorMsg('Enter your name to continue.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg('Enter a valid email address to continue.');
      return;
    }

    setErrorMsg('');
    setStatus('submitting');

    window.setTimeout(() => {
      setStatus('confirmed');
    }, 420);
  };

  const handleReset = () => {
    setName('');
    setEmail('');
    setFocus(FOCUS_OPTIONS[0]);
    setErrorMsg('');
    setStatus('idle');
  };

  if (status === 'confirmed') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-2xl border border-white/15 bg-[#07090D]/80 p-5"
        role="status"
        aria-live="polite"
      >
        <div className="flex items-center gap-2.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: palette.accentHex }}
            aria-hidden="true"
          />
          <p className="text-base font-semibold text-[#F3F5F8]">
            Preview request recorded
          </p>
        </div>

        <dl className="mt-4 space-y-2 border-y border-white/10 py-3 text-sm">
          <div className="flex flex-wrap justify-between gap-2">
            <dt className="text-[#9AA6B8]">Name</dt>
            <dd className="font-medium text-[#F3F5F8]">{name.trim()}</dd>
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <dt className="text-[#9AA6B8]">Email</dt>
            <dd className="font-mono text-xs text-[#F3F5F8]">{email.trim()}</dd>
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <dt className="text-[#9AA6B8]">Primary focus</dt>
            <dd className="text-right text-[#C2CBD8]">{focus}</dd>
          </div>
        </dl>

        <p className="mt-3 text-xs leading-relaxed text-[#9AA6B8]">
          Saved locally in this browser session only. No external network
          request was sent.
        </p>

        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-[44px] items-center rounded-xl border border-white/20 bg-white/[0.06] px-4 text-sm font-medium text-[#F3F5F8] transition-colors hover:bg-white/[0.12]"
          >
            Send another request
          </button>
          {onComplete && (
            <button
              type="button"
              onClick={onComplete}
              className="inline-flex min-h-[44px] items-center rounded-xl bg-[#F3F5F8] px-4 text-sm font-semibold text-[#07090D] transition-colors hover:bg-[#DCE4EE]"
            >
              Done
            </button>
          )}
        </div>
      </motion.div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className={compact ? 'space-y-3.5' : 'grid gap-4 sm:grid-cols-2'}>
        <div>
          <label
            htmlFor={nameId}
            className="block text-sm font-medium text-[#F3F5F8]"
          >
            Name
          </label>
          <input
            id={nameId}
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Your name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (errorMsg) setErrorMsg('');
            }}
            aria-invalid={Boolean(errorMsg && !name.trim())}
            aria-describedby={errorMsg ? errorId : undefined}
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/18 bg-[#07090D]/85 px-3.5 text-sm text-[#F3F5F8] placeholder:text-[#9AA6B8] focus:border-white/45 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2"
          />
        </div>

        <div>
          <label
            htmlFor={emailId}
            className="block text-sm font-medium text-[#F3F5F8]"
          >
            Work email
          </label>
          <input
            id={emailId}
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@studio.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errorMsg) setErrorMsg('');
            }}
            aria-invalid={Boolean(errorMsg && name.trim())}
            aria-describedby={errorMsg ? errorId : undefined}
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/18 bg-[#07090D]/85 px-3.5 text-sm text-[#F3F5F8] placeholder:text-[#9AA6B8] focus:border-white/45 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor={focusId}
          className="block text-sm font-medium text-[#F3F5F8]"
        >
          Primary focus
        </label>
        <select
          id={focusId}
          name="focus"
          value={focus}
          onChange={(e) => setFocus(e.target.value)}
          className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/18 bg-[#07090D]/90 px-3.5 text-sm text-[#F3F5F8] focus:border-white/45 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {FOCUS_OPTIONS.map((option) => (
            <option key={option} value={option} className="bg-[#0D1118] text-[#F3F5F8]">
              {option}
            </option>
          ))}
        </select>
      </div>

      {errorMsg && (
        <p
          id={errorId}
          role="alert"
          className="rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-3.5 py-2.5 text-xs font-medium text-[#FCD34D]"
        >
          {errorMsg}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <span className="text-xs text-[#9AA6B8]">
          Local interactive preview only.
        </span>
        <button
          type="submit"
          disabled={status === 'submitting'}
          className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-[#F3F5F8] px-5 text-sm font-semibold text-[#07090D] transition-colors hover:bg-[#DCE4EE] disabled:opacity-65"
        >
          {status === 'submitting'
            ? 'Recording preview request...'
            : 'Request preview invite'}
        </button>
      </div>
    </form>
  );
}
