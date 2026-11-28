import {
  Box,
  DoorOpen,
  Droplet,
  Fan,
  Flame,
  Gauge,
  HardHat,
  PaintRoller,
  PipetteIcon,
  Ruler,
  Wrench,
  Zap,
} from 'lucide-react'
import { cn } from '@/lib/utils'

/** نگاشت نام آیکون در دیتابیس → کامپوننت lucide */
const MAP = {
  droplet: Droplet,
  zap: Zap,
  fan: Fan,
  flame: Flame,
  'hard-hat': HardHat,
  'door-open': DoorOpen,
  wrench: Wrench,
  gauge: Gauge,
  box: Box,
  pipe: PipetteIcon,
  ruler: Ruler,
  paint: PaintRoller,
}

export function DomainIcon({ name, className }) {
  const Comp = MAP[name] ?? Wrench
  return <Comp className={cn('size-5', className)} />
}

/** آیکون داخل قاب نئونی — برای کارت دسته‌بندی‌ها */
export function IconTile({ name, color = '#22e1ff', size = 'md', className }) {
  const dims = { sm: 'size-9 rounded-lg', md: 'size-12 rounded-xl', lg: 'size-16 rounded-2xl' }[size]
  const icon = { sm: 'size-4', md: 'size-5.5', lg: 'size-7' }[size]
  return (
    <span
      className={cn('grid shrink-0 place-items-center border transition-all duration-300', dims, className)}
      style={{
        color,
        borderColor: `${color}44`,
        background: `linear-gradient(140deg, ${color}1f, ${color}08)`,
        boxShadow: `0 0 22px -10px ${color}`,
      }}
    >
      <DomainIcon name={name} className={icon} />
    </span>
  )
}
