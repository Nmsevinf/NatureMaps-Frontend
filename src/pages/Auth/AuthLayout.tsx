import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import logo from '../../assets/logo-naturemaps.svg'
import { useApp } from '../../context/useApp'

/**
 * Fondo de las pantallas de acceso, con el estilo del Figma de alta fidelidad (INICIO y
 * MODE SELECTION): degradado turquesa con texto blanco. En Figma el fondo es un shader
 * animado (WebGPU); aquí se usa el mismo degradado de tres paradas en CSS, que funciona
 * en cualquier móvil.
 */
export function AuthBackground({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-full flex-col overflow-hidden bg-[linear-gradient(165deg,#5adbca_0%,#29a5aa_38%,#0b787c_100%)] text-white">
      {/* Manchas suaves del degradado animado del diseño. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_40%_at_20%_30%,rgb(255_255_255/0.14),transparent_70%),radial-gradient(55%_35%_at_85%_70%,rgb(8_80_84/0.35),transparent_70%)]"
      />
      <div className="relative flex flex-1 flex-col px-6 pt-[calc(28px+var(--app-top-inset)+env(safe-area-inset-top))] pb-[calc(32px+env(safe-area-inset-bottom))]">
        {children}
      </div>
    </div>
  )
}

export function AuthLogo({ size = 'md' }: { size?: 'md' | 'sm' }) {
  const width = size === 'md' ? 56 : 40
  return <img src={logo} alt="NatureMaps" width={width} height={Math.round((width * 32) / 56)} />
}

export function AuthHeading({ title, subtitle, size = 'md' }: { title: string; subtitle?: string; size?: 'lg' | 'md' }) {
  return (
    <div className="flex flex-col gap-2">
      <h1 className={size === 'lg' ? 'font-display text-[40px] leading-[1.05] font-light text-balance' : 'font-display text-[34px] leading-[1.1] font-light text-balance'}>
        {title}
      </h1>
      {subtitle && <p className="text-[17px] leading-snug text-white/90 text-pretty">{subtitle}</p>}
    </div>
  )
}

export interface AuthLayoutProps {
  title: string
  subtitle?: string
  /** Muestra la flecha de volver. */
  onBack?: () => void
  children: ReactNode
}

/** Formularios de acceso: logo arriba, titular y controles en píldora abajo. */
export function AuthLayout({ title, subtitle, onBack, children }: AuthLayoutProps) {
  const { t } = useApp()
  return (
    <AuthBackground>
      <div className="relative flex h-12 items-center justify-center">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label={t('common.back')}
            className="absolute left-0 grid size-12 place-items-center rounded-full bg-white/10 shadow-[inset_0_4px_4px_rgb(255_255_255/0.1)] transition hover:bg-white/20 active:scale-95"
          >
            <ArrowLeft size={20} aria-hidden="true" />
          </button>
        )}
        <AuthLogo />
      </div>
      <div className="mt-auto pt-10">
        <AuthHeading title={title} subtitle={subtitle} />
      </div>
      <div className="mt-8 flex flex-col gap-4">{children}</div>
    </AuthBackground>
  )
}
