import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (options: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
            auto_select?: boolean;
            cancel_on_tap_outside?: boolean;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              type?: 'standard' | 'icon';
              theme?: 'outline' | 'filled_blue' | 'filled_black';
              size?: 'large' | 'medium' | 'small';
              text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
              shape?: 'rectangular' | 'pill' | 'circle' | 'square';
              width?: number;
              locale?: string;
            }
          ) => void;
        };
      };
    };
  }
}

const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';
const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

let gsiLoadPromise: Promise<void> | null = null;

function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window unavailable'));
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }
  if (gsiLoadPromise) {
    return gsiLoadPromise;
  }

  gsiLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GSI_SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => {
        gsiLoadPromise = null;
        reject(new Error('Không thể tải Google Identity Services.'));
      }, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gsiLoadPromise = null;
      reject(new Error('Không thể tải Google Identity Services.'));
    };
    document.head.appendChild(script);
  });

  return gsiLoadPromise;
}

interface GoogleSignInButtonProps {
  mode?: 'signin' | 'signup';
  disabled?: boolean;
  onCredential: (idToken: string) => void | Promise<void>;
  onError: (message: string) => void;
}

const GoogleGlyph = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.29v3.1A12 12 0 0 0 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.29A7.18 7.18 0 0 1 4.9 12c0-.79.14-1.56.38-2.29v-3.1H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.39l3.99-3.1z"
    />
    <path
      fill="#EA4335"
      d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.69 1.29 6.61l3.99 3.1C6.23 6.87 8.88 4.76 12 4.76z"
    />
  </svg>
);

export const GoogleSignInButton = ({
  mode = 'signin',
  disabled = false,
  onCredential,
  onError,
}: GoogleSignInButtonProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const onCredentialRef = useRef(onCredential);
  const onErrorRef = useRef(onError);
  const [scriptFailed, setScriptFailed] = useState(false);

  useEffect(() => {
    onCredentialRef.current = onCredential;
    onErrorRef.current = onError;
  }, [onCredential, onError]);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) {
      return;
    }

    let cancelled = false;
    let observer: ResizeObserver | undefined;

    const mountButton = async () => {
      try {
        await loadGoogleIdentityScript();
        if (cancelled || !containerRef.current || !window.google?.accounts?.id) {
          return;
        }

        const identity = window.google.accounts.id;
        identity.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => {
            if (response?.credential) {
              void onCredentialRef.current(response.credential);
            } else {
              onErrorRef.current('Không nhận được mã xác thực từ Google. Vui lòng thử lại.');
            }
          },
          auto_select: false,
          cancel_on_tap_outside: true,
        });

        const host = containerRef.current;
        let width = 0;
        observer = new ResizeObserver(([entry]) => {
          const measuredWidth = Math.min(400, Math.floor(entry.contentRect.width));
          if (!measuredWidth || width === measuredWidth || cancelled) return;
          width = measuredWidth;
          host.replaceChildren();
          identity.renderButton(host, {
            type: 'standard',
            theme: 'outline',
            size: 'large',
            text: mode === 'signup' ? 'signup_with' : 'continue_with',
            shape: 'rectangular',
            width: measuredWidth,
            locale: 'vi',
          });
        });
        observer.observe(host);
      } catch {
        if (!cancelled) {
          setScriptFailed(true);
        }
      }
    };

    void mountButton();

    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, [mode]);

  const fallbackLabel = mode === 'signup' ? 'Đăng ký nhanh với Google' : 'Tiếp tục với Google';

  if (!GOOGLE_CLIENT_ID || scriptFailed) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (!GOOGLE_CLIENT_ID) {
            onError(
              'Tính năng đăng nhập Google chưa được kích hoạt trên môi trường này. Vui lòng thiết lập VITE_GOOGLE_CLIENT_ID trong .env của Frontend và GOOGLE_CLIENT_ID trên Backend.'
            );
          } else {
            onError('Không thể tải dịch vụ đăng nhập Google. Vui lòng kiểm tra kết nối mạng hoặc trình chặn quảng cáo.');
          }
        }}
        className="w-full flex items-center justify-center gap-2.5 rounded-none border border-[#D8D6D0] bg-white py-2.5 px-4 text-sm font-semibold text-slate-700 hover:bg-[#FAFAF8] hover:border-slate-400 focus:outline-hidden focus:ring-2 focus:ring-slate-900/10 disabled:opacity-60 transition cursor-pointer"
      >
        {disabled ? <Loader2 size={16} className="animate-spin text-[#5C5B57]" /> : <GoogleGlyph />}
        <span>{fallbackLabel}</span>
      </button>
    );
  }

  return (
    <div className="relative w-full">
      <div
        ref={containerRef}
        className={`w-full flex justify-center min-h-[42px] transition-opacity ${
 disabled ? 'opacity-50 pointer-events-none' : ''
 }`}
      />
      {disabled && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/60 rounded-none">
          <Loader2 size={18} className="animate-spin text-slate-700" />
        </div>
      )}
    </div>
  );
};
