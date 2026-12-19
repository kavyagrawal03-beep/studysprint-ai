import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type Dispatch,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
  type SetStateAction,
} from "react";
import {
  AnimatePresence,
  MotionConfig,
  animate,
  motion,
  useAnimate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  type Variants,
} from "framer-motion";
import {
  ArrowUpRight,
  Bell,
  Check,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChartNoAxesColumn,
  Clock,
  Ellipsis,
  Flag,
  LayoutDashboard,
  LifeBuoy,
  Lock,
  MessageSquare,
  Moon,
  Palette,
  Pause,
  Play,
  Plus,
  Search,
  Settings,
  Square,
  SquareCheckBig,
  Sun,
  UserPlus,
  UserRound,
  Users,
  Video,
  X,
  type LucideIcon,
} from "lucide-react";

/* ------------------------------------------------------------------ types */

type FullView = "analytics" | "team" | "help";
type View = "dashboard" | "tasks" | "calendar" | "settings" | FullView;
type Theme = "light" | "dark";
type Status = "todo" | "progress" | "review" | "done";
type Tag = "Design" | "Backend" | "Frontend" | "QA" | "Marketing";
type Pri = "high" | "med" | "low";
type Kind = "meeting" | "team" | "review" | "deadline" | "social";
type TaskFilter = "all" | "mine" | "high" | "week";
type DialogKind = "project" | "member" | "task";
type Pico = "api" | "flow" | "dash" | "speed" | "qa" | "new";

interface Person {
  id: string;
  name: string;
  tint: string;
}

interface Task {
  id: string;
  title: string;
  tag: Tag;
  pri: Pri;
  status: Status;
  due: number;
  who: string[];
  prog: number;
  notes: number;
}

interface Project {
  id: string;
  name: string;
  due: number;
  pico: Pico;
}

interface Member {
  id: string;
  name: string;
  tint: string;
  task: string;
  state: "done" | "prog" | "pend";
}

interface CalEvent {
  d: number;
  from: string;
  to: string;
  title: string;
  kind: Kind;
  who: string[];
}

interface Notice {
  id: string;
  who: string;
  verb: string;
  what: string;
  tail: string;
  ago: string;
  unread: boolean;
  view: View;
}

export interface FernlyDashboardProps {
  /** Starting monochrome accent. Defaults to crisp pure white on black. */
  accent?: string;
  /** Workspace name in the sidebar. */
  workspaceName?: string;
  /** Signed-in user, shown in the top bar. */
  userName?: string;
  /** Starting theme. Defaults to inverted dark monochrome. */
  theme?: Theme;
  className?: string;
}

/* ------------------------------------------------------------------- data */

const ME = "tm";

const PEOPLE: Person[] = [
  { id: "tm", name: "Noah Castell", tint: "#e4e4e7" },
  { id: "ad", name: "Priya Raman", tint: "#d4d4d8" },
  { id: "ea", name: "Mateo Silva", tint: "#a1a1aa" },
  { id: "io", name: "Hana Kobayashi", tint: "#f4f4f5" },
  { id: "do", name: "Owen Mercer", tint: "#c4c4c9" },
  { id: "ss", name: "Sofia Sato", tint: "#d9dadd" },
  { id: "mk", name: "Maya Kovac", tint: "#b4b8bd" },
  { id: "lr", name: "Liam Reyes", tint: "#e5e5e5" },
  { id: "nb", name: "Nadia Bello", tint: "#cbd0d6" },
];

const SEED_TASKS: Task[] = [
  { id: "t1", title: "Design login & sign-up screens", tag: "Design", pri: "high", status: "progress", due: 2, who: ["ad", "mk"], prog: 0.6, notes: 4 },
  { id: "t2", title: "Passkey sign-in", tag: "Backend", pri: "high", status: "progress", due: 3, who: ["ea", "tm"], prog: 0.45, notes: 7 },
  { id: "t3", title: "Saved filters for projects", tag: "Frontend", pri: "med", status: "todo", due: 6, who: ["io"], prog: 0, notes: 2 },
  { id: "t4", title: "Marketing site refresh", tag: "Frontend", pri: "med", status: "progress", due: 4, who: ["do", "io"], prog: 0.7, notes: 3 },
  { id: "t5", title: "Write API endpoint docs", tag: "Backend", pri: "low", status: "todo", due: 9, who: ["ea"], prog: 0, notes: 1 },
  { id: "t6", title: "Safari & Firefox regression pass", tag: "QA", pri: "med", status: "review", due: 1, who: ["ss"], prog: 0.9, notes: 5 },
  { id: "t7", title: "Onboarding email sequence", tag: "Marketing", pri: "low", status: "todo", due: 12, who: ["lr", "nb"], prog: 0, notes: 0 },
  { id: "t8", title: "Monorepo cleanup", tag: "Backend", pri: "low", status: "done", due: -2, who: ["ad"], prog: 1, notes: 2 },
  { id: "t9", title: "Brand illustration set", tag: "Design", pri: "med", status: "review", due: 2, who: ["mk", "tm"], prog: 0.85, notes: 6 },
  { id: "t10", title: "Cut LCP under 2 seconds", tag: "Frontend", pri: "high", status: "todo", due: 5, who: ["do"], prog: 0, notes: 3 },
  { id: "t11", title: "Q4 launch announcement", tag: "Marketing", pri: "med", status: "progress", due: 8, who: ["nb"], prog: 0.3, notes: 1 },
  { id: "t12", title: "Dashboard analytics widgets", tag: "Frontend", pri: "high", status: "done", due: -1, who: ["io", "ad"], prog: 1, notes: 9 },
  { id: "t13", title: "Kickoff with Halcyon Labs", tag: "Marketing", pri: "med", status: "done", due: -3, who: ["tm", "lr"], prog: 1, notes: 4 },
];

const SEED_PROJECTS: Project[] = [
  { id: "p1", name: "Payments API v2", due: 8, pico: "api" },
  { id: "p2", name: "Mobile Onboarding", due: 12, pico: "flow" },
  { id: "p3", name: "Design System Audit", due: 15, pico: "dash" },
  { id: "p4", name: "Search Revamp", due: 20, pico: "speed" },
  { id: "p5", name: "Q4 Launch Site", due: 22, pico: "qa" },
];

const SEED_TEAM: Member[] = [
  { id: "m1", name: "Priya Raman", tint: "#f4f4f5", task: "Design System Tokens", state: "done" },
  { id: "m2", name: "Mateo Silva", tint: "#d4d4d8", task: "Passkey Sign-in", state: "prog" },
  { id: "m3", name: "Hana Kobayashi", tint: "#a1a1aa", task: "Saved Filters for Projects", state: "pend" },
  { id: "m4", name: "Owen Mercer", tint: "#e4e4e7", task: "Marketing Site Refresh", state: "prog" },
];

const EVENTS: CalEvent[] = [
  { d: 0, from: "10:00", to: "10:30", title: "Daily stand-up", kind: "team", who: ["ea", "io", "do"] },
  { d: 0, from: "14:00", to: "16:00", title: "Check-in with Halcyon Labs", kind: "meeting", who: ["tm", "lr"] },
  { d: 1, from: "11:00", to: "12:00", title: "Design review: auth flow", kind: "review", who: ["ad", "mk", "tm"] },
  { d: 1, from: "17:00", to: "17:30", title: "Regression sign-off", kind: "deadline", who: ["ss"] },
  { d: 2, from: "09:30", to: "10:30", title: "Sprint planning", kind: "team", who: ["tm", "ea", "do", "io"] },
  { d: 3, from: "15:00", to: "16:00", title: "Passkey demo", kind: "review", who: ["ea", "tm"] },
  { d: 5, from: "13:00", to: "14:00", title: "Lunch & learn: Web Vitals", kind: "social", who: ["do", "io", "ss"] },
  { d: 6, from: "10:00", to: "11:00", title: "Search feature handoff", kind: "review", who: ["io", "ad"] },
  { d: 8, from: "16:00", to: "17:00", title: "Launch announcement due", kind: "deadline", who: ["nb", "lr"] },
  { d: 9, from: "11:00", to: "12:00", title: "Investor update", kind: "meeting", who: ["tm"] },
  { d: 12, from: "14:00", to: "15:00", title: "Retro + team lunch", kind: "social", who: ["tm", "ad", "ea", "io", "do"] },
];

const NOTICES: Notice[] = [
  { id: "n1", who: "ea", verb: "moved", what: "Passkey sign-in", tail: "to In progress", ago: "5m", unread: true, view: "tasks" },
  { id: "n2", who: "ss", verb: "commented on", what: "Safari & Firefox regression pass", tail: "", ago: "32m", unread: true, view: "tasks" },
  { id: "n3", who: "ad", verb: "booked", what: "Design review: auth flow", tail: "for tomorrow", ago: "1h", unread: true, view: "calendar" },
];

const STATUSES: { id: Status; label: string; dot: string }[] = [
  { id: "todo", label: "To do", dot: "var(--fy-hatch)" },
  { id: "progress", label: "In progress", dot: "var(--fy-400)" },
  { id: "review", label: "In review", dot: "var(--fy-mid)" },
  { id: "done", label: "Done", dot: "var(--fy-700)" },
];

const KINDS: Record<Kind, string> = { meeting: "Meeting", team: "Team", review: "Review", deadline: "Deadline", social: "Social" };
const PRI_LABEL: Record<Pri, string> = { high: "High", med: "Medium", low: "Low" };
const TAGS: Tag[] = ["Design", "Backend", "Frontend", "QA", "Marketing"];
const TINTS = ["#f4f4f5", "#d4d4d8", "#a1a1aa", "#e4e4e7", "#bfc2c5", "#8a8f98"];

const BARS: { d: string; full: string; v: number; kind: "plan" | "mid" | "light" | "dark" }[] = [
  { d: "S", full: "Sunday", v: 60, kind: "plan" },
  { d: "M", full: "Monday", v: 86, kind: "mid" },
  { d: "T", full: "Tuesday", v: 74, kind: "light" },
  { d: "W", full: "Wednesday", v: 96, kind: "dark" },
  { d: "T", full: "Thursday", v: 95, kind: "plan" },
  { d: "F", full: "Friday", v: 70, kind: "plan" },
  { d: "S", full: "Saturday", v: 85, kind: "plan" },
];

interface NavItem {
  id: View;
  label: string;
  icon: LucideIcon;
  full?: boolean;
}

const NAV_GROUPS: { id: string; label: string; items: NavItem[] }[] = [
  {
    id: "menu",
    label: "Menu",
    items: [
      { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
      { id: "tasks", label: "Tasks", icon: SquareCheckBig },
      { id: "calendar", label: "Calendar", icon: CalendarDays },
      { id: "analytics", label: "Analytics", icon: ChartNoAxesColumn, full: true },
      { id: "team", label: "Team", icon: Users, full: true },
    ],
  },
  {
    id: "general",
    label: "General",
    items: [
      { id: "settings", label: "Settings", icon: Settings },
      { id: "help", label: "Help", icon: LifeBuoy, full: true },
    ],
  },
];
const NAV: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

const FULL: Record<FullView, { title: string; sub: string; points: string[] }> = {
  analytics: {
    title: "Analytics",
    sub: "How the workspace is progressing, and where time goes.",
    points: [
      "KPI cards with sparklines: completed items, hours tracked, on-time pace",
      "Throughput chart against the previous period across 7D, 30D, and 90D ranges",
      "Distribution donut and activity heatmap",
      "Top contributors list and CSV export",
    ],
  },
  team: {
    title: "Team",
    sub: "Everyone on the workspace, active load, and availability.",
    points: [
      "Member cards with role, focus, and workload progress",
      "Department filters and live presence",
      "Slide-over profile details",
      "Invite member modal",
    ],
  },
  help: {
    title: "Help center",
    sub: "Answers, shortcuts, and direct support.",
    points: [
      "Searchable topic FAQ",
      "Keyboard shortcuts reference",
      "Support contact panel",
    ],
  },
};

/* ----------------------------------------------------------------- helpers */

const E_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
const E_P4: [number, number, number, number] = [0.16, 1, 0.3, 1];
const E_IN: [number, number, number, number] = [0.4, 0, 1, 1];
const E_INOUT: [number, number, number, number] = [0.65, 0, 0.35, 1];

const noon = () => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  return d;
};
const dayOffset = (base: Date, n: number) => {
  const d = new Date(base);
  d.setDate(d.getDate() + n);
  return d;
};
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parseIso = (k: string) => new Date(`${k}T12:00:00`);
const daysBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 86400000);
const fmtLong = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
const fmtShort = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const fmtMonth = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
const fmtDow = new Intl.DateTimeFormat("en-US", { weekday: "long" });
const fmtDowShort = new Intl.DateTimeFormat("en-US", { weekday: "short" });
const fmtDayLong = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric" });
const fmtFull = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
const fmtMon = new Intl.DateTimeFormat("en-US", { month: "short" });
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
const hms = (s: number) => [s / 3600, (s % 3600) / 60, s % 60].map((v) => String(Math.floor(v)).padStart(2, "0")).join(":");
const ms = (s: number) => [s / 60, s % 60].map((v) => String(Math.floor(v)).padStart(2, "0")).join(":");
const ampm = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
};
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "") || "studysprint";

