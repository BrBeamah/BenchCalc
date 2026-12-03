import {
  ArrowDownToLine,
  ArrowUpDown,
  Box,
  Cable,
  Circle,
  CircleDot,
  Crosshair,
  Cylinder,
  Disc,
  Flame,
  Gauge,
  Grid3X3,
  Hexagon,
  Layers,
  Maximize2,
  MoveHorizontal,
  Ruler,
  Settings,
  ShieldCheck,
  Square,
  Target,
  Thermometer,
  Timer,
  Triangle,
  Waves,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react'
import type { ToolIconId } from '../tools/registry'

interface ToolIconProps {
  iconId: ToolIconId
  size?: number
}

export function ToolIcon({ iconId, size = 16 }: ToolIconProps) {
  switch (iconId) {
    case 'gauge':
      return <Gauge size={size} />
    case 'waves':
      return <Waves size={size} />
    case 'wind':
      return <Wind size={size} />
    case 'ruler':
      return <Ruler size={size} />
    case 'square':
      return <Square size={size} />
    case 'box':
      return <Box size={size} />
    case 'thermometer':
      return <Thermometer size={size} />
    case 'flame':
      return <Flame size={size} />
    case 'force':
      return <ArrowDownToLine size={size} />
    case 'wrench':
      return <Wrench size={size} />
    case 'disc':
      return <Disc size={size} />
    case 'timer':
      return <Timer size={size} />
    case 'expand':
      return <Maximize2 size={size} />
    case 'zap':
      return <Zap size={size} />
    case 'oring':
      return <CircleDot size={size} />
    case 'cylinder':
      return <Cylinder size={size} />
    case 'shield':
      return <ShieldCheck size={size} />
    case 'layers':
      return <Layers size={size} />
    case 'crosshair':
      return <Crosshair size={size} />
    case 'hexagon':
      return <Hexagon size={size} />
    case 'cable':
      return <Cable size={size} />
    case 'triangle':
      return <Triangle size={size} />
    case 'circle':
      return <Circle size={size} />
    case 'settings':
      return <Settings size={size} />
    case 'grid':
      return <Grid3X3 size={size} />
    case 'target':
      return <Target size={size} />
    case 'slot':
      return <MoveHorizontal size={size} />
    case 'buoyancy':
      return <ArrowUpDown size={size} />
  }
}
