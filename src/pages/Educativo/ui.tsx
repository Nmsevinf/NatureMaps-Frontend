import { ArrowLeft, BarChart3, Camera, ClipboardCheck, ClipboardList, Home, Leaf, MapPin, Settings as SettingsIcon, X, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { cn } from '../../utils/cn'

// Piezas del modo educativo: pantalla blanca con un difuminado verde arriba y módulos
// con el contorno resaltado, para que el modo se distinga del de aventura.

export const EDU_CARD = 'rounded-panel border-[1.5px] border-edu-line bg-surface shadow-edu'

export function EduCard({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn(EDU_CARD, className)}>{children}</div>
}

/** Halo animado en nuestros verdes (variante de `auth-halo`). Va detrás del contenido. */
export function EduHalo({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn('auth-halo edu-halo', className)}>
      <span className="auth-halo__blob auth-halo__blob--1" />
      <span className="auth-halo__blob auth-halo__blob--2" />
      <span className="auth-halo__blob auth-halo__blob--3" />
      <span className="auth-halo__blob auth-halo__blob--4" />
    </div>
  )
}

const STUDENT_TABS: { to: string; label: string; icon: LucideIcon; match: string[]; center?: boolean }[] = [
  { to: '/alumno/ruta', label: 'Inicio', icon: Home, match: ['/alumno/ruta'] },
  { to: '/alumno/ruta/mapa', label: 'Mapa de la ruta', icon: MapPin, match: ['/alumno/ruta/mapa', '/alumno/ruta/parada'] },
  { to: '/alumno/camara', label: 'Cámara', icon: Camera, match: ['/alumno/camara'], center: true },
  { to: '/alumno/plantas', label: 'Mis plantas', icon: Leaf, match: ['/alumno/plantas'] },
  { to: '/alumno/test', label: 'Test final', icon: ClipboardCheck, match: ['/alumno/test', '/alumno/resultado'] },
]

/** Barra inferior flotante del alumno: inicio, mapa, cámara (centro), plantas y test. */
export function StudentNav({ glass }: { glass?: boolean }) {
  const { pathname } = useLocation()
  return (
    <nav aria-label="Navegación del alumno" className={cn('mx-auto flex h-16 items-center justify-between rounded-full px-3 shadow-[0_6px_18px_rgb(31_122_77/0.28)]', glass ? 'bg-white/30 backdrop-blur-md' : 'bg-surface/95 backdrop-blur')}>
      {STUDENT_TABS.map((tab) => {
        const active = tab.match.some((path) => (path === '/alumno/ruta' ? pathname === path : pathname.startsWith(path)))
        const Icon = tab.icon
        return (
          <NavLink
            key={tab.to}
            to={tab.to}
            aria-label={tab.label}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'grid place-items-center rounded-full transition focus-visible:outline-2 focus-visible:outline-edu-green',
              tab.center ? 'size-[60px] -translate-y-1 bg-edu-green text-white shadow-[0_4px_12px_rgb(31_122_77/0.4)]' : 'size-12',
              !tab.center && (active ? 'bg-edu-mint text-edu-green' : glass ? 'text-white' : 'text-edu-deep'),
            )}
          >
            <Icon size={tab.center ? 28 : 24} aria-hidden="true" />
          </NavLink>
        )
      })}
    </nav>
  )
}

interface EduScreenProps {
  title: string
  subtitle?: string
  chip?: string
  /** `back`: flecha a la ruta o a la pantalla anterior; `close`: aspa (formularios). */
  back?: string | (() => void) | true
  close?: string
  children: ReactNode
  /** Barra fija abajo (p. ej. «Publicar test»). */
  footer?: ReactNode
  className?: string
  /** Cabecera con el halo verde animado (vista alumno). */
  halo?: boolean
  /** Barra inferior flotante del alumno. */
  nav?: boolean
}

export function EduScreen({ title, subtitle, chip = 'VISTA PROFESOR', back, close, children, footer, className, halo, nav }: EduScreenProps) {
  const navigate = useNavigate()
  const goBack = () => {
    if (typeof back === 'function') back()
    else if (typeof back === 'string') navigate(back)
    else navigate(-1)
  }
  return (
    <div className={cn('flex min-h-full flex-col bg-surface text-edu-ink', className)}>
      <header className={cn('relative overflow-hidden px-4 pt-[calc(28px+var(--app-top-inset))] pb-8', halo ? 'edu-hero' : 'bg-[linear-gradient(180deg,#bfe8cf_0%,#e6f6ec_55%,#ffffff_100%)]')}>
        {halo && <EduHalo />}
        <div className="relative flex items-center justify-between">
          {back || close ? (
            <button
              type="button"
              aria-label={close ? 'Cerrar' : 'Volver'}
              onClick={close ? () => navigate(close) : goBack}
              className="grid size-10 place-items-center rounded-full bg-surface text-edu-green shadow-[0_2px_6px_rgb(31_122_77/0.25)] focus-visible:outline-2 focus-visible:outline-edu-green"
            >
              {close ? <X size={22} aria-hidden="true" /> : <ArrowLeft size={22} aria-hidden="true" />}
            </button>
          ) : <span />}
          <span className="rounded-full bg-edu-lilac px-3 py-1.5 text-[11px] font-bold tracking-[0.06em] text-edu-lilac-ink">{chip}</span>
        </div>
        <h1 className="relative mt-3.5 font-display text-[34px] leading-[1.05] font-light text-balance break-words">{title}</h1>
        {subtitle && <p className="relative mt-1 text-small">{subtitle}</p>}
      </header>
      <div className="flex flex-1 flex-col gap-4 px-4 pb-6">{children}</div>
      {footer && (
        <div className={cn('sticky bottom-0 px-4 pt-3.5', nav ? 'bg-surface/90 pb-2 backdrop-blur' : 'bg-surface pb-5 shadow-[0_-6px_16px_rgb(31_122_77/0.2)]')}>{footer}</div>
      )}
      {nav && (
        <div className={cn('sticky bottom-0 px-4 pb-[calc(12px+env(safe-area-inset-bottom,0px))]', footer ? 'bg-surface/90 backdrop-blur' : 'pt-2')}><StudentNav /></div>
      )}
    </div>
  )
}