function dueLabel(t: Task, today: Date) {
  const n = t.due;
  if (t.status === "done") return { text: fmtShort.format(dayOffset(today, n)), late: false };
  if (n < 0) return { text: `${-n}d late`, late: true };
  if (n === 0) return { text: "Today", late: true };
  if (n === 1) return { text: "Tomorrow", late: false };
  return { text: `In ${n} days`, late: false };
}

function moveTask(list: Task[], id: string, status: Status, before: string | null) {
  const t = list.find((x) => x.id === id);
  if (!t) return list;
  const rest = list.filter((x) => x.id !== id);
  const moved = { ...t, status };
  const at = before ? rest.findIndex((x) => x.id === before) : -1;
  if (at < 0) return [...rest, moved];
  return [...rest.slice(0, at), moved, ...rest.slice(at)];
}

/* ------------------------------------------------------------------ styles
   INVERTED MONOCHROME: Green -> Pure White (#FFFFFF) | White -> Pure Black (#000000)
*/

const STYLE = `
.fy-root{
  --fy-700:var(--fy-a,#ffffff);
  --fy-800:#e4e4e7;
  --fy-950:#050505;
  --fy-600:#f4f4f5;
  --fy-400:#a1a1aa;
  --fy-mid:#71717a;
  --fy-100:rgba(255,255,255,0.08);
  --background:#000000;
  --muted:#0b0b0c;
  --card:#121214;
  --card-foreground:#ffffff;
  --foreground:#ffffff;
  --muted-foreground:#9a9da2;
  --border:rgba(255,255,255,0.10);
  --ring:var(--fy-700);
  --fy-faint:#7d8086;
  --fy-hatch:rgba(255,255,255,0.28);
  --fy-text:#ffffff;
  --fy-mark:var(--fy-700);
  --fy-strong:#71717a;
  --fy-line:rgba(255,255,255,0.24);
  --fy-soft:rgba(255,255,255,0.08);
  --fy-mark-bg:rgba(255,255,255,0.22);
  --fy-on-accent:#050505;
  --fy-amber:#d4d4d8;
  --fy-amber-bg:rgba(255,255,255,0.08);
  --fy-rose:#a1a1aa;
  --fy-rose-bg:rgba(255,255,255,0.06);
  --fy-shadow:0 1px 2px rgba(0,0,0,0.45),0 14px 32px -18px rgba(0,0,0,0.85);
  --fy-pop:0 0 0 1px var(--border),0 24px 60px -20px rgba(0,0,0,0.9);
  --fy-deep:#070708;
  --fy-swirl:rgba(255,255,255,0.11);
  font-family:"Plus Jakarta Sans","Inter",ui-sans-serif,system-ui,-apple-system,sans-serif;
  font-size:15px;line-height:1.45;color:var(--foreground);background:var(--background);
  font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased;color-scheme:dark;
}
.fy-root.fy-light{
  --fy-700:#09090b;
  --fy-800:#18181b;
  --fy-950:#000000;
  --fy-600:#27272a;
  --fy-400:#52525b;
  --fy-mid:#71717a;
  --fy-100:rgba(0,0,0,0.06);
  --background:#efefed;
  --muted:#f7f7f5;
  --card:#ffffff;
  --card-foreground:#09090b;
  --foreground:#09090b;
  --muted-foreground:#66686c;
  --border:rgba(0,0,0,0.10);
  --fy-faint:#71717a;
  --fy-hatch:rgba(0,0,0,0.22);
  --fy-text:#09090b;
  --fy-mark:#09090b;
  --fy-strong:#27272a;
  --fy-line:rgba(0,0,0,0.22);
  --fy-soft:rgba(0,0,0,0.06);
  --fy-mark-bg:rgba(0,0,0,0.12);
  --fy-on-accent:#ffffff;
  --fy-amber:#3f3f46;
  --fy-amber-bg:rgba(0,0,0,0.06);
  --fy-rose:#52525b;
  --fy-rose-bg:rgba(0,0,0,0.05);
  --fy-shadow:0 1px 2px rgba(0,0,0,0.04),0 8px 24px -12px rgba(0,0,0,0.10);
  --fy-pop:0 0 0 1px var(--border),0 24px 60px -20px rgba(0,0,0,0.28);
  --fy-deep:#0a0a0c;
  --fy-swirl:rgba(255,255,255,0.11);
  color-scheme:light;
}
.fy-root *,.fy-root *::before,.fy-root *::after{box-sizing:border-box}
.fy-focus:focus-visible{outline:none;box-shadow:0 0 0 2px var(--card),0 0 0 4px var(--fy-700)}
.fy-focus-in:focus-visible{outline:none;box-shadow:inset 0 0 0 2px var(--fy-700)}
.fy-scroll{scrollbar-width:thin;scrollbar-color:rgba(255,255,255,0.18) transparent}
.fy-light .fy-scroll{scrollbar-color:rgba(0,0,0,0.18) transparent}
.fy-noscroll{scrollbar-width:none}.fy-noscroll::-webkit-scrollbar{display:none}
.fy-primary{color:var(--fy-on-accent);background:var(--fy-700)}
.fy-primary:hover{opacity:0.9}
.fy-ghost{color:var(--foreground);background:var(--card);box-shadow:inset 0 0 0 1.25px var(--fy-line)}
.fy-ghost:hover{background:var(--fy-soft)}
.fy-chip{color:var(--foreground);background:transparent;box-shadow:inset 0 0 0 1.25px var(--fy-line)}
.fy-chip:hover{background:var(--fy-soft)}
.fy-hero{color:#050505;background:linear-gradient(155deg,#ffffff 0%,#e9eaed 100%);box-shadow:0 16px 36px -18px rgba(255,255,255,0.25)}
.fy-light .fy-hero{color:#ffffff;background:linear-gradient(155deg,#111113 0%,#000000 100%);box-shadow:0 16px 36px -18px rgba(0,0,0,0.5)}
.fy-hero::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:radial-gradient(85% 75% at 100% 100%,rgba(0,0,0,0.06),transparent 65%)}
.fy-light .fy-hero::after{background:radial-gradient(85% 75% at 100% 100%,rgba(255,255,255,0.10),transparent 65%)}
.fy-swirl{position:relative;isolation:isolate;overflow:hidden;color:#ffffff;background:var(--fy-deep);border:1px solid rgba(255,255,255,0.08)}
.fy-swirl::before{content:"";position:absolute;inset:-40%;z-index:-1;background:
  repeating-radial-gradient(circle at 78% 72%,transparent 0 14px,var(--fy-swirl) 15px 16px),
  radial-gradient(65% 55% at 85% 85%,rgba(255,255,255,0.16),transparent 70%),
  radial-gradient(60% 50% at 12% 0%,rgba(255,255,255,0.06),transparent 70%)}
.fy-hatch{background:repeating-linear-gradient(-45deg,var(--fy-hatch) 0 2.4px,transparent 2.4px 8px);box-shadow:inset 0 0 0 1px var(--border)}
.fy-sw-hatch{background:repeating-linear-gradient(-45deg,var(--fy-hatch) 0 2px,transparent 2px 5px);box-shadow:inset 0 0 0 1px var(--border)}
.fy-stem::after{content:"";position:absolute;left:50%;top:100%;width:1px;height:10px;transform:translateX(-50%);background:var(--fy-hatch)}
.fy-grid{display:grid;gap:12px;grid-template-columns:repeat(2,minmax(0,1fr));
  grid-template-areas:"s1 s2" "s3 s4" "an an" "re re" "pr pr" "tm tm" "pg pg" "tr tr"}
.fy-side{display:contents}
@media (min-width:768px){.fy-grid{gap:16px;grid-template-areas:"s1 s2" "s3 s4" "an an" "re pr" "tm tm" "pg tr"}}
@media (min-width:1280px){
  .fy-grid{grid-template-columns:repeat(12,minmax(0,1fr));grid-template-areas:
    "s1 s1 s1 s2 s2 s2 s3 s3 s3 s4 s4 s4" "an an an an an an re re re sd sd sd" "tm tm tm tm tm pg pg pg pg sd sd sd"}
  .fy-grid{flex:1}
  .fy-side{display:flex;flex-direction:column;gap:16px;grid-area:sd;min-width:0}
  .fy-side>.fy-grow{flex:1}
}
.fy-kanban{display:grid;gap:14px;grid-template-columns:repeat(4,84%);align-items:start;overflow-x:auto;padding-bottom:6px;scroll-snap-type:x mandatory}
.fy-kanban>*{scroll-snap-align:start}
@media (min-width:768px){.fy-kanban{gap:16px;grid-template-columns:repeat(4,minmax(204px,1fr))}}
.fy-cal{display:grid;gap:12px;grid-template-columns:minmax(0,1fr);grid-template-areas:"month" "agenda" "next"}
@media (min-width:768px){.fy-cal{gap:16px;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-areas:"month month" "agenda next"}}
@media (min-width:1280px){.fy-cal{grid-template-columns:minmax(0,2fr) minmax(280px,1fr);grid-template-rows:auto 1fr;grid-template-areas:"month agenda" "month next";flex:1}}
.fy-pico{position:relative;flex:none;width:28px;height:28px;border-radius:8px;border:1px solid var(--border)}
.fy-pico-api{border-radius:6px;background:repeating-linear-gradient(-60deg,transparent 0 4px,var(--foreground) 4px 7px,transparent 7px 9px)}
.fy-pico-flow{border-radius:50%;background:conic-gradient(var(--foreground) 0 33%,var(--muted-foreground) 0 66%,var(--fy-hatch) 0)}
.fy-pico-dash{background:linear-gradient(var(--foreground),var(--foreground)) 50% 0/6px 11px no-repeat,linear-gradient(var(--muted-foreground),var(--muted-foreground)) 50% 100%/6px 11px no-repeat,linear-gradient(var(--fy-mid),var(--fy-mid)) 0 50%/11px 6px no-repeat,linear-gradient(var(--foreground),var(--foreground)) 100% 50%/11px 6px no-repeat}
.fy-pico-speed{border-radius:50%;background:conic-gradient(from 200deg,var(--foreground) 0 50%,var(--muted-foreground) 0 75%,transparent 0)}
.fy-pico-qa{background:radial-gradient(circle at 50% 30%,var(--foreground) 0 5px,transparent 5.5px),radial-gradient(circle at 28% 70%,var(--muted-foreground) 0 5px,transparent 5.5px),radial-gradient(circle at 72% 70%,var(--fy-mid) 0 5px,transparent 5.5px)}
.fy-pico-new{border-radius:50%;background:radial-gradient(circle,var(--foreground) 0 5px,transparent 5.5px),var(--fy-soft)}
.fy-tag{color:var(--foreground);background:var(--fy-soft)}
.fy-k-meeting{--c:var(--foreground)}.fy-k-team{--c:#d4d4d8}.fy-k-review{--c:#a1a1aa}.fy-k-deadline{--c:#71717a}.fy-k-social{--c:#e4e4e7}
.fy-light .fy-k-meeting{--c:#09090b}.fy-light .fy-k-team{--c:#3f3f46}.fy-light .fy-k-review{--c:#52525b}.fy-light .fy-k-deadline{--c:#18181b}.fy-light .fy-k-social{--c:#71717a}
.fy-evt{color:var(--c);background:color-mix(in srgb,var(--c) 14%,transparent)}
.fy-agenda{box-shadow:inset 3px 0 0 var(--c)}
.fy-root mark{background:var(--fy-mark-bg);color:inherit;border-radius:3px}
.fy-locked{display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}
@media (min-width:1280px){.fy-locked{gap:16px;grid-template-columns:minmax(300px,1fr) minmax(0,2fr);flex:1}}
.fy-set{display:grid;gap:12px;grid-template-columns:minmax(0,1fr);align-items:start}
@media (min-width:768px){.fy-set{gap:16px;grid-template-columns:220px minmax(0,1fr)}}
@media (min-width:1280px){.fy-set{grid-template-columns:260px minmax(0,1fr);max-width:1080px}}
.fy-heat{display:grid;grid-auto-flow:column;grid-template-rows:repeat(7,minmax(0,1fr));grid-template-columns:repeat(20,minmax(0,1fr));gap:3px}
@media (prefers-reduced-motion:reduce){.fy-root *,.fy-root *::before,.fy-root *::after{transition-duration:.01ms!important;animation:none!important}}
`;

