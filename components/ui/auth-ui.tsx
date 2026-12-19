"use client";

import * as React from "react";
import { useState, useId, useEffect } from "react";
import { Slot } from "@radix-ui/react-slot";
import * as LabelPrimitive from "@radix-ui/react-label";
import { cva, type VariantProps } from "class-variance-authority";
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, Loader2, UserRound } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import signInEditorialImg from "../../src/assets/images/auth_signin_editorial_1797667133815.jpg";
import signUpEditorialImg from "../../src/assets/images/auth_signup_editorial_1797667134107.jpg";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface TypewriterProps {
  text: string | string[];
  speed?: number;
  cursor?: string;
  loop?: boolean;
  deleteSpeed?: number;
  delay?: number;
  className?: string;
}

export function Typewriter({
  text,
  speed = 100,
  cursor = "|",
  loop = false,
  deleteSpeed = 50,
  delay = 1500,
  className,
}: TypewriterProps) {
  const [displayText, setDisplayText] = useState("");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);
  const [textArrayIndex, setTextArrayIndex] = useState(0);

  const textArray = Array.isArray(text) ? text : [text];
  const currentText = textArray[textArrayIndex] || "";

  useEffect(() => {
    if (!currentText) return;

    const timeout = setTimeout(
      () => {
        if (!isDeleting) {
          if (currentIndex < currentText.length) {
            setDisplayText((prev) => prev + currentText[currentIndex]);
            setCurrentIndex((prev) => prev + 1);
          } else if (loop) {
            setTimeout(() => setIsDeleting(true), delay);
          }
        } else {
          if (displayText.length > 0) {
            setDisplayText((prev) => prev.slice(0, -1));
          } else {
            setIsDeleting(false);
            setCurrentIndex(0);
            setTextArrayIndex((prev) => (prev + 1) % textArray.length);
          }
        }
      },
      isDeleting ? deleteSpeed : speed,
    );

    return () => clearTimeout(timeout);
  }, [
    currentIndex,
    isDeleting,
    currentText,
    loop,
    speed,
    deleteSpeed,
    delay,
    displayText,
    textArray.length,
  ]);

  return (
    <span className={className}>
      {displayText}
      <span className="animate-pulse">{cursor}</span>
    </span>
  );
}

const labelVariants = cva(
  "text-xs font-medium tracking-[0.02em] text-[#2b2a28] leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
);

const Label = React.forwardRef<
  React.ElementRef<typeof LabelPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root> &
    VariantProps<typeof labelVariants>
