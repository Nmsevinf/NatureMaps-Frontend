import { useState } from 'react'
import { DEMO_OPTIONS, readDemo, saveDemo, type DemoChoice } from './demoMode'
import { Segmented } from './ui'

/** Selector del modo demo: «Real» usa GPS y Pl@ntNet; «Demo» camina con pasos virtuales y da la foto por buena. */
export function DemoSwitch({ onChange }: { onChange?: (choice: DemoChoice) => void }) {
  const [choice, setChoice] = useState<DemoChoice>(readDemo)
  return (
    <div className="flex flex-col gap-1.5">
      <Segmented
        label="Modo demo"
        value={choice}
        options={DEMO_OPTIONS}
        onChange={(value) => { setChoice(value); saveDemo(value); onChange?.(value) }}
      />
      {choice !== 'off' && <p className="text-caption text-edu-muted">Modo demo: caminas con pasos virtuales. La cámara y la identificación de plantas son reales; al llegar a una parada, la foto cuenta como válida.</p>}
    </div>
  )
}