/* ---------------------------------------------------------------- variants */

const viewV: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.08 } },
  exit: { opacity: 0, y: 12, transition: { duration: 0.2, ease: E_IN } },
};
const cardV: Variants = {
  hidden: { opacity: 0, y: 28, scale: 0.985 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.7, ease: E_OUT } },
};
const fileV: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: E_OUT } },
};
const rowV: Variants = {
  hidden: { opacity: 0, x: 14 },
  show: (i: number) => ({ opacity: 1, x: 0, transition: { duration: 0.45, ease: E_OUT, delay: 0.35 + i * 0.04 } }),
};

/* ------------------------------------------------------------------ atoms */

function Logo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" stroke="currentColor" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3.5" y="3.5" width="25" height="25" rx="8.5" />
      <path d="M16 23.5v-9" />
      <path d="M16 16c0-4.2 2.9-6.9 7-6.9 0 4.2-2.9 6.9-7 6.9Z" />
      <path d="M16 19c0-3.3-2.3-5.4-5.6-5.4 0 3.3 2.3 5.4 5.6 5.4Z" />
    </svg>
  );
}

function Avatar({ name, tint, size = 44, ring }: { name: string; tint: string; size?: number; ring?: string }) {
  return (
    <span
      aria-hidden="true"
      className="grid flex-none place-items-center rounded-full font-semibold tracking-[0.02em] text-[#09090b]"
      style={{ width: size, height: size, background: tint, fontSize: Math.round(size * 0.31), boxShadow: ring ? `0 0 0 2px ${ring}` : undefined }}
    >
      {initials(name)}
    </span>
  );
}

function Stack({ ids, people, ring = "var(--card)", size = 30 }: { ids: string[]; people: Person[]; ring?: string; size?: number }) {
  return (
    <span className="flex">
      {ids.map((id, i) => {
        const p = people.find((x) => x.id === id);
        if (!p) return null;
        return (
          <span key={id} className={i ? "-ml-[5px]" : ""}>
            <Avatar name={p.name} tint={p.tint} size={size} ring={ring} />
          </span>
        );
      })}
    </span>
  );
}

function Highlight({ text, q }: { text: string; q: string }) {
  if (!q) return <>{text}</>;
  const i = text.toLowerCase().indexOf(q);
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}

function Magnetic({ children, className = "", onClick, label }: { children: ReactNode; className?: string; onClick: () => void; label?: string }) {
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 260, damping: 26, mass: 0.6 });
  const y = useSpring(my, { stiffness: 260, damping: 26, mass: 0.6 });
  return (
    <motion.button
      type="button"
      aria-label={label}
      onClick={onClick}
      style={{ x, y }}
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        mx.set((e.clientX - r.left - r.width / 2) * 0.22);
        my.set((e.clientY - r.top - r.height / 2) * 0.26);
      }}
      onPointerLeave={() => {
        mx.set(0);
        my.set(0);
      }}
      className={`fy-focus inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 text-[14px] font-semibold transition-[background-color,box-shadow,color,opacity] duration-200 ${className}`}
    >
      {children}
    </motion.button>
  );
}

function RiseTitle({ text, id }: { text: string; id: string }) {
  return (
    <motion.h1
      id={id}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: E_P4 }}
      className="text-[30px] font-semibold leading-[1.1] tracking-[-0.035em] sm:text-[34px] xl:text-[38px]"
    >
      {text}
    </motion.h1>
  );
}

function ViewHead({ title, sub, id, children }: { title: string; sub: string; id: string; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 px-1 sm:mb-6 sm:px-0">
      <div>
        <RiseTitle text={title} id={id} />
        <motion.p variants={fileV} className="mt-1.5 text-[var(--muted-foreground)]">
          {sub}
        </motion.p>
      </div>
      {children ? (
        <motion.div variants={fileV} className="flex w-full flex-wrap gap-3 sm:w-auto [&>*]:flex-1 sm:[&>*]:flex-none">
          {children}
        </motion.div>
      ) : null}
    </div>
  );
}

function useCountUp(to: number, { duration = 1.1, delay = 0.2 }: { duration?: number; delay?: number } = {}) {
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce ? to : 0);
  const cur = useRef(reduce ? to : 0);
  const first = useRef(true);
  useEffect(() => {
    if (reduce) {
      cur.current = to;
      setV(to);
      return;
    }
    const c = animate(cur.current, to, {
      duration,
      delay: first.current ? delay : 0,
      ease: E_OUT,
      onUpdate: (x) => {
        cur.current = x;
        setV(x);
      },
    });
    first.current = false;
    return () => c.stop();
  }, [to, reduce, duration, delay]);
  return v;
}

function CountUp({ value, suffix = "" }: { value: number; suffix?: string }) {
  const v = useCountUp(value);
  return (
    <>
      {Math.round(v)}
      {suffix}
    </>
  );
}

function Card({ children, className = "", area, label, lift, as = "section" }: { children: ReactNode; className?: string; area?: string; label?: string; lift?: boolean; as?: "section" | "article" }) {
  const Comp = as === "article" ? motion.article : motion.section;
  return (
    <Comp
      variants={cardV}
      aria-label={label}
      whileHover={lift ? { y: -3, transition: { duration: 0.35, ease: E_OUT } } : undefined}
      style={area ? { gridArea: area } : undefined}
      className={`relative min-w-0 rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-[18px] shadow-[var(--fy-shadow)] sm:p-5 ${className}`}
    >
      {children}
    </Comp>
  );
}

function CardTitle({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <h2 id={id} className="text-[18px] font-semibold tracking-[-0.02em]">
      {children}
    </h2>
  );
}

function Chip({ children, onClick, icon: Icon }: { children: ReactNode; onClick: () => void; icon: LucideIcon }) {
  return (
    <button type="button" onClick={onClick} className="fy-chip fy-focus inline-flex h-8 flex-none items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-semibold transition-colors">
      <Icon className="h-[14px] w-[14px]" strokeWidth={2} />
      {children}
    </button>
  );
}

function Seg<T extends string>({ options, value, onChange, label, id }: { options: { id: T; label: string }[]; value: T; onChange: (v: T) => void; label: string; id: string }) {
  return (
    <div role="group" aria-label={label} className="fy-noscroll relative inline-flex max-w-full gap-0.5 overflow-x-auto rounded-full border border-[var(--border)] bg-[var(--card)] p-1 shadow-[var(--fy-shadow)]">
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.id)}
            className={`fy-focus-in relative h-9 flex-none whitespace-nowrap rounded-full px-4 text-sm font-medium transition-colors duration-200 ${on ? "text-[var(--fy-on-accent)]" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"}`}
          >
            {on ? <motion.span layoutId={`${id}-pill`} className="fy-primary absolute inset-0 rounded-full" transition={{ type: "spring", bounce: 0, duration: 0.4 }} /> : null}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ----------------------------------------------------------- dashboard view */

interface Stats {
  total: number;
  ended: number;
  running: number;
  pending: number;
}

