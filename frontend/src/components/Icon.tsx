import {
  Box,
  CalendarDays,
  Check,
  LogIn,
  LogOut,
  Pencil,
  Plus,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  Trash2,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'

export type IconName =
  | 'box'
  | 'calendar'
  | 'check'
  | 'edit'
  | 'login'
  | 'logout'
  | 'plus'
  | 'receipt'
  | 'shield'
  | 'spark'
  | 'trash'
  | 'users'

const icons: Record<IconName, LucideIcon> = {
  box: Box,
  calendar: CalendarDays,
  check: Check,
  edit: Pencil,
  login: LogIn,
  logout: LogOut,
  plus: Plus,
  receipt: ReceiptText,
  shield: ShieldCheck,
  spark: Sparkles,
  trash: Trash2,
  users: UsersRound,
}

export function Icon({ name, size = 18, strokeWidth = 1.8 }: {
  name: IconName
  size?: number
  strokeWidth?: number
}) {
  const IconComponent = icons[name]
  return <IconComponent aria-hidden="true" size={size} strokeWidth={strokeWidth} focusable="false" />
}
