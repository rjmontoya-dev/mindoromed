"use client";

// Icons for the public site: Lucide (https://lucide.dev, ISC licence), used by the short names below.
// To add one: import it from lucide-react and give it a name in ICONS.
// This is a client file so a server page sends only the icon's name, not its drawing, for each use.

import {
  Activity,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Award,
  Baby,
  Bed,
  Bell,
  Bone,
  Book,
  Box,
  Brain,
  Briefcase,
  Building2,
  CalendarDays,
  Car,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Clock,
  Copy,
  CreditCard,
  Cross,
  Dot,
  Droplet,
  ExternalLink,
  Eye,
  FlaskConical,
  Flower,
  Funnel,
  Globe,
  Heart,
  HeartPulse,
  Hourglass,
  House,
  Info,
  Layers,
  LayoutGrid,
  List,
  Mail,
  MapIcon,
  MapPin,
  Menu,
  MessageSquareText,
  Microscope,
  Minus,
  Percent,
  Phone,
  Pill,
  Plus,
  Quote,
  ReceiptText,
  Route,
  ScanLine,
  Search,
  Send,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Siren,
  Slice,
  Sparkle,
  Sparkles,
  Star,
  Stethoscope,
  Sun,
  Thermometer,
  TriangleAlert,
  Upload,
  UserCheck,
  Users,
  Wallet,
  X,
  createLucideIcon,
  type LucideIcon,
} from "lucide-react";

// Not in Lucide (it has no brand logos and no lungs): drawn in the same 24×24 line style.
const Facebook = createLucideIcon("facebook", [["path", { d: "M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z", key: "f" }]]);
const Lungs = createLucideIcon("lungs", [["path", { d: "M6.1 9.5A13.6 13.6 0 0 0 3 18v1a2 2 0 0 0 2 2h1a3 3 0 0 0 3-3V9.5a2.5 2.5 0 0 0-2.9-.5z M17.9 9.5A13.6 13.6 0 0 1 21 18v1a2 2 0 0 1-2 2h-1a3 3 0 0 1-3-3V9.5a2.5 2.5 0 0 1 2.9-.5z M12 3v8 M9 12l3-1 3 1", key: "l" }]]);

const ICONS = {
  siren: Siren,
  "heart-pulse": HeartPulse,
  baby: Baby,
  flower: Flower,
  scalpel: Slice,
  microscope: Microscope,
  flask: FlaskConical,
  scan: ScanLine,
  stethoscope: Stethoscope,
  bed: Bed,
  card: CreditCard,
  clipboard: ClipboardList,
  bag: ShoppingBag,
  receipt: ReceiptText,
  clock: Clock,
  badge: Award,
  phone: Phone,
  pin: MapPin,
  mail: Mail,
  arrow: ArrowRight,
  chevron: ChevronRight,
  down: ChevronDown,
  menu: Menu,
  x: X,
  shield: ShieldCheck,
  users: Users,
  check: Check,
  star: Star,
  chat: MessageSquareText,
  send: Send,
  calendar: CalendarDays,
  briefcase: Briefcase,
  sparkle: Sparkle,
  search: Search,
  globe: Globe,
  quote: Quote,
  alert: TriangleAlert,
  info: Info,
  heart: Heart,
  upload: Upload,
  car: Car,
  wallet: Wallet,
  percent: Percent,
  cross: Cross,
  "arrow-up-right": ArrowUpRight,
  "arrow-left": ArrowLeft,
  "arrow-up": ArrowUp,
  up: ChevronUp,
  external: ExternalLink,
  map: MapIcon,
  route: Route,
  building: Building2,
  sun: Sun,
  pill: Pill,
  droplet: Droplet,
  brain: Brain,
  bone: Bone,
  eye: Eye,
  filter: Funnel,
  grid: LayoutGrid,
  list: List,
  share: Share2,
  copy: Copy,
  home: House,
  hourglass: Hourglass,
  "user-check": UserCheck,
  sparkles: Sparkles,
  layers: Layers,
  book: Book,
  bell: Bell,
  thermometer: Thermometer,
  activity: Activity,
  plus: Plus,
  minus: Minus,
  dot: Dot,
  cube: Box,
  facebook: Facebook,
  lungs: Lungs,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

/** `name` is any string because departments, services and packages store their icon name; an unknown one shows "info". */
export function Icon({ name, size = 20, className, strokeWidth = 1.8 }: { name: string; size?: number; className?: string; strokeWidth?: number }) {
  const Glyph: LucideIcon = Object.hasOwn(ICONS, name) ? ICONS[name as IconName] : Info;
  return <Glyph size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" focusable="false" />;
}

export type IconTone = "teal" | "solid" | "er" | "amber" | "gold" | "ok" | "dark";
export type IconTileSize = "sm" | "md" | "lg" | "xl";

const TILE_ICON: Record<IconTileSize, number> = { sm: 20, md: 24, lg: 26, xl: 32 };

/**
 * Rounded-square icon tile (`.icon-tile` in globals.css). Always aria-hidden: the meaning is in the
 * text next to it. sm 40px, md 48px, lg 56px, xl 72px. Tones: teal (mist + blue, default; fills
 * action-blue when its `.group` card is hovered or focused), solid, er, amber, ok, dark (on navy).
 */
export function IconTile({ name, size = "md", tone = "teal", className = "" }: { name: string; size?: IconTileSize; tone?: IconTone; className?: string }) {
  return (
    <span aria-hidden="true" data-size={size} data-tone={tone} className={`icon-tile ${className}`}>
      <Icon name={name} size={TILE_ICON[size]} strokeWidth={size === "xl" ? 1.6 : 1.8} />
    </span>
  );
}