function StatCard({ title, value, note, trend, hero, area, onOpen }: { title: string; value: number; note: string; trend?: number; hero?: boolean; area: string; onOpen: () => void }) {
  return (
    <Card as="article" area={area} lift className={`flex min-h-[150px] flex-col xl:min-h-[164px] ${hero ? "fy-hero !border-transparent" : ""}`}>
      <div className="flex items-start justify-between gap-2.5">
        <h2 className="text-[14.5px] font-medium tracking-[-0.015em] sm:text-[16px]">{title}</h2>
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Open tasks from ${title}`}
          className={`fy-focus grid h-[32px] w-[32px] flex-none place-items-center rounded-full transition-[transform,background-color,color] duration-300 hover:rotate-45 sm:h-[36px] sm:w-[36px] ${
            hero
              ? "bg-[#050505] text-white hover:bg-[#1f1f23]"
              : "border border-[var(--border)] bg-[var(--muted)] text-[var(--foreground)] hover:bg-[var(--fy-700)] hover:text-[var(--fy-on-accent)]"
          }`}
        >
          <ArrowUpRight className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
        </button>
      </div>
      <p className="mb-2 mt-auto pt-3 text-[40px] font-semibold leading-none tracking-[-0.04em] sm:text-[48px]">
        <CountUp value={value} />
      </p>
      <p className={`flex items-center gap-2 text-[11.5px] sm:text-[12.5px] ${hero ? "opacity-75" : "text-[var(--muted-foreground)]"}`}>
        {trend !== undefined ? (
          <span className="inline-flex items-center gap-px rounded-[5px] border border-current/30 px-1 text-[10.5px] font-semibold leading-4">
            {trend}
            <ChevronUp className="h-2.5 w-2.5" strokeWidth={2.6} />
          </span>
        ) : null}
        {note}
      </p>
    </Card>
  );
}

function BarsCard() {
  const cardRef = useRef<HTMLElement | null>(null);
  const barRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const tipRef = useRef<HTMLDivElement | null>(null);
  const [sel, setSel] = useState(3);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [ready, setReady] = useState(false);
  const id = useId();

  useLayoutEffect(() => {
    const place = () => {
      const c = cardRef.current;
      const b = barRefs.current[sel];
      const t = tipRef.current;
      if (!c || !b || !t) return;
      const cr = c.getBoundingClientRect();
      const br = b.getBoundingClientRect();
      setPos({ x: br.left + br.width / 2 - cr.left - t.offsetWidth / 2, y: br.top - cr.top - t.offsetHeight - 12 });
    };
    place();
    const c = cardRef.current;
    if (!c) return;
    const ro = new ResizeObserver(place);
    ro.observe(c);
    return () => ro.disconnect();
  }, [sel, ready]);

  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), 600);
    return () => window.clearTimeout(t);
  }, []);

  const b = BARS[sel];
  return (
    <motion.section
      ref={(el: HTMLElement | null) => {
        cardRef.current = el;
      }}
      variants={cardV}
      style={{ gridArea: "an" }}
      aria-labelledby={`${id}-h`}
      className="relative flex min-w-0 flex-col rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-[18px] shadow-[var(--fy-shadow)] sm:p-5"
    >
      <CardTitle id={`${id}-h`}>Project Analytics</CardTitle>
      <ol className="mt-5 grid min-h-[170px] flex-1 grid-cols-7 gap-2 sm:gap-3 xl:min-h-[150px]">
        {BARS.map((bar, i) => (
          <li key={bar.full} className="grid min-w-0 grid-rows-[1fr_auto] gap-2.5">
            <button
              ref={(el) => {
                barRefs.current[i] = el;
              }}
              type="button"
              aria-label={`${bar.full}, ${bar.kind === "plan" ? "planned" : "complete"} ${bar.v}%`}
              aria-pressed={sel === i}
              onPointerEnter={() => setSel(i)}
              onFocus={() => setSel(i)}
              onClick={() => setSel(i)}
              style={{ height: `${bar.v}%` }}
              className="fy-focus relative min-h-10 w-full self-end overflow-hidden rounded-full"
            >
              <motion.span
                initial={{ y: "101%" }}
                animate={{ y: "0%" }}
                transition={{ duration: 0.85, ease: E_P4, delay: 0.35 + i * 0.05 }}
                className={`absolute inset-0 rounded-[inherit] transition-opacity hover:opacity-90 ${
                  bar.kind === "plan" ? "fy-hatch" : bar.kind === "mid" ? "bg-[var(--fy-800)]" : bar.kind === "light" ? "bg-[var(--fy-400)]" : "bg-[var(--fy-700)]"
                }`}
              />
            </button>
            <span aria-hidden="true" className={`text-center text-sm ${sel === i ? "font-semibold text-[var(--foreground)]" : "text-[var(--fy-faint)]"}`}>
              {bar.d}
            </span>
          </li>
        ))}
      </ol>
      <motion.div
        ref={tipRef}
        aria-hidden="true"
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ x: pos.x, y: pos.y, opacity: ready ? 1 : 0, scale: ready ? 1 : 0.85 }}
        transition={{ x: { duration: 0.35, ease: E_OUT }, y: { duration: 0.35, ease: E_OUT }, opacity: { duration: 0.2 } }}
        className="fy-stem pointer-events-none absolute left-0 top-0 z-[2] whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--fy-700)] px-2 py-[3px] text-[11px] font-semibold text-[var(--fy-on-accent)]"
      >
        {b.kind === "plan" ? "Plan " : ""}
        {b.v}%
      </motion.div>
    </motion.section>
  );
}

function Digit({ d }: { d: number }) {
  return (
    <span className="inline-block h-[1.15em] overflow-hidden leading-[1.15]">
      <motion.span className="grid" initial={{ y: "0%" }} animate={{ y: `${-d * 10}%` }} transition={{ duration: 0.45, ease: E_OUT }}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <span key={n} className="h-[1.15em]">
            {n}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

function Gauge({ stats }: { stats: Stats }) {
  const raw = useId();
  const pid = `fy-hatch-${raw.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const share = (k: "ended" | "running" | "pending") => (stats.total ? (stats[k] / stats.total) * 100 : 0);
  const pct = useCountUp(Math.round(share("ended")), { duration: 1.1, delay: 0.3 });
  let at = 0;
  const segs = (["ended", "running", "pending"] as const).map((k) => {
    const len = share(k);
    const s = { k, len, off: -at };
    at += len;
    return s;
  });
  const stroke = { ended: "var(--fy-700)", running: "var(--fy-strong)", pending: `url(#${pid})` };
  const D = "M32 120a98 98 0 0 1 196 0";
  return (
    <div className="relative mx-auto mt-3 grid w-full max-w-[290px] flex-1 place-items-end">
      <svg viewBox="0 0 260 142" className="h-auto w-full overflow-visible" aria-hidden="true">
        <defs>
          <pattern id={pid} patternUnits="userSpaceOnUse" width="8" height="8">
            <rect width="8" height="8" style={{ fill: "var(--card)" }} />
            <path d="M-2 2l4-4M0 8l8-8M6 10l4-4" style={{ stroke: "var(--fy-hatch)", strokeWidth: 2 }} />
          </pattern>
        </defs>
        <path d={D} pathLength={100} fill="none" strokeWidth={42} strokeLinecap="round" style={{ stroke: "var(--fy-soft)" }} />
        {[...segs].reverse().map((s, i) => (
          <motion.path
            key={s.k}
            d={D}
            pathLength={100}
            fill="none"
            strokeWidth={42}
            strokeLinecap="round"
            style={{ stroke: stroke[s.k] }}
            initial={{ strokeDasharray: "0 100", strokeDashoffset: 0, opacity: 0 }}
            animate={{ strokeDasharray: `${s.len} 100`, strokeDashoffset: s.off, opacity: s.len < 0.5 ? 0 : 1 }}
            transition={{ duration: 1.1, ease: E_INOUT, delay: 0.3 + (2 - i) * 0.08 }}
          />
        ))}
      </svg>
      <p className="absolute inset-x-0 bottom-0 grid justify-items-center">
        <span className="text-[44px] font-semibold leading-none tracking-[-0.05em] xl:text-[48px]">{Math.round(pct)}%</span>
        <span className="mt-1 text-[13px] text-[var(--muted-foreground)]">Completed</span>
      </p>
    </div>
  );
}

interface DashProps {
  q: string;
  stats: Stats;
  projects: Project[];
  team: Member[];
  today: Date;
  elapsed: number;
  running: boolean;
  meetingFor: number | null;
  onTracker: (a: "toggle" | "stop") => void;
  onMeeting: () => void;
  onDialog: (k: DialogKind) => void;
  onGo: (v: View) => void;
}

function DashboardView({ q, stats, projects, team, today, elapsed, running, meetingFor, onTracker, onMeeting, onDialog, onGo }: DashProps) {
  const reduce = useReducedMotion();
  const plist = projects.filter((p) => !q || p.name.toLowerCase().includes(q));
  const tlist = team.filter((m) => !q || `${m.name} ${m.task}`.toLowerCase().includes(q));
  const digits = hms(elapsed).replace(/:/g, "").split("").map(Number);
  const pillCls = {
    done: "bg-[var(--fy-700)] text-[var(--fy-on-accent)]",
    prog: "bg-[var(--fy-soft)] text-[var(--foreground)] border border-[var(--border)]",
    pend: "bg-transparent text-[var(--muted-foreground)] border border-[var(--border)]",
  };
  const pillTxt = { done: "Completed", prog: "In Progress", pend: "Pending" };
  return (
    <>
      <ViewHead title="Dashboard" sub="Everything your team is shipping, in high-contrast monochrome." id="fy-h-dashboard">
        <Magnetic className="fy-primary" onClick={() => onDialog("project")}>
          <Plus className="h-4 w-4" />
          Add Project
        </Magnetic>
        <Magnetic className="fy-ghost" onClick={() => onDialog("member")}>
          <UserPlus className="h-4 w-4" />
          Add Member
        </Magnetic>
      </ViewHead>

      <div className="fy-grid">
        <StatCard area="s1" hero title="Total Projects" value={stats.total} trend={5} note="Increased from last month" onOpen={() => onGo("tasks")} />
        <StatCard area="s2" title="Ended Projects" value={stats.ended} trend={6} note="Increased from last month" onOpen={() => onGo("tasks")} />
        <StatCard area="s3" title="Running Projects" value={stats.running} trend={2} note="Increased from last month" onOpen={() => onGo("tasks")} />
        <StatCard area="s4" title="Pending Projects" value={stats.pending} note="Awaiting review" onOpen={() => onGo("tasks")} />

        <BarsCard />

        <Card area="re" className="flex flex-col" label="Reminders">
          <CardTitle>Reminders</CardTitle>
          <p className="mt-5 text-[21px] font-semibold leading-[1.15] tracking-[-0.025em] xl:text-[22px]">Check-in with Halcyon Labs</p>
          <p className="mb-5 mt-2 text-[14px] text-[var(--muted-foreground)]">
            Time : <time dateTime="14:00">02.00 pm</time> - <time dateTime="16:00">04.00 pm</time>
          </p>
          <button
            type="button"
            aria-pressed={meetingFor !== null}
            onClick={onMeeting}
            className="fy-primary fy-focus mt-auto inline-flex h-11 w-full items-center justify-center gap-2 rounded-full text-[14px] font-semibold"
          >
            {meetingFor !== null ? (
              <motion.span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-current"
                animate={reduce ? undefined : { opacity: [1, 0.35] }}
                transition={{ duration: 0.7, repeat: Infinity, repeatType: "reverse" }}
              />
            ) : (
              <Video className="h-4 w-4" fill="currentColor" strokeWidth={0} />
            )}
            {meetingFor !== null ? `Leave Meeting · ${ms(meetingFor)}` : "Start Meeting"}
          </button>
        </Card>

        <div className="fy-side">
          <Card area="pr" className="fy-grow flex flex-col" label="Projects">
            <div className="flex items-center justify-between gap-3">
              <CardTitle>Projects</CardTitle>
              <Chip icon={Plus} onClick={() => onDialog("project")}>
                New
              </Chip>
            </div>
            <ul className="fy-scroll mt-4 grid max-h-[244px] gap-3.5 overflow-y-auto overscroll-contain pr-1">
              <AnimatePresence initial={false}>
                {plist.map((p, i) => (
                  <motion.li
                    key={p.id}
                    layout="position"
                    custom={i}
                    variants={rowV}
                    exit={{ opacity: 0, x: 14, transition: { duration: 0.2 } }}
                    className="flex items-center gap-3.5"
                  >
                    <span aria-hidden="true" className={`fy-pico fy-pico-${p.pico}`} />
                    <span className="min-w-0">
                      <span className="block truncate text-[14.5px] font-medium leading-[1.3]">
                        <Highlight text={p.name} q={q} />
                      </span>
                      <span className="block text-xs text-[var(--fy-faint)]">
                        Due date: <time dateTime={iso(dayOffset(today, p.due))}>{fmtLong.format(dayOffset(today, p.due))}</time>
                      </span>
                    </span>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
            {plist.length === 0 ? <p className="mt-3 text-[13.5px] text-[var(--fy-faint)]">No projects match your search.</p> : null}
          </Card>

          <motion.section variants={cardV} style={{ gridArea: "tr" }} aria-label="Time tracker" className="fy-swirl flex min-h-[200px] flex-col rounded-[20px] p-[18px] shadow-[var(--fy-shadow)] sm:p-5">
            <h2 className="text-[18px] font-semibold tracking-[-0.02em]">Time Tracker</h2>
            <p role="timer" aria-label={`Tracked time ${hms(elapsed)}`} className="mt-auto flex justify-center pt-3 text-center text-[40px] font-semibold tracking-[-0.02em] xl:text-[42px]">
              <span aria-hidden="true" className="flex">
                {digits.map((d, i) => (
                  <span key={i} className="flex">
                    {i === 2 || i === 4 ? <span className="px-[0.02em]">:</span> : null}
                    <Digit d={d} />
                  </span>
                ))}
              </span>
            </p>
            <div className="mt-3 flex justify-center gap-3.5">
              <motion.button
                type="button"
                whileHover={{ scale: 1.07 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => onTracker("toggle")}
                aria-label={running ? "Pause timer" : "Start timer"}
                className="grid h-[48px] w-[48px] place-items-center rounded-full bg-white text-[#050505] outline-none focus-visible:ring-2 focus-visible:ring-white/70"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span key={running ? "p" : "s"} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} transition={{ type: "spring", bounce: 0, duration: 0.35 }}>
                    {running ? <Pause className="h-5 w-5" fill="currentColor" strokeWidth={0} /> : <Play className="h-5 w-5 translate-x-px" fill="currentColor" strokeWidth={0} />}
                  </motion.span>
                </AnimatePresence>
              </motion.button>
              <motion.button
                type="button"
                whileHover={{ scale: 1.07 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => onTracker("stop")}
                aria-label="Stop and log timer"
                className="grid h-[48px] w-[48px] place-items-center rounded-full border border-white/25 bg-white/10 text-white outline-none hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white/70"
              >
                <Square className="h-[16px] w-[16px]" fill="currentColor" strokeWidth={0} />
              </motion.button>
            </div>
          </motion.section>
        </div>

        <Card area="tm" label="Team collaboration">
          <div className="flex items-center justify-between gap-3">
            <CardTitle>Team Collaboration</CardTitle>
            <Chip icon={Plus} onClick={() => onDialog("member")}>
              Add Member
            </Chip>
          </div>
          <ul className="mt-4 grid gap-3">
            <AnimatePresence initial={false}>
              {tlist.map((m, i) => (
                <motion.li key={m.id} layout="position" custom={i + 2} variants={rowV} exit={{ opacity: 0, x: 14, transition: { duration: 0.2 } }} className="flex items-center gap-3.5">
                  <Avatar name={m.name} tint={m.tint} size={40} />
                  <span className="grid min-w-0 flex-1">
                    <span className="text-[14.5px] font-medium">
                      <Highlight text={m.name} q={q} />
                    </span>
                    <span className="truncate text-[12.5px] text-[var(--fy-faint)]">
                      Working on <b className="font-semibold text-[var(--foreground)]">{m.task}</b>
                    </span>
                  </span>
                  <span className={`flex-none rounded-md px-2 py-0.5 text-[11px] font-semibold ${pillCls[m.state]}`}>{pillTxt[m.state]}</span>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          {tlist.length === 0 ? <p className="mt-3 text-[13.5px] text-[var(--fy-faint)]">No teammates match your search.</p> : null}
        </Card>

        <Card area="pg" className="flex flex-col" label="Project progress">
          <CardTitle>Project Progress</CardTitle>
          <Gauge stats={stats} />
          <ul className="mt-5 flex flex-wrap justify-center gap-x-4 gap-y-2 text-[13px] text-[var(--muted-foreground)]">
            <li className="inline-flex items-center gap-2">
              <span aria-hidden="true" className="h-3.5 w-3.5 rounded-full bg-[var(--fy-700)]" />
              Completed
            </li>
            <li className="inline-flex items-center gap-2">
              <span aria-hidden="true" className="h-3.5 w-3.5 rounded-full bg-[var(--fy-strong)]" />
              In Progress
            </li>
            <li className="inline-flex items-center gap-2">
              <span aria-hidden="true" className="fy-sw-hatch h-3.5 w-3.5 rounded-full" />
              Pending
            </li>
          </ul>
        </Card>
      </div>
    </>
  );
}

/* ---------------------------------------------------------------- tasks view */

function TaskBody({ t, people, today, menu }: { t: Task; people: Person[]; today: Date; menu?: ReactNode }) {
  const due = dueLabel(t, today);
  return (
    <>
      <div className="flex items-center gap-2">
        <span className="fy-tag rounded-full px-2.5 py-[3px] text-[11px] font-semibold">{t.tag}</span>
        <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[var(--muted-foreground)]">
          <Flag className="h-[12px] w-[12px]" />
          {PRI_LABEL[t.pri]}
        </span>
        {menu}
      </div>
      <p className={`mb-3 mt-2.5 text-[14.5px] font-semibold leading-[1.35] tracking-[-0.01em] ${t.status === "done" ? "text-[var(--muted-foreground)] line-through decoration-[var(--fy-hatch)]" : ""}`}>{t.title}</p>
      <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-[var(--fy-soft)]">
        <motion.div className="h-full origin-left rounded-full bg-[var(--fy-700)]" initial={false} animate={{ scaleX: t.prog }} transition={{ duration: 0.55, ease: E_OUT }} />
      </div>
      <div className="mt-3 flex items-center gap-2 whitespace-nowrap text-xs text-[var(--muted-foreground)]">
        <span className={`inline-flex items-center gap-1 ${due.late ? "font-semibold text-[var(--foreground)]" : ""}`}>
          <Clock className="h-3.5 w-3.5" />
          {due.text}
        </span>
        <span className="inline-flex items-center gap-1">
          <MessageSquare className="h-3.5 w-3.5" />
          {t.notes}
        </span>
        <span className="ml-auto">
          <Stack ids={t.who} people={people} />
        </span>
      </div>
    </>
  );
}

function TaskCard({
  t, people, today, placeholder, fresh, celebrate, menuOpen, onMenu, onMove, onPointerDown,
}: {
  t: Task; people: Person[]; today: Date; placeholder: boolean; fresh: boolean; celebrate: boolean; menuOpen: boolean;
  onMenu: (open: boolean) => void; onMove: (s: Status) => void; onPointerDown: (e: ReactPointerEvent<HTMLElement>) => void;
}) {
  const [scope, run] = useAnimate<HTMLDivElement>();
  const reduce = useReducedMotion();
  const menuRef = useRef<HTMLDivElement | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (celebrate && !reduce && scope.current) run(scope.current, { scale: [1, 1.025, 1] }, { duration: 0.45, ease: E_INOUT });
  }, [celebrate, reduce, run, scope]);

  useEffect(() => {
    if (!menuOpen) return;
    menuRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
    const away = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node) && !btnRef.current?.contains(e.target as Node)) onMenu(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { onMenu(false); btnRef.current?.focus(); }
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", key); };
  }, [menuOpen, onMenu]);

  const menu = (
    <button
      ref={btnRef}
      type="button"
      aria-label={`Move “${t.title}”`}
      aria-haspopup="menu"
      aria-expanded={menuOpen}
      onClick={() => onMenu(!menuOpen)}
      className="fy-focus ml-auto grid h-[28px] w-[28px] place-items-center rounded-lg text-[var(--muted-foreground)] hover:bg-[var(--fy-soft)] hover:text-[var(--foreground)]"
    >
      <Ellipsis className="h-[16px] w-[16px]" />
    </button>
  );

  return (
    <motion.article
      layout
      data-fy-task={t.id}
      initial={fresh ? { opacity: 0, y: -16, scale: 0.95 } : false}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ layout: { type: "spring", bounce: 0, duration: 0.4 }, default: { type: "spring", bounce: 0, duration: 0.4 } }}
      onPointerDown={onPointerDown}
      className={`relative select-none rounded-2xl border ${menuOpen ? "z-20" : "z-0"} ${
        placeholder ? "border-[var(--fy-700)] bg-[var(--fy-soft)]" : "cursor-grab border-[var(--border)] bg-[var(--card)] shadow-[var(--fy-shadow)] active:cursor-grabbing"
      }`}
    >
      <div ref={scope} className={`px-3.5 pb-3 pt-3.5 ${placeholder ? "invisible" : ""}`}>
        <TaskBody t={t} people={people} today={today} menu={menu} />
      </div>
      <AnimatePresence>
        {menuOpen ? (
          <motion.div
            ref={menuRef}
            role="menu"
            aria-label="Move to"
            initial={{ opacity: 0, scale: 0.94, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.14 } }}
            className="absolute right-2 top-11 z-30 min-w-[180px] origin-top-right rounded-[14px] bg-[var(--card)] p-1.5 shadow-[var(--fy-pop)]"
          >
            <p className="px-2.5 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">Move to</p>
            {STATUSES.map((s) => {
              const here = s.id === t.status;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="menuitem"
                  aria-disabled={here}
                  onClick={() => { if (here) return; onMove(s.id); onMenu(false); }}
                  className={`flex w-full items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-left text-sm outline-none ${here ? "cursor-default text-[var(--fy-faint)]" : "hover:bg-[var(--fy-soft)]"}`}
                >
                  <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: s.dot }} />
                  {s.label}
                  {here ? <span className="ml-auto text-xs">Current</span> : null}
                </button>
              );
            })}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.article>
  );
}

interface DragState {
  id: string; pointerId: number; sx: number; sy: number; offX: number; offY: number; w: number; active: boolean; from: Status; key: string;
}

function TasksView({
  q, tasks, setTasks, people, today, fresh, onDialog, onToast,
}: {
  q: string; tasks: Task[]; setTasks: Dispatch<SetStateAction<Task[]>>; people: Person[]; today: Date; fresh: Set<string>;
  onDialog: (k: DialogKind) => void; onToast: (m: string) => void;
}) {
  const reduce = useReducedMotion();
  const [filter, setFilter] = useState<TaskFilter>("all");
  const [menu, setMenu] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ id: string; w: number; dropping: boolean } | null>(null);
  const [over, setOver] = useState<Status | null>(null);
  const [celebrate, setCelebrate] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;
  const gx = useMotionValue(0);
  const gy = useMotionValue(0);

  const shown = tasks.filter((t) => {
    if (filter === "mine" && !t.who.includes(ME)) return false;
    if (filter === "high" && t.pri !== "high") return false;
    if (filter === "week" && (t.status === "done" || t.due < 0 || t.due > 7)) return false;
    if (q) {
      const hay = `${t.title} ${t.tag} ${t.who.map((id) => people.find((p) => p.id === id)?.name ?? "").join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const finish = (id: string, from: Status) => {
    const t = tasksRef.current.find((x) => x.id === id);
    if (!t) return;
    const to = t.status;
    setTasks((ts) =>
      ts.map((x) => {
        if (x.id !== id) return x;
        if (to === "done" && from !== "done") return { ...x, prog: 1 };
        if (to !== "done" && from === "done") return { ...x, prog: 0.8 };
        if (to !== "todo" && x.prog === 0) return { ...x, prog: 0.15 };
        return x;
      }),
    );
    if (to !== from && to === "done") {
      setCelebrate(id);
      onToast(`“${t.title}” is done`);
      window.setTimeout(() => setCelebrate((c) => (c === id ? null : c)), 900);
    }
  };

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      const wrap = wrapRef.current;
      if (!d || !wrap || e.pointerId !== d.pointerId) return;
      if (!d.active) {
        if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 6) return;
        d.active = true;
        setMenu(null);
        setDrag({ id: d.id, w: d.w, dropping: false });
      }
      const wr = wrap.getBoundingClientRect();
      gx.set(e.clientX - wr.left - d.offX);
      gy.set(e.clientY - wr.top - d.offY);
      const under = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
      const col = under?.closest<HTMLElement>("[data-fy-col]");
      if (!col) { setOver(null); return; }
      const status = col.dataset.fyCol as Status;
      setOver(status);
      let before: string | null = null;
      for (const c of col.querySelectorAll<HTMLElement>("[data-fy-task]")) {
        if (c.dataset.fyTask === d.id) continue;
        const r = c.getBoundingClientRect();
        if (e.clientY < r.top + r.height / 2) { before = c.dataset.fyTask ?? null; break; }
      }
      const key = `${status}|${before ?? ""}`;
      if (key !== d.key) {
        d.key = key;
        setTasks((ts) => moveTask(ts, d.id, status, before));
      }
    };
    const onUp = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d || e.pointerId !== d.pointerId) return;
      dragRef.current = null;
      if (!d.active) return;
      setOver(null);
      const wrap = wrapRef.current;
      const ph = wrap?.querySelector<HTMLElement>(`[data-fy-task="${d.id}"]`);
      const done = () => { setDrag(null); finish(d.id, d.from); };
      if (!wrap || !ph || reduce) { done(); return; }
      setDrag((s) => (s ? { ...s, dropping: true } : s));
      const wr = wrap.getBoundingClientRect();
      const r = ph.getBoundingClientRect();
      Promise.all([animate(gx, r.left - wr.left, { duration: 0.3, ease: E_OUT }), animate(gy, r.top - wr.top, { duration: 0.3, ease: E_OUT })]).then(done);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => { window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); window.removeEventListener("pointercancel", onUp); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gx, gy, reduce, setTasks]);

  const startDrag = (e: ReactPointerEvent<HTMLElement>, t: Task) => {
    if (e.pointerType === "touch" || e.button !== 0 || (e.target as HTMLElement).closest("button,[role=menu]")) return;
    const wrap = wrapRef.current;
    if (!wrap) return;
    const r = e.currentTarget.getBoundingClientRect();
    const wr = wrap.getBoundingClientRect();
    gx.set(r.left - wr.left);
    gy.set(r.top - wr.top);
    dragRef.current = { id: t.id, pointerId: e.pointerId, sx: e.clientX, sy: e.clientY, offX: e.clientX - r.left, offY: e.clientY - r.top, w: r.width, active: false, from: t.status, key: "" };
  };

  const ghost = drag ? tasks.find((t) => t.id === drag.id) : undefined;

  return (
    <>
      <ViewHead title="Tasks" sub="Drag a card between stages, or use its menu to move it." id="fy-h-tasks">
        <Magnetic className="fy-primary" onClick={() => onDialog("task")}>
          <Plus className="h-4 w-4" />
          New Task
        </Magnetic>
      </ViewHead>
      <motion.div variants={fileV} className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <Seg<TaskFilter>
          id="fy-filter"
          label="Filter tasks"
          value={filter}
          onChange={setFilter}
          options={[{ id: "all", label: "All" }, { id: "mine", label: "My tasks" }, { id: "high", label: "High priority" }, { id: "week", label: "Due this week" }]}
        />
        <p className="px-1 text-sm text-[var(--muted-foreground)]">
          <b className="font-semibold text-[var(--foreground)]">{shown.length}</b> tasks shown
        </p>
      </motion.div>
      <div ref={wrapRef} className="relative">
        <motion.div layoutScroll className="fy-kanban fy-scroll">
          {STATUSES.map((s) => {
            const list = shown.filter((t) => t.status === s.id);
            const isOver = over === s.id;
            return (
              <motion.section
                key={s.id}
                variants={cardV}
                data-fy-col={s.id}
                aria-label={`${s.label}, ${list.length} tasks`}
                className={`flex min-h-[400px] min-w-0 flex-col rounded-[20px] border p-3.5 transition-colors ${
                  isOver ? "border-[var(--fy-700)] bg-[var(--fy-soft)]" : "border-[var(--border)] bg-[var(--muted)]"
                }`}
              >
                <div className="flex items-center gap-2.5 px-1 pb-3 pt-1">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.dot }} />
                  <h2 className="text-[15px] font-semibold">{s.label}</h2>
                  <span className="ml-auto min-w-7 rounded-full border border-[var(--border)] bg-[var(--card)] px-2 py-0.5 text-center text-[12px] font-semibold">{list.length}</span>
                </div>
                <div className="grid min-h-[60px] flex-1 content-start gap-3">
                  {list.map((t) => (
                    <TaskCard
                      key={t.id}
                      t={t}
                      people={people}
                      today={today}
                      placeholder={drag?.id === t.id}
                      fresh={fresh.has(t.id)}
                      celebrate={celebrate === t.id}
                      menuOpen={menu === t.id}
                      onMenu={(o) => setMenu(o ? t.id : null)}
                      onMove={(st) => {
                        const from = t.status;
                        setTasks((ts) => moveTask(ts, t.id, st, null));
                        tasksRef.current = moveTask(tasksRef.current, t.id, st, null);
                        finish(t.id, from);
                      }}
                      onPointerDown={(e) => startDrag(e, t)}
                    />
                  ))}
                </div>
              </motion.section>
            );
          })}
        </motion.div>
        {drag && ghost ? (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 z-40 rounded-2xl border border-[var(--fy-700)] bg-[var(--card)] px-3.5 pb-3 pt-3.5 shadow-2xl"
            style={{ x: gx, y: gy, width: drag.w }}
          >
            <TaskBody t={ghost} people={people} today={today} menu={<span className="ml-auto h-[28px] w-[28px]" />} />
          </motion.div>
        ) : null}
      </div>
    </>
  );
}

/* ------------------------------------------------------------- calendar view */

function CalendarView({ q, people, today, weekStart }: { q: string; people: Person[]; today: Date; weekStart: 0 | 1 }) {
  const todayIso = iso(today);
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1, 12));
  const [sel, setSel] = useState(todayIso);

  const byDay = useMemo(() => {
    const m: Record<string, CalEvent[]> = {};
    for (const e of EVENTS) (m[iso(dayOffset(today, e.d))] ??= []).push(e);
    for (const l of Object.values(m)) l.sort((a, b) => a.from.localeCompare(b.from));
    return m;
  }, [today]);

  const lead = (month.getDay() - weekStart + 7) % 7;
  const dim = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const total = Math.ceil((lead + dim) / 7) * 7;
  const cells = Array.from({ length: total }, (_, i) => new Date(month.getFullYear(), month.getMonth(), 1 - lead + i, 12));

  const goto = (k: string) => {
    const d = parseIso(k);
    setMonth(new Date(d.getFullYear(), d.getMonth(), 1, 12));
    setSel(k);
  };
  const step = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1, 12));

  const selDate = parseIso(sel);
  const agenda = byDay[sel] ?? [];
  const upcoming = EVENTS.filter((e) => e.d >= 0 && (!q || e.title.toLowerCase().includes(q))).sort((a, b) => a.d - b.d).slice(0, 5);
  const dow = Array.from({ length: 7 }, (_, i) => fmtDowShort.format(new Date(2026, 0, 4 + weekStart + i)));

  return (
    <>
      <ViewHead title="Calendar" sub="Schedule, reviews, and deadlines." id="fy-h-calendar">
        <Magnetic className="fy-ghost" onClick={() => goto(todayIso)}>
          <CalendarDays className="h-4 w-4" />
          Today
        </Magnetic>
      </ViewHead>
      <div className="fy-cal">
        <Card area="month" className="flex flex-col" label="Month">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[20px] font-semibold tracking-[-0.03em]">{fmtMonth.format(month)}</h2>
            <div className="flex gap-2">
              <button type="button" aria-label="Previous month" onClick={() => step(-1)} className="fy-focus grid h-9 w-9 place-items-center rounded-full border border-[var(--border)] bg-[var(--muted)] hover:bg-[var(--fy-soft)]">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button type="button" aria-label="Next month" onClick={() => step(1)} className="fy-focus grid h-9 w-9 place-items-center rounded-full border border-[var(--border)] bg-[var(--muted)] hover:bg-[var(--fy-soft)]">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="mb-2 mt-4 grid grid-cols-7 gap-1.5">
            {dow.map((d) => (
              <span key={d} className="text-center text-xs font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">{d}</span>
            ))}
          </div>
          <div className="grid flex-1 auto-rows-[minmax(68px,1fr)] grid-cols-7 gap-1.5">
            {cells.map((d) => {
              const k = iso(d);
              const evts = byDay[k] ?? [];
              const out = d.getMonth() !== month.getMonth();
              const isToday = k === todayIso;
              const on = k === sel;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => goto(k)}
                  className={`fy-focus flex flex-col items-start gap-1 rounded-xl border p-2 text-left transition-colors ${
                    on ? "border-[var(--fy-700)] bg-[var(--fy-soft)]" : out ? "border-transparent bg-transparent opacity-45" : "border-[var(--border)] bg-[var(--muted)] hover:bg-[var(--fy-soft)]"
                  }`}
                >
                  <span className={`grid h-7 w-7 place-items-center rounded-full text-xs font-semibold ${isToday ? "bg-[var(--fy-700)] text-[var(--fy-on-accent)]" : ""}`}>
                    {d.getDate()}
                  </span>
                  {evts.slice(0, 1).map((e, i) => (
                    <span key={i} className={`fy-evt hidden w-full truncate rounded px-1 py-0.5 text-[10px] font-semibold md:block fy-k-${e.kind}`}>
                      {e.title}
                    </span>
                  ))}
                </button>
              );
            })}
          </div>
        </Card>

        <Card area="agenda" label="Agenda">
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted-foreground)]">{fmtDow.format(selDate)}{sel === todayIso ? " · Today" : ""}</p>
          <h2 className="mt-0.5 text-[24px] font-semibold tracking-[-0.03em]">{fmtDayLong.format(selDate)}</h2>
          {agenda.length ? (
            <ol className="mt-4 grid gap-2.5">
              {agenda.map((e) => (
                <li key={e.title} className={`fy-agenda grid grid-cols-[62px_1fr] gap-3 rounded-xl bg-[var(--muted)] p-3 fy-k-${e.kind}`}>
                  <span className="text-xs font-semibold text-[var(--muted-foreground)]">
                    {ampm(e.from)}
                    <small className="block font-normal text-[var(--fy-faint)]">{ampm(e.to)}</small>
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">{e.title}</span>
                    <span className="mt-0.5 block text-xs text-[var(--muted-foreground)]">{KINDS[e.kind]}</span>
                    <span className="mt-2 block"><Stack ids={e.who} people={people} ring="var(--muted)" size={24} /></span>
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-4 text-sm text-[var(--fy-faint)]">Nothing scheduled. Focus time open.</p>
          )}
        </Card>

        <Card area="next" label="Coming up">
          <CardTitle>Coming up</CardTitle>
          <ol className="mt-3 grid gap-1.5">
            {upcoming.map((e) => {
              const d = dayOffset(today, e.d);
              const k = iso(d);
              return (
                <li key={e.title}>
                  <button type="button" onClick={() => goto(k)} className={`fy-focus flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-[var(--muted)] ${k === sel ? "bg-[var(--muted)]" : ""}`}>
                    <span className="grid h-11 w-11 flex-none place-items-center content-center rounded-xl bg-[var(--fy-soft)] leading-none">
                      <b className="text-[15px]">{d.getDate()}</b>
                      <small className="text-[10px] font-semibold uppercase text-[var(--muted-foreground)]">{fmtMon.format(d)}</small>
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold"><Highlight text={e.title} q={q} /></span>
                      <span className="block text-xs text-[var(--muted-foreground)]">{e.d === 0 ? "Today" : e.d === 1 ? "Tomorrow" : fmtDowShort.format(d)} · {ampm(e.from)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </Card>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ dialog */

interface Field {
  name: string; label: string; type: "text" | "date" | "select"; value: string; options?: string[]; min?: string;
}

function Dialog({ title, fields, submit, onClose, onSubmit }: { title: string; fields: Field[]; submit: string; onClose: () => void; onSubmit: (v: Record<string, string>) => void }) {
  const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries(fields.map((f) => [f.name, f.value])));
  const id = useId();
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [onClose]);
  const send = (e: FormEvent) => { e.preventDefault(); if (!vals[fields[0].name]?.trim()) return; onSubmit(vals); };
  const inputCls = "h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-3.5 text-[14px] text-[var(--foreground)] outline-none focus-visible:border-[var(--fy-700)]";
  return (
    <motion.div className="fixed inset-0 z-[60] grid place-items-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <button type="button" tabIndex={-1} aria-label="Close dialog" className="absolute inset-0 cursor-default bg-black/65 backdrop-blur-xs" onClick={onClose} />
      <motion.form
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-t`}
        onSubmit={send}
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.98 }}
        className="relative grid w-full max-w-[420px] gap-4 rounded-[22px] border border-[var(--border)] bg-[var(--card)] p-6 text-[var(--foreground)] shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h2 id={`${id}-t`} className="text-[20px] font-semibold tracking-[-0.02em]">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="fy-focus grid h-8 w-8 place-items-center rounded-full text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]">
            <X className="h-4 w-4" />
          </button>
        </div>
        {fields.map((f) => (
          <label key={f.name} className="grid gap-1.5 text-[13px] font-medium text-[var(--muted-foreground)]">
            {f.label}
            {f.type === "select" ? (
              <select value={vals[f.name]} onChange={(e) => setVals((v) => ({ ...v, [f.name]: e.target.value }))} className={inputCls}>
                {f.options?.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            ) : (
              <input type={f.type} required min={f.min} value={vals[f.name]} onChange={(e) => setVals((v) => ({ ...v, [f.name]: e.target.value }))} className={inputCls} />
            )}
          </label>
        ))}
        <div className="mt-1 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="fy-ghost fy-focus h-10 rounded-full px-5 text-sm font-semibold">Cancel</button>
          <button type="submit" className="fy-primary fy-focus h-10 rounded-full px-5 text-sm font-semibold">{submit}</button>
        </div>
      </motion.form>
    </motion.div>
  );
}