>(({ className, ...props }, ref) => (
  <LabelPrimitive.Root
    ref={ref}
    className={cn(labelVariants(), className)}
    {...props}
  />
));
Label.displayName = LabelPrimitive.Root.displayName;

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141414] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 cursor-pointer",
  {
    variants: {
      variant: {
        default: "bg-[#141414] text-[#fbfaf7] hover:bg-[#2a2a28] shadow-[0_10px_24px_-14px_rgba(0,0,0,0.5)]",
        destructive: "bg-[#dc2626] text-white hover:bg-[#b91c1c]",
        outline: "border border-[#dcd8d0] bg-white text-[#141414] hover:border-[#b5b0a6] hover:bg-[#f6f4ef]",
        secondary: "bg-[#f3f1ec] text-[#141414] hover:bg-[#ebe8e0]",
        ghost: "text-[#4f4d48] hover:bg-[#f1efea] hover:text-[#141414]",
        link: "text-[#141414] underline-offset-4 hover:underline p-0 h-auto",
      },
      size: {
        default: "h-11 px-5 py-2",
        sm: "h-9 px-4 text-xs",
        lg: "h-12 px-6",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface AuthButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, AuthButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-11 w-full rounded-xl border border-[#dcd8d0] bg-white px-3.5 py-2.5 text-sm text-[#141414] shadow-[0_1px_2px_rgba(20,20,20,0.03)] transition-all placeholder:text-[#9a9790] focus-visible:border-[#141414] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141414]/10 disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export interface PasswordInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ className, label, ...props }, ref) => {
    const id = useId();
    const [showPassword, setShowPassword] = useState(false);
    return (
      <div className="grid w-full items-center gap-1.5">
        {label && <Label htmlFor={id}>{label}</Label>}
        <div className="relative">
          <Input
            id={id}
            type={showPassword ? "text" : "password"}
            className={cn("pe-10", className)}
            ref={ref}
            {...props}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute inset-y-0 end-0 flex h-full w-10 items-center justify-center text-[#787773] transition-colors hover:text-[#141414] focus-visible:outline-none cursor-pointer"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? (
              <EyeOff className="size-4" aria-hidden="true" />
            ) : (
              <Eye className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    );
  }
);
PasswordInput.displayName = "PasswordInput";

export interface AuthContentProps {
  image?: {
    src: string;
    alt: string;
  };
  quote?: {
    text: string;
    author: string;
  };
}

export interface AuthUIProps {
  mode?: "signin" | "signup";
  onModeChange?: (mode: "signin" | "signup") => void;
  onSignIn?: (email: string, password: string) => Promise<void> | void;
  onSignUp?: (name: string, email: string, password: string) => Promise<void> | void;
  onResetPassword?: (email: string) => Promise<void> | void;
  onGoogleAuth?: () => Promise<void> | void;
  onContinueGuest?: () => void;
  onBack?: () => void;
  backLabel?: string;
  brand?: string;
  loading?: boolean;
  error?: string | null;
  successMessage?: string | null;
  googleAvailable?: boolean;
  signInContent?: AuthContentProps;
  signUpContent?: AuthContentProps;
}

const defaultSignInContent: Required<AuthContentProps> = {
  image: {
    src: signInEditorialImg,
    alt: "Minimalist sunlit study desk with an open notebook and fountain pen",
  },
  quote: {
    text: "Welcome back. Every quiet hour compounds.",
    author: "StudySprint",
  },
};

const defaultSignUpContent: Required<AuthContentProps> = {
  image: {
    src: signUpEditorialImg,
    alt: "Quiet modern library desk bathed in warm afternoon sunlight",
  },
  quote: {
    text: "Create your space. A focused chapter starts here.",
    author: "StudySprint",
  },
};

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M21.35 11.1h-9.18v2.73h5.51c-.24 1.27-.96 2.34-2.05 3.06v2.54h3.31c1.94-1.78 3.06-4.4 3.06-7.52 0-.6-.05-1.19-.15-1.81z"
      />
      <path
        fill="#34A853"
        d="M12.17 22c2.77 0 5.1-.92 6.8-2.49l-3.31-2.54c-.92.62-2.1.99-3.49.99-2.68 0-4.96-1.81-5.77-4.24H2.98v2.62A10.22 10.22 0 0 0 12.17 22z"
      />
      <path
        fill="#FBBC05"
        d="M6.4 13.72a6.12 6.12 0 0 1 0-3.9V7.2H2.98a10.22 10.22 0 0 0 0 9.14l3.42-2.62z"
      />
      <path
        fill="#EA4335"
        d="M12.17 5.98c1.51 0 2.86.52 3.93 1.54l2.94-2.94C17.26 2.92 14.94 2 12.17 2A10.22 10.22 0 0 0 2.98 7.2L6.4 9.82c.81-2.43 3.09-3.84 5.77-3.84z"
      />
    </svg>
  );
}

export function AuthUI({
  mode,
  onModeChange,
  onSignIn,
  onSignUp,
  onResetPassword,
  onGoogleAuth,
  onContinueGuest,
  onBack,
  backLabel = "Back",
  brand = "StudySprint",
  loading = false,
  error = null,
  successMessage = null,
  googleAvailable = true,
  signInContent = {},
  signUpContent = {},
}: AuthUIProps) {
  const [internalMode, setInternalMode] = useState<"signin" | "signup">("signin");
  const isControlled = mode !== undefined;
  const activeMode = isControlled ? mode : internalMode;
  const isSignIn = activeMode === "signin";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [resetPending, setResetPending] = useState(false);

  const toggleForm = () => {
    setLocalError(null);
    const next = isSignIn ? "signup" : "signin";
    if (!isControlled) setInternalMode(next);
    onModeChange?.(next);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLocalError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setLocalError("Please enter a valid email address.");
      return;
    }

    if (isSignIn) {
      if (!password) {
        setLocalError("Please enter your password.");
        return;
      }
      await onSignIn?.(trimmedEmail, password);
    } else {
      const trimmedName = name.trim();
      if (trimmedName.length < 2) {
        setLocalError("Please enter your full name (at least 2 characters).");
        return;
      }
      if (password.length < 6) {
        setLocalError("Password must be at least 6 characters long.");
        return;
      }
      if (password !== confirmPassword) {
        setLocalError("Passwords do not match. Please re-enter carefully.");
        return;
      }
      await onSignUp?.(trimmedName, trimmedEmail, password);
    }
  };

  const handleForgotPassword = async () => {
    setLocalError(null);
    if (!onResetPassword) return;
    if (!email.trim()) {
      setLocalError("Enter your email address above first, then click Forgot password.");
      return;
    }
    setResetPending(true);
    try {
      await onResetPassword(email.trim());
    } finally {
      setResetPending(false);
    }
  };

  const displayError = localError || error;

  const finalSignInContent = {
    image: { ...defaultSignInContent.image, ...signInContent.image },
    quote: { ...defaultSignInContent.quote, ...signInContent.quote },
  };
  const finalSignUpContent = {
    image: { ...defaultSignUpContent.image, ...signUpContent.image },
    quote: { ...defaultSignUpContent.quote, ...signUpContent.quote },
  };

  const currentContent = isSignIn ? finalSignInContent : finalSignUpContent;

  return (
    <div className="ss-keep-light w-full min-h-screen bg-[#fbfaf7] text-[#141414] md:grid md:grid-cols-2">
      <style>{`
        input[type="password"]::-ms-reveal,
        input[type="password"]::-ms-clear {
          display: none;
        }
      `}</style>

      {/* Left Column — Editorial Form Surface */}
      <div className="flex min-h-screen flex-col justify-between px-6 py-8 sm:px-10 lg:px-14">
        <div className="flex items-center justify-between gap-4">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 rounded-full border border-[#e3e0d9] bg-white px-4 py-2 text-xs font-medium text-[#2b2a28] transition-colors hover:border-[#b9b4aa] hover:bg-[#f3f1ec] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{backLabel}</span>
            </button>
          ) : (
            <span className="text-base font-semibold tracking-tight text-[#141414]">{brand}</span>
          )}

          <span className="inline-flex items-center gap-1.5 text-sm font-semibold tracking-tight text-[#141414]">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="9.5" stroke="#141414" strokeWidth="1.5" />
              <ellipse
                cx="12"
                cy="12"
                rx="9.5"
                ry="3.8"
                stroke="#141414"
                strokeWidth="1.2"
                strokeOpacity="0.55"
                transform="rotate(-28 12 12)"
              />
              <circle cx="12" cy="12" r="2.1" fill="#141414" />
            </svg>
            <span>{brand}</span>
          </span>
        </div>

        <div className="mx-auto my-8 w-full max-w-[380px] space-y-6">
          <div className="space-y-2 text-center">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-[#7d7b76]">
              {isSignIn ? "Log In" : "Create Account"}
            </p>
            <h1
              className="text-3xl sm:text-[34px] font-medium tracking-[-0.03em] text-[#141414] leading-[1.08]"
              style={{ fontFamily: '"Newsreader", Georgia, serif' }}
            >
              {isSignIn ? "Welcome back" : "Start your sprint"}
            </h1>
            <p className="text-sm text-[#706e69]">
              {isSignIn
                ? "Sign in to access your saved study workspace."
                : "Create a free account with your email or Google."}
            </p>
          </div>

          {displayError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-[#e7c4c4] bg-[#fdf4f4] px-4 py-3 text-xs leading-relaxed text-[#7f1d1d]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#b91c1c]" />
              <span>{displayError}</span>
            </div>
          )}

          {successMessage && !displayError && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-2xl border border-[#cde3d5] bg-[#f4faf6] px-4 py-3 text-xs leading-relaxed text-[#14532d]"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803d]" />
              <span>{successMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} autoComplete="on" className="grid gap-4">
            {!isSignIn && (
              <div className="grid gap-1.5">
                <Label htmlFor="auth-name">Full Name</Label>
                <Input
                  id="auth-name"
                  name="name"
                  type="text"
                  placeholder="Aarav Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  autoComplete="name"
                  disabled={loading}
                />
              </div>
            )}

            <div className="grid gap-1.5">
              <Label htmlFor="auth-email">Email</Label>
              <Input
                id="auth-email"
                name="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                disabled={loading}
              />
            </div>

            <PasswordInput
              name="password"
              label="Password"
              placeholder={isSignIn ? "Enter your password" : "Minimum 6 characters"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete={isSignIn ? "current-password" : "new-password"}
              disabled={loading}
            />

            {!isSignIn && (
              <PasswordInput
                name="confirmPassword"
                label="Confirm Password"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                autoComplete="new-password"
                disabled={loading}
              />
            )}

            {isSignIn && onResetPassword && (
              <div className="flex justify-end -mt-1">
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  disabled={loading || resetPending}
                  className="text-xs font-medium text-[#706e69] hover:text-[#141414] transition-colors cursor-pointer disabled:opacity-50"
                >
                  {resetPending ? "Sending reset link…" : "Forgot password?"}
                </button>
              </div>
            )}

            <Button type="submit" disabled={loading} className="mt-1 w-full">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isSignIn ? "Log In" : "Create Account"}</span>
            </Button>
          </form>

          <div className="relative text-center text-xs after:absolute after:inset-0 after:top-1/2 after:z-0 after:flex after:items-center after:border-t after:border-[#e5e2dc]">
            <span className="relative z-10 bg-[#fbfaf7] px-3 font-mono text-[10px] uppercase tracking-[0.16em] text-[#8a8781]">
              Or continue with
            </span>
          </div>

          <div className="grid gap-2.5">
            {googleAvailable && (
              <Button
                variant="outline"
                type="button"
                disabled={loading}
                onClick={() => onGoogleAuth?.()}
                className="w-full"
              >
                <GoogleMark />
                <span>{isSignIn ? "Continue with Google" : "Sign up with Google"}</span>
              </Button>
            )}

            {onContinueGuest && (
              <Button
                variant="ghost"
                type="button"
                disabled={loading}
                onClick={onContinueGuest}
                className="w-full text-xs"
              >
                <UserRound className="h-3.5 w-3.5" />
                <span>Continue as Guest (Local Browser Storage)</span>
              </Button>
            )}
          </div>

          <div className="text-center text-xs text-[#706e69]">
            {isSignIn ? "New to StudySprint?" : "Already have an account?"}{" "}
            <Button
              variant="link"
              type="button"
              onClick={toggleForm}
              className="pl-1 text-xs font-semibold text-[#141414]"
            >
              {isSignIn ? "Sign up" : "Log in"}
            </Button>
          </div>
        </div>

        <p className="text-center text-[11px] text-[#8a8781]">
          Protected by Firebase Authentication · Guest data stays local in your browser.
        </p>
      </div>

      {/* Right Column — Warm Porcelain Editorial Visual Panel */}
      <div
        className="hidden md:block relative overflow-hidden bg-[#eceae4] bg-cover bg-center transition-all duration-500 ease-in-out"
        style={{ backgroundImage: `url(${currentContent.image.src})` }}
        key={currentContent.image.src}
        role="img"
        aria-label={currentContent.image.alt}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-[#141414]/65 via-[#141414]/15 to-transparent" />
        <div className="relative z-10 flex h-full flex-col justify-end p-10 lg:p-12">
          <blockquote className="max-w-md space-y-2.5 text-[#fbfaf7]">
            <p
              className="text-2xl lg:text-3xl italic font-normal leading-snug tracking-[-0.02em]"
              style={{ fontFamily: '"Newsreader", Georgia, serif' }}
            >
              “<Typewriter
                key={currentContent.quote.text}
                text={currentContent.quote.text}
                speed={42}
              />”
            </p>
            <cite className="block font-mono text-[11px] uppercase tracking-[0.18em] text-[#fbfaf7]/80 not-italic">
              — {currentContent.quote.author}
            </cite>
          </blockquote>
        </div>
      </div>
    </div>
  );
}

export { Button, Input, Label, PasswordInput };
export default AuthUI;