export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <h2 className="font-display text-[22px] leading-tight font-light">{children}</h2>
      {aside && <span className="text-caption font-normal text-edu-muted">{aside}</span>}
    </div>
  )
}

export function Kpi({ value, label, big }: { value: string; label: string; big?: boolean }) {
  return (
    <div className={cn(EDU_CARD, 'px-3 py-3.5')}>
      <div className={cn('font-display leading-none text-edu-green', big ? 'text-[32px]' : 'text-[30px]')}>{value}</div>
      <div className="mt-1.5 text-caption leading-4 font-normal text-edu-muted">{label}</div>
    </div>
  )
}

export function Segmented<T extends string>({ value, options, onChange, label, tone = 'soft' }: {
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
  label: string
  tone?: 'soft' | 'white'
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn('flex gap-1.5 rounded-full p-1', tone === 'white' ? 'bg-surface' : 'bg-edu-soft')}>
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              'flex-1 rounded-full py-2.5 text-small transition-colors focus-visible:outline-2 focus-visible:outline-edu-green',
              selected ? 'bg-edu-green font-bold text-white' : 'font-semibold text-edu-deep',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

export function EduButton({ variant = 'solid', block, className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'solid' | 'outline' | 'dashed'; block?: boolean }) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        'inline-flex h-12 items-center justify-center gap-2 rounded-full px-5 text-body font-bold transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-edu-green',
        variant === 'solid' && 'bg-edu-green text-white',
        variant === 'outline' && 'border-[1.5px] border-edu-green bg-surface text-edu-green',
        variant === 'dashed' && 'border-[1.5px] border-dashed border-edu-leaf bg-surface text-edu-green',
        block && 'w-full',
        className,
      )}
    />
  )
}

export function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-small font-semibold">{label}</label>
      {children}
    </div>
  )
}

export const INPUT_CLASS = 'h-12 w-full rounded-2xl border-[1.5px] border-edu-leaf bg-surface px-3.5 text-body text-edu-ink placeholder:text-muted-2 focus-visible:outline-2 focus-visible:outline-edu-green'

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'warn' | 'error'; children: ReactNode }) {
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'rounded-2xl px-3.5 py-3 text-small leading-[19px]',
        tone === 'info' && 'bg-edu-soft text-edu-deep',
        tone === 'warn' && 'bg-edu-amber text-edu-amber-ink',
        tone === 'error' && 'bg-edu-rose text-edu-rose-ink',
      )}
    >
      {children}
    </p>
  )
}

export function Loading({ text = 'Cargando…' }: { text?: string }) {
  return <p role="status" className="py-10 text-center text-small text-edu-muted">{text}</p>
}

// --- Barra inferior del profesor ---------------------------------------------------------

const NAV: { to: string; label: string; icon: LucideIcon; end?: boolean }[] = [
  { to: '/profesor', label: 'Clases', icon: Home, end: true },
  { to: '/profesor/resultados', label: 'Resultados', icon: BarChart3 },
  { to: '/profesor/tests', label: 'Tests', icon: ClipboardList },
  { to: '/ajustes', label: 'Ajustes', icon: SettingsIcon },
]

/** Pantallas a pantalla completa, sin la barra de abajo (formularios y configuración del test). */
function hidesNav(pathname: string): boolean {
  return /\/nueva$/.test(pathname) || /\/test(\/|$)/.test(pathname)
}

export function TeacherNav() {
  return (
    <nav
      aria-label="Navegación del profesor"
      className="absolute inset-x-4 bottom-4 z-10 flex h-16 items-center justify-around rounded-full bg-white/80 shadow-[0_6px_14px_rgb(31_122_77/0.2),0_0_0_1.5px_#8fd0a8] backdrop-blur-md"
    >
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          aria-label={label}
          className={({ isActive }) =>
            cn(
              'grid size-12 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-edu-green',
              isActive ? 'bg-edu-green text-white' : 'text-edu-green',
            )
          }
        >
          <Icon size={24} strokeWidth={2} aria-hidden="true" />
        </NavLink>
      ))}
    </nav>
  )
}

/** Marco de las pantallas del profesor: contenido que se desplaza + barra inferior. */
export function TeacherLayout() {
  const { pathname } = useLocation()
  const nav = !hidesNav(pathname)
  return (
    <div className="relative min-h-0 flex-1">
      <main className="absolute inset-0 overflow-y-auto overscroll-contain bg-surface">
        <Outlet />
        {nav && <div aria-hidden="true" className="h-28 shrink-0" />}
      </main>
      {nav && <TeacherNav />}
    </div>
  )
}
