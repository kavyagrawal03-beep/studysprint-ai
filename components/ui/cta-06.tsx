import React, { Component, useEffect, useState } from 'react';
import { NeuroNoise } from '@paper-design/shaders-react';
import { useReducedMotion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { Button } from './button';
import { ThemeMode } from '@/src/types/studysprint';

export interface CTA06Props {
  theme?: ThemeMode;
  onStartStudying: () => void;
  onExploreAI: () => void;
  className?: string;
}

class ShaderErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

const StaticNeuralFallback: React.FC = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 overflow-hidden bg-[#080808]"
  >
    <div
      className="absolute inset-0 opacity-75"
      style={{
        backgroundImage:
          'radial-gradient(circle at 76% 32%, rgba(255,255,255,0.22) 0%, rgba(160,170,192,0.1) 26%, transparent 56%), radial-gradient(circle at 60% 78%, rgba(226,232,240,0.14) 0%, transparent 48%)',
      }}
    />
    <svg
      viewBox="0 0 1200 420"
      preserveAspectRatio="none"
      className="absolute inset-0 h-full w-full opacity-35"
    >
      <path
        d="M-40 310 C 180 180, 420 380, 660 210 C 860 70, 1020 260, 1240 120"
        fill="none"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth="1.5"
      />
      <path
        d="M-20 140 C 240 290, 480 60, 740 240 C 940 370, 1080 130, 1240 230"
        fill="none"
        stroke="rgba(203,213,225,0.38)"
        strokeWidth="1.2"
      />
      <path
        d="M120 420 C 320 230, 560 320, 820 140 C 980 30, 1100 180, 1240 60"
        fill="none"
        stroke="rgba(248,250,252,0.25)"
        strokeWidth="1"
      />
    </svg>
  </div>
);

export const CTA06: React.FC<CTA06Props> = ({
  theme = 'light',
  onStartStudying,
  onExploreAI,
  className = '',
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [webglReady, setWebglReady] = useState(false);

  useEffect(() => {
    setWebglReady(detectWebGLSupport());
  }, []);

  // Subtle monochrome silver/white palette tuned cleanly to the active theme
  const shaderColors =
    theme === 'amoled'
      ? {
          colorFront: '#FFFFFF',
          colorMid: '#8A91A6',
          colorBack: '#040404',
          brightness: 0.16,
          contrast: 0.36,
        }
      : theme === 'dark'
      ? {
          colorFront: '#FFFFFF',
          colorMid: '#949DB5',
          colorBack: '#080808',
          brightness: 0.18,
          contrast: 0.35,
        }
      : {
          colorFront: '#F8FAFC',
          colorMid: '#94A3B8',
          colorBack: '#080808',
          brightness: 0.17,
          contrast: 0.35,
        };

  return (
    <section
      aria-label="StudySprint Action Callout"
      className={`w-full overflow-hidden rounded-3xl bg-[#080808] p-2 sm:p-3 border border-white/10 shadow-[0_24px_64px_rgba(0,0,0,0.28)] ${className}`}
    >
      <div className="relative overflow-hidden rounded-[20px] border border-white/12 bg-[#080808]">
        {/* Background Layer: Live NeuroNoise Shader with Graceful Fallback */}
        {webglReady ? (
          <ShaderErrorBoundary fallback={<StaticNeuralFallback />}>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden"
            >
              <NeuroNoise
                width="100%"
                height="100%"
                fit="cover"
                scale={1.15}
                speed={prefersReducedMotion ? 0 : 0.42}
                brightness={shaderColors.brightness}
                contrast={shaderColors.contrast}
                colorFront={shaderColors.colorFront}
                colorMid={shaderColors.colorMid}
                colorBack={shaderColors.colorBack}
                maxPixelCount={1920 * 1080}
              />
            </div>
          </ShaderErrorBoundary>
        ) : (
          <StaticNeuralFallback />
        )}

        {/* Scrim for guaranteed high foreground text contrast */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#080808]/92 via-[#080808]/68 to-[#080808]/25"
        />

        {/* Foreground Content */}
        <div className="relative z-10 flex flex-col items-start justify-between gap-8 px-6 py-10 sm:px-10 sm:py-14 lg:px-14 lg:py-16">
          <div className="max-w-2xl space-y-4">
            <h2 className="font-display text-2xl font-medium tracking-[-0.025em] text-white sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
              Your next breakthrough starts here.
            </h2>
            <p className="max-w-xl text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
              Study smarter, strengthen your weakest subjects, and turn your learning goals into real progress with StudySprint AI.
            </p>
          </div>

          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
            <Button
              variant="default"
              size="lg"
              onClick={onStartStudying}
              className="w-full sm:w-auto rounded-xl bg-[#F4F5FF] px-6 font-semibold text-[#080808] hover:bg-white hover:-translate-y-0.5"
            >
              <span>Start Studying</span>
              <ArrowUpRight className="h-4 w-4 shrink-0" />
            </Button>

            <Button
              variant="outline"
              size="lg"
              onClick={onExploreAI}
              className="w-full sm:w-auto rounded-xl border-white/20 bg-black/55 px-6 font-medium text-white backdrop-blur-xs hover:bg-white/10 hover:border-white/35"
            >
              <span>Explore AI Features</span>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CTA06;
