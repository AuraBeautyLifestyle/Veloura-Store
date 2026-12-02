import { KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { adminFetch, setInMemoryAdminToken } from '../../lib/adminFetch';
import { signInWithGoogleCloud } from '../../lib/firebase';
import { useStore } from '../../lib/storeContext';

interface AuthStatus {
  authenticated: boolean;
  actor: string | null;
  email: string | null;
  role: string | null;
  setupRequired: boolean;
  envManaged: boolean;
}

export function AdminLogin({
  status,
  onAuthenticated,
  initialNotice,
}: {
  status: AuthStatus;
  onAuthenticated: () => void | Promise<void>;
  initialNotice?: string | null;
}) {
  const { settings, navigate } = useStore();
  const [mode, setMode] = useState<'login' | 'recover'>(
    status.setupRequired ? 'login' : 'login'
  );
  const [passcode, setPasscode] = useState('');
  const [email, setEmail] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [newPasscode, setNewPasscode] = useState('');
  const [issuedRecoveryCode, setIssuedRecoveryCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(initialNotice || null);

  const handleSetup = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setBusy(true);
    try {
      const res = await adminFetch('/api/admin/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        recoveryCode?: string;
        token?: string;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'فشل الإعداد الأولي.');
      setInMemoryAdminToken(data.token ?? null);
      if (data.recoveryCode) {
        setIssuedRecoveryCode(data.recoveryCode);
      } else {
        await onAuthenticated();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'حدث خطأ غير متوقع.');
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setBusy(true);
    try {
      const res = await adminFetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode, email: email.trim() || undefined }),
      });
      const data = (await res.json()) as { ok?: boolean; token?: string; error?: string };
      if (!res.ok) throw new Error(data.error || 'كلمة المرور غير صحيحة.');
      setInMemoryAdminToken(data.token ?? null);
      await onAuthenticated();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر تسجيل الدخول.');
    } finally {
      setBusy(false);
    }
  };

  const handleRecover = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setBusy(true);
    try {
      const res = await adminFetch('/api/admin/auth/recover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recoveryCode, newPasscode }),
      });
      const data = (await res.json()) as {
        recoveryCode?: string;
        token?: string;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'رمز الاسترداد غير صحيح.');
      setInMemoryAdminToken(data.token ?? null);
      if (data.recoveryCode) {
        setIssuedRecoveryCode(data.recoveryCode);
      } else {
        await onAuthenticated();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'فشل استرداد الحساب.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setBusy(true);
    try {
      const { idToken } = await signInWithGoogleCloud();
      const res = await adminFetch('/api/admin/auth/google-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });
      const data = (await res.json()) as { ok?: boolean; token?: string; error?: string };
      if (!res.ok) throw new Error(data.error || 'حساب Google غير مخول للإدارة.');
      setInMemoryAdminToken(data.token ?? null);
      await onAuthenticated();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر تسجيل الدخول عبر Google.');
    } finally {
      setBusy(false);
    }
  };

  if (issuedRecoveryCode) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF6EE] p-4">
        <div className="w-full max-w-md border border-[#E5DDD0] bg-white p-8 text-center">
          <ShieldCheck className="mx-auto h-10 w-10 text-[#8B6E43]" />
          <h1 className="font-heading mt-3 text-xl font-bold text-[#1E1C1A]">
            تم تأمين لوحة التحكم بنجاح
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#6C645B]">
            احتفظي برمز الاسترداد الاحتياطي أدناه في مكان آمن لاستخدامه عند نسيان كلمة المرور:
          </p>
          <div
            dir="ltr"
            className="mt-4 border border-[#D8C29E] bg-[#F4EBD9] px-4 py-3 font-mono text-base font-bold tracking-wider text-[#1E1C1A]"
          >
            {issuedRecoveryCode}
          </div>
          <button
            type="button"
            onClick={() => void onAuthenticated()}
            className="mt-6 w-full py-3 text-sm font-semibold text-white"
            style={{ backgroundColor: settings.buttonColor }}
          >
            دخول إلى لوحة التحكم
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF6EE] p-4">
      <div className="w-full max-w-md border border-[#E5DDD0] bg-white p-8">
        <div className="text-center">
          <p className="text-xs font-semibold text-[#8B6E43]">{settings.storeName}</p>
          <h1 className="font-heading mt-1 text-2xl font-bold text-[#1E1C1A]">
            {status.setupRequired
              ? 'الإعداد الأولي لكلمة مرور الإدارة'
              : mode === 'recover'
              ? 'استرداد الوصول الإداري'
              : 'بوابة الإدارة'}
          </h1>
          <p className="mt-1.5 text-xs text-[#6C645B]">
            {status.setupRequired
              ? 'أنشئي كلمة مرور قوية (6 أحرف على الأقل) لحماية لوحة التحكم.'
              : 'أدخلي كلمة مرور الإدارة أو سجلي الدخول بحساب Google المخول.'}
          </p>
        </div>

        {errorMsg && (
          <div className="mt-4 border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {errorMsg}
          </div>
        )}

        {status.setupRequired ? (
          <form onSubmit={handleSetup} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1E1C1A]">
                كلمة المرور الجديدة
              </label>
              <div className="relative">
                <Lock className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6C645B]" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="••••••"
                  className="w-full border border-[#E5DDD0] bg-[#FAF6EE] py-2.5 pl-3 pr-9 text-sm focus:border-[#8B6E43] focus:outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 text-sm font-semibold text-white disabled:opacity-50"
              style={{ backgroundColor: settings.buttonColor }}
            >
              {busy ? 'جاري التهيئة...' : 'تعيين كلمة المرور والدخول'}
            </button>
          </form>
        ) : mode === 'recover' ? (
          <form onSubmit={handleRecover} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1E1C1A]">
                رمز الاسترداد (مثال: LILAC-XXXX)
              </label>
              <input
                type="text"
                required
                dir="ltr"
                value={recoveryCode}
                onChange={(e) => setRecoveryCode(e.target.value)}
                className="w-full border border-[#E5DDD0] bg-[#FAF6EE] px-3.5 py-2.5 text-left font-mono text-sm focus:border-[#8B6E43] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1E1C1A]">
                كلمة المرور الجديدة
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPasscode}
                onChange={(e) => setNewPasscode(e.target.value)}
                className="w-full border border-[#E5DDD0] bg-[#FAF6EE] px-3.5 py-2.5 text-sm focus:border-[#8B6E43] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 text-sm font-semibold text-white"
              style={{ backgroundColor: settings.buttonColor }}
            >
              {busy ? 'جاري التحقق...' : 'تعيين كلمة المرور الجديدة'}
            </button>
            <button
              type="button"
              onClick={() => setMode('login')}
              className="w-full text-center text-xs text-[#8B6E43] underline"
            >
              العودة لتسجيل الدخول
            </button>
          </form>
        ) : (
          <div className="mt-6 space-y-4">
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1E1C1A]">
                  كلمة مرور الإدارة
                </label>
                <div className="relative">
                  <KeyRound className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6C645B]" />
                  <input
                    type="password"
                    required
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="أدخلي كلمة المرور"
                    className="w-full border border-[#E5DDD0] bg-[#FAF6EE] py-2.5 pl-3 pr-9 text-sm focus:border-[#8B6E43] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#6C645B]">
                  البريد الإلكتروني للمشرف (اختياري لتحديد الدور)
                </label>
                <input
                  type="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="mac.apps.1990@gmail.com"
                  className="w-full border border-[#E5DDD0] bg-[#FAF6EE] px-3.5 py-2 text-left text-xs focus:border-[#8B6E43] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 text-sm font-semibold text-white disabled:opacity-50"
                style={{ backgroundColor: settings.buttonColor }}
              >
                {busy ? 'جاري الدخول...' : 'دخول إلى لوحة التحكم'}
              </button>
            </form>

            <div className="relative py-2 text-center text-xs text-[#6C645B]">
              <span className="bg-white px-2">أو عبر السحابة</span>
              <div className="absolute inset-x-0 top-1/2 -z-10 h-px bg-[#E5DDD0]" />
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleGoogleSignIn}
              className="flex w-full items-center justify-center gap-2.5 border border-[#E5DDD0] bg-white px-4 py-2.5 text-xs font-semibold text-[#1E1C1A] hover:bg-[#FAF6EE]"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                />
              </svg>
              <span>تسجيل الدخول باستخدام Google (مزامنة Sheets)</span>
            </button>

            {!status.envManaged && (
              <button
                type="button"
                onClick={() => setMode('recover')}
                className="block w-full text-center text-xs text-[#6C645B] underline hover:text-[#1E1C1A]"
              >
                نسيت كلمة المرور؟ استرداد برمز الطوارئ
              </button>
            )}
          </div>
        )}

        <div className="mt-6 border-t border-[#E5DDD0] pt-4 text-center">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-xs font-medium text-[#8B6E43] hover:underline"
          >
            العودة إلى واجهة المتجر
          </button>
        </div>
      </div>
    </div>
  );
}