/* ---------------------------------------------------------------- settings */

interface Profile { name: string; email: string; role: string; tz: string; bio: string; }
type SetTab = "profile" | "notify" | "look";
const SET_TABS: { id: SetTab; label: string; icon: LucideIcon }[] = [
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "notify", label: "Notifications", icon: Bell },
  { id: "look", label: "Appearance", icon: Palette },
];
const ACCENTS: { id: string; label: string; hex: string }[] = [
  { id: "#ffffff", label: "Pure White", hex: "#ffffff" },
  { id: "#e4e4e7", label: "Porcelain", hex: "#e4e4e7" },
  { id: "#bfc2c5", label: "Silver", hex: "#bfc2c5" },
  { id: "#8a8f98", label: "Graphite", hex: "#8a8f98" },
];
const TZS = ["GMT+5:30 · India", "GMT+0 · London", "GMT+1 · Lagos", "GMT−5 · New York"];
const SWITCHES = [
  { t: "Task assigned to me", d: "When someone assigns or shares a task." },
  { t: "Mentions & comments", d: "Replies on items you follow." },
  { t: "Reminders", d: "Ten minutes before scheduled sessions." },
  { t: "Weekly digest", d: "Monday summary of progress." },
];

function SettingsView({
  theme, onTheme, accent, onAccent, weekStart, onWeekStart, profile, onProfile, onToast,
}: {
  theme: Theme; onTheme: (t: Theme) => void; accent: string; onAccent: (hex: string) => void;
  weekStart: 0 | 1; onWeekStart: (w: 0 | 1) => void; profile: Profile; onProfile: (p: Profile) => void; onToast: (msg: string) => void;
}) {
  const [tab, setTab] = useState<SetTab>("look");
  const [draft, setDraft] = useState(profile);
  const [sw, setSw] = useState([true, true, true, false]);
  useEffect(() => setDraft(profile), [profile]);
  const inputCls = "h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-3.5 text-[14px] text-[var(--foreground)] outline-none focus-visible:border-[var(--fy-700)]";
  return (
    <>
      <ViewHead title="Settings" sub="Profile, alerts, and monochrome appearance." id="fy-h-settings" />
      <div className="fy-set">
        <Card className="!p-2" label="Settings sections">
          <div className="grid grid-cols-3 gap-1 md:flex md:flex-col">
            {SET_TABS.map((t) => {
              const on = t.id === tab;
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`fy-focus-in relative flex h-10 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold md:justify-start ${on ? "text-[var(--fy-on-accent)]" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"}`}
                >
                  {on ? <motion.span layoutId="fy-set-pill" className="fy-primary absolute inset-0 rounded-full" /> : null}
                  <Icon className="relative h-4 w-4" />
                  <span className="relative">{t.label}</span>
                </button>
              );
            })}
          </div>
        </Card>
        <Card label="Settings panel">
          {tab === "profile" ? (
            <form onSubmit={(e) => { e.preventDefault(); onProfile(draft); onToast("Profile saved"); }} className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1 text-xs font-medium text-[var(--muted-foreground)]">Name<input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className={inputCls} /></label>
              <label className="grid gap-1 text-xs font-medium text-[var(--muted-foreground)]">Email<input value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} className={inputCls} /></label>
              <label className="grid gap-1 text-xs font-medium text-[var(--muted-foreground)]">Role<input value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value })} className={inputCls} /></label>
              <label className="grid gap-1 text-xs font-medium text-[var(--muted-foreground)]">Time zone<select value={draft.tz} onChange={(e) => setDraft({ ...draft, tz: e.target.value })} className={inputCls}>{TZS.map((z) => <option key={z}>{z}</option>)}</select></label>
              <div className="sm:col-span-2 flex justify-end"><button type="submit" className="fy-primary h-10 rounded-full px-5 text-sm font-semibold">Save changes</button></div>
            </form>
          ) : tab === "notify" ? (
            <ul className="divide-y divide-[var(--border)]">
              {SWITCHES.map((s, i) => (
                <li key={s.t} className="flex items-center justify-between gap-4 py-3.5">
                  <div><p className="text-sm font-semibold">{s.t}</p><p className="text-xs text-[var(--muted-foreground)]">{s.d}</p></div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={sw[i]}
                    onClick={() => setSw((a) => a.map((v, j) => (j === i ? !v : v)))}
                    className={`relative h-7 w-12 rounded-full transition-colors ${sw[i] ? "bg-[var(--fy-700)]" : "border border-[var(--border)] bg-[var(--muted)]"}`}
                  >
                    <motion.span className={`absolute top-1 h-5 w-5 rounded-full ${sw[i] ? "bg-[var(--fy-on-accent)]" : "bg-[var(--foreground)]"}`} animate={{ left: sw[i] ? 24 : 4 }} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="grid gap-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted-foreground)]">Surface Polarity</p>
                <div className="mt-3 flex gap-2.5">
                  {(["dark", "light"] as const).map((m) => (
                    <button key={m} type="button" onClick={() => onTheme(m)} className={`inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-semibold ${theme === m ? "fy-primary" : "fy-ghost"}`}>
                      {m === "dark" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                      {m === "dark" ? "Black" : "White"}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted-foreground)]">Highlight Tone</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {ACCENTS.map((a) => (
                    <button key={a.id} type="button" onClick={() => onAccent(a.hex)} className={`inline-flex h-10 items-center gap-2 rounded-full border pl-2 pr-4 text-sm font-medium ${accent.toLowerCase() === a.hex.toLowerCase() ? "border-[var(--fy-700)] bg-[var(--fy-soft)]" : "border-[var(--border)] bg-[var(--muted)]"}`}>
                      <span className="grid h-6 w-6 place-items-center rounded-full border border-black/15" style={{ background: a.hex }}>
                        {accent.toLowerCase() === a.hex.toLowerCase() ? <Check className="h-3.5 w-3.5 text-[#050505]" strokeWidth={2.5} /> : null}
                      </span>
                      {a.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted-foreground)]">Week starts on</p>
                <div className="mt-3 flex gap-2">
                  {([0, 1] as const).map((w) => (
                    <button key={w} type="button" onClick={() => onWeekStart(w)} className={`h-10 rounded-full px-5 text-sm font-semibold ${weekStart === w ? "fy-primary" : "fy-ghost"}`}>
                      {w === 0 ? "Sunday" : "Monday"}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}

function LockedView({ id }: { id: FullView }) {
  const page = FULL[id];
  const Icon = NAV.find((n) => n.id === id)?.icon ?? Lock;
  return (
    <>
      <ViewHead title={page.title} sub={page.sub} id={`fy-h-${id}`} />
      <Card label={page.title}>
        <div className="fy-hero relative overflow-hidden rounded-2xl p-6">
          <div className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-black/10"><Icon className="h-5 w-5" /></span>
            <h2 className="text-xl font-semibold">{page.title}</h2>
          </div>
          <p className="mt-2 max-w-xl text-sm opacity-75">{page.sub}</p>
        </div>
        <ul className="mt-5 grid gap-3">
          {page.points.map((pt) => (
            <li key={pt} className="flex items-center gap-3 text-sm font-medium">
              <span className="h-2 w-2 rounded-full bg-[var(--fy-700)]" />
              {pt}
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}

/* -------------------------------------------------------------------- shell */

function Sidebar({ view, onGo, workspaceName, openCount, sprintPct }: { view: View; onGo: (v: View) => void; workspaceName: string; openCount: number; sprintPct: number }) {
  const [scope, run] = useAnimate<HTMLSpanElement>();
  const refs = useRef<Partial<Record<View, HTMLButtonElement | null>>>({});

  useLayoutEffect(() => {
    const el = refs.current[view];
    const rail = scope.current;
    if (!el || !rail) return;
    run(rail, { y: el.offsetTop + (el.offsetHeight - 36) / 2, opacity: 1 }, { duration: 0.35, ease: E_INOUT });
  }, [view, run, scope]);

  return (
    <motion.aside
      aria-label="Primary"
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.55, ease: E_OUT }}
      className="fy-scroll hidden h-full w-[232px] flex-none flex-col overflow-y-auto rounded-[24px] border border-[var(--border)] bg-[var(--muted)] pb-4 pt-5 lg:flex xl:w-[252px]"
    >
      <div className="flex items-center gap-3 px-6">
        <Logo className="h-8 w-8 text-[var(--fy-mark)]" />
        <span className="truncate text-[20px] font-semibold tracking-[-0.03em]">{workspaceName}</span>
      </div>
      <div className="relative mt-7">
        <span ref={scope} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 z-[1] h-9 w-[4px] rounded-r-full bg-[var(--fy-700)] opacity-0" />
        {NAV_GROUPS.map((g, gi) => (
          <nav key={g.id} aria-label={g.label} className={gi ? "mt-5" : ""}>
            <p className="px-6 pb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--fy-faint)]">{g.label}</p>
            <ul>
              {g.items.map((n) => {
                const on = n.id === view;
                const Icon = n.icon;
                return (
                  <li key={n.id}>
                    <button
                      ref={(el) => { refs.current[n.id] = el; }}
                      type="button"
                      aria-current={on ? "page" : undefined}
                      onClick={() => onGo(n.id)}
                      className={`fy-focus-in relative flex w-full items-center gap-3 px-6 py-2.5 text-left text-[15px] transition-colors ${on ? "font-semibold text-[var(--foreground)]" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"}`}
                    >
                      <Icon className={`h-[20px] w-[20px] flex-none ${on ? "text-[var(--fy-mark)]" : ""}`} strokeWidth={1.8} />
                      {n.label}
                      {n.id === "tasks" ? (
                        <span className="ml-auto rounded-md bg-[var(--fy-700)] px-[7px] py-0.5 text-[10.5px] font-semibold text-[var(--fy-on-accent)]">{openCount}</span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        ))}
      </div>
      <div className="fy-swirl mx-4 mt-auto rounded-[20px] p-4">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-white text-[#050505]">
          <Flag className="h-3.5 w-3.5" strokeWidth={2.2} />
        </span>
        <p className="mt-3 text-[17px] font-semibold leading-tight">Sprint Progress</p>
        <p className="mt-1 text-xs text-white/70">{openCount} open · {sprintPct}% done</p>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15">
          <motion.div className="h-full origin-left rounded-full bg-white" initial={{ scaleX: 0 }} animate={{ scaleX: sprintPct / 100 }} transition={{ duration: 0.9, ease: E_OUT }} />
        </div>
        <button type="button" onClick={() => onGo("tasks")} className="mt-4 block w-full rounded-full bg-white py-2 text-center text-xs font-semibold text-[#050505] hover:opacity-90">
          Open board
        </button>
      </div>
    </motion.aside>
  );
}

function Tray({ notes, people, onRead, onOpen, onClose, bellRef }: { notes: Notice[]; people: Person[]; onRead: () => void; onOpen: (n: Notice) => void; onClose: () => void; bellRef: RefObject<HTMLButtonElement | null> }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const away = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node) && !bellRef.current?.contains(e.target as Node)) onClose(); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [onClose, bellRef]);
  return (
    <motion.div
      ref={ref}
      role="dialog"
      aria-label="Notifications"
      initial={{ opacity: 0, scale: 0.94, y: -6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: -4 }}
      className="fixed inset-x-3 top-[76px] z-50 rounded-[20px] bg-[var(--card)] p-4 shadow-[var(--fy-pop)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-[calc(100%+12px)] sm:w-[340px]"
    >
      <div className="mb-2.5 flex items-center justify-between">
        <p className="font-semibold">Notifications</p>
        <button type="button" onClick={onRead} className="text-xs font-semibold text-[var(--foreground)] underline-offset-2 hover:underline">Mark all read</button>
      </div>
      <ul className="grid gap-1">
        {notes.map((n) => {
          const p = people.find((x) => x.id === n.who);
          return (
            <li key={n.id}>
              <button type="button" onClick={() => onOpen(n)} className={`flex w-full items-start gap-3 rounded-xl p-2.5 text-left text-xs hover:bg-[var(--muted)] ${n.unread ? "bg-[var(--fy-soft)]" : ""}`}>
                {p ? <Avatar name={p.name} tint={p.tint} size={32} /> : null}
                <span><b className="font-semibold">{p?.name}</b> {n.verb} <b>{n.what}</b> {n.tail}<span className="mt-0.5 block text-[var(--fy-faint)]">{n.ago} ago</span></span>
              </button>
            </li>
          );
        })}
      </ul>
    </motion.div>
  );
}

/* --------------------------------------------------------------- component */

const mailFor = (name: string, ws: string) => `${slug(name.split(" ")[0] ?? "user")}@${slug(ws)}.app`;

export default function FernlyDashboard({
  accent: accentProp = "#ffffff",
  workspaceName = "StudySprint",
  userName = "Noah Castell",
  theme: themeProp = "dark",
  className = "",
}: FernlyDashboardProps) {
  const [theme, setTheme] = useState<Theme>(themeProp);
  const [accent, setAccent] = useState(accentProp);
  const [weekStart, setWeekStart] = useState<0 | 1>(1);
  const [profile, setProfile] = useState<Profile>(() => ({
    name: userName, email: mailFor(userName, workspaceName), role: "Lead", tz: TZS[0], bio: "Focused monochrome workspace.",
  }));
  const [today] = useState(noon);
  const [view, setView] = useState<View>("dashboard");
  const [query, setQuery] = useState("");
  const [tasks, setTasks] = useState<Task[]>(SEED_TASKS);
  const [projects, setProjects] = useState<Project[]>(SEED_PROJECTS);
  const [team, setTeam] = useState<Member[]>(SEED_TEAM);
  const [stats, setStats] = useState<Stats>({ total: 24, ended: 10, running: 12, pending: 2 });
  const [tracker, setTracker] = useState<{ acc: number; since: number | null }>({ acc: 5048, since: null });
  const [meetingAt, setMeetingAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [dialog, setDialog] = useState<DialogKind | null>(null);
  const [toast, setToast] = useState<{ id: number; msg: string } | null>(null);
  const [notes, setNotes] = useState<Notice[]>(NOTICES);
  const [tray, setTray] = useState(false);
  const [fresh, setFresh] = useState<Set<string>>(() => new Set());
  const bellRef = useRef<HTMLButtonElement | null>(null);

  const people = useMemo(() => PEOPLE.map((p) => (p.id === ME ? { ...p, name: profile.name } : p)), [profile.name]);
  const q = query.trim().toLowerCase();
  const isLight = theme === "light";
  const openCount = tasks.filter((t) => t.status !== "done").length;
  const sprintPct = Math.round((tasks.filter((t) => t.status === "done").length / Math.max(tasks.length, 1)) * 100);
  const unread = notes.some((n) => n.unread);

  useEffect(() => {
    if (tracker.since === null && meetingAt === null) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [tracker.since, meetingAt]);

  const elapsed = Math.floor(tracker.acc + (tracker.since !== null ? Math.max(0, now - tracker.since) / 1000 : 0));
  const meetingFor = meetingAt !== null ? Math.floor(Math.max(0, now - meetingAt) / 1000) : null;

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const say = (msg: string) => setToast({ id: Date.now(), msg });
  const go = (v: View) => { setTray(false); setView(v); };

  const onTracker = (a: "toggle" | "stop") => {
    const t = Date.now();
    setNow(t);
    if (a === "toggle") {
      setTracker((s) => (s.since !== null ? { acc: s.acc + (t - s.since) / 1000, since: null } : { acc: s.acc, since: t }));
      return;
    }
    say(elapsed ? `Logged ${hms(elapsed)}` : "Timer is at zero");
    setTracker({ acc: 0, since: null });
  };

  const onMeeting = () => {
    if (meetingAt !== null) { setMeetingAt(null); say("Session ended"); }
    else { const t = Date.now(); setNow(t); setMeetingAt(t); }
  };

  const dialogs: Record<DialogKind, { title: string; submit: string; fields: Field[] }> = {
    project: { title: "New project", submit: "Add project", fields: [{ name: "name", label: "Project name", type: "text", value: "" }, { name: "due", label: "Due date", type: "date", value: iso(dayOffset(today, 14)), min: iso(today) }] },
    member: { title: "Add member", submit: "Add member", fields: [{ name: "name", label: "Full name", type: "text", value: "" }, { name: "task", label: "Working on", type: "text", value: "Onboarding" }] },
    task: { title: "New task", submit: "Add task", fields: [{ name: "title", label: "Task title", type: "text", value: "" }, { name: "tag", label: "Team", type: "select", value: "Frontend", options: TAGS }, { name: "pri", label: "Priority", type: "select", value: "Medium", options: ["High", "Medium", "Low"] }] },
  };

  const submit = (kind: DialogKind, v: Record<string, string>) => {
    setDialog(null);
    if (kind === "project") {
      const name = v.name.trim().slice(0, 60);
      const due = Math.max(0, daysBetween(today, parseIso(v.due || iso(dayOffset(today, 14)))));
      setProjects((p) => [...p, { id: `p${Date.now()}`, name, due, pico: "new" }]);
      setStats((s) => ({ ...s, total: s.total + 1, pending: s.pending + 1 }));
      say(`“${name}” added`);
    } else if (kind === "member") {
      const name = v.name.trim().slice(0, 40);
      setTeam((t) => [...t, { id: `m${Date.now()}`, name, tint: TINTS[t.length % TINTS.length], task: v.task.trim() || "Onboarding", state: "pend" }]);
      say(`${name} added`);
    } else {
      const title = v.title.trim().slice(0, 60);
      const id = `t${Date.now()}`;
      const pri: Pri = v.pri === "High" ? "high" : v.pri === "Low" ? "low" : "med";
      setFresh((f) => new Set(f).add(id));
      setTasks((ts) => [{ id, title, tag: (TAGS.includes(v.tag as Tag) ? v.tag : "Frontend") as Tag, pri, status: "todo", due: 7, who: [ME], prog: 0, notes: 0 }, ...ts]);
      say(`“${title}” added to To do`);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className={`fy-root ${isLight ? "fy-light" : ""} w-full ${className}`} style={{ "--fy-a": accent } as CSSProperties}>
        <style>{STYLE}</style>
        <div className="mx-auto flex min-h-[100dvh] w-full max-w-[100rem] gap-3.5 p-2.5 sm:p-3.5 lg:h-[100dvh] lg:min-h-0 lg:overflow-hidden">
          <Sidebar view={view} onGo={go} workspaceName={workspaceName} openCount={openCount} sprintPct={sprintPct} />
          <div className="flex min-w-0 flex-1 flex-col gap-3 lg:min-h-0">
            <header className="relative z-30 flex items-center gap-2 rounded-[22px] border border-[var(--border)] bg-[var(--muted)] px-3 py-2.5 sm:gap-3 sm:px-4">
              <div className="relative min-w-0 flex-1 sm:max-w-[360px]">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search workspace"
                  className="h-10 w-full rounded-full border border-[var(--border)] bg-[var(--card)] pl-10 pr-4 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--fy-faint)] focus-visible:border-[var(--fy-700)]"
                />
              </div>
              <div className="ml-auto flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTheme(isLight ? "dark" : "light")}
                  aria-label="Toggle black/white surface polarity"
                  className="fy-focus grid h-10 w-10 place-items-center rounded-full border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--fy-soft)]"
                >
                  {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                </button>
                <div className="relative">
                  <button
                    ref={bellRef}
                    type="button"
                    onClick={() => setTray((o) => !o)}
                    aria-label="Notifications"
                    className="fy-focus relative grid h-10 w-10 place-items-center rounded-full border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--fy-soft)]"
                  >
                    <Bell className="h-4 w-4" />
                    {unread ? <span className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-[var(--fy-700)]" /> : null}
                  </button>
                  <AnimatePresence>
                    {tray ? (
                      <Tray
                        notes={notes}
                        people={people}
                        bellRef={bellRef}
                        onClose={() => setTray(false)}
                        onRead={() => setNotes((ns) => ns.map((n) => ({ ...n, unread: false })))}
                        onOpen={(n) => { setNotes((ns) => ns.map((x) => (x.id === n.id ? { ...x, unread: false } : x))); go(n.view); setTray(false); }}
                      />
                    ) : null}
                  </AnimatePresence>
                </div>
                <button type="button" onClick={() => go("settings")} className="fy-focus hidden items-center gap-2.5 rounded-full py-0.5 pl-0.5 pr-2 sm:flex">
                  <Avatar name={profile.name} tint="#f4f4f5" size={38} />
                  <span className="hidden text-left xl:grid">
                    <span className="text-sm font-semibold leading-tight">{profile.name}</span>
                    <span className="text-xs text-[var(--muted-foreground)]">{profile.email}</span>
                  </span>
                </button>
              </div>
            </header>

            <main className="fy-scroll min-w-0 flex-1 rounded-[24px] border border-[var(--border)] bg-[var(--muted)] px-3 pb-20 pt-5 sm:px-5 lg:min-h-0 lg:overflow-y-auto lg:pb-6">
              <AnimatePresence mode="wait">
                <motion.div key={view} variants={viewV} initial="hidden" animate="show" exit="exit" className="lg:flex lg:min-h-full lg:flex-col">
                  {view === "dashboard" ? (
                    <DashboardView q={q} stats={stats} projects={projects} team={team} today={today} elapsed={elapsed} running={tracker.since !== null} meetingFor={meetingFor} onTracker={onTracker} onMeeting={onMeeting} onDialog={setDialog} onGo={go} />
                  ) : view === "tasks" ? (
                    <TasksView q={q} tasks={tasks} setTasks={setTasks} people={people} today={today} fresh={fresh} onDialog={setDialog} onToast={say} />
                  ) : view === "calendar" ? (
                    <CalendarView q={q} people={people} today={today} weekStart={weekStart} />
                  ) : view === "settings" ? (
                    <SettingsView theme={theme} onTheme={setTheme} accent={accent} onAccent={setAccent} weekStart={weekStart} onWeekStart={setWeekStart} profile={profile} onProfile={setProfile} onToast={say} />
                  ) : (
                    <LockedView id={view} />
                  )}
                </motion.div>
              </AnimatePresence>
            </main>
          </div>
        </div>

        <AnimatePresence>
          {dialog ? <Dialog key={dialog} title={dialogs[dialog].title} submit={dialogs[dialog].submit} fields={dialogs[dialog].fields} onClose={() => setDialog(null)} onSubmit={(v) => submit(dialog, v)} /> : null}
        </AnimatePresence>

        <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-[70] flex justify-center px-4">
          <AnimatePresence>
            {toast ? (
              <motion.p key={toast.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} className="rounded-full bg-[var(--fy-700)] px-5 py-2.5 text-sm font-semibold text-[var(--fy-on-accent)] shadow-2xl">
                {toast.msg}
              </motion.p>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}
