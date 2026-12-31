export type IconName =
  | "dashboard"
  | "questions"
  | "courses"
  | "create-course"
  | "analytics"
  | "communities"
  | "ai-help"
  | "debug"
  | "thinktank"
  | "recognition";

export interface NavLinkItem {
  id: string;
  label: string;
  href: string;
  icon?: IconName;
  available?: boolean;
}

export interface CoreModuleItem {
  id: string;
  title: string;
  summary: string;
  icon: IconName;
  href: string;
}

export interface WorkflowStepItem {
  step: string;
  title: string;
  description: string;
}

export const PUBLIC_NAV_LINKS: readonly NavLinkItem[] = [
  { id: "home", label: "Home", href: "/" },
  { id: "explore", label: "Explore", href: "#features" },
  { id: "communities", label: "Communities", href: "/communities" },
  { id: "about", label: "About", href: "#about" },
] as const;

export const APP_SIDEBAR_ITEMS: readonly NavLinkItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    href: "/dashboard",
    icon: "dashboard",
    available: true,
  },
  {
    id: "courses",
    label: "Courses",
    href: "/courses",
    icon: "courses",
    available: true,
  },
  {
    id: "ask-and-answer",
    label: "Ask & Answer",
    href: "/questions",
    icon: "questions",
    available: true,
  },
  {
    id: "communities",
    label: "Communities",
    href: "/communities",
    icon: "communities",
    available: true,
  },
  {
    id: "ai-help",
    label: "AI Help",
    href: "/ai-help",
    icon: "ai-help",
    available: true,
  },
] as const;

export const INSTRUCTOR_SIDEBAR_ITEMS: readonly NavLinkItem[] = [
  {
    id: "instructor-dashboard",
    label: "Dashboard",
    href: "/instructor/dashboard",
    icon: "dashboard",
    available: true,
  },
  {
    id: "instructor-courses",
    label: "My Courses",
    href: "/instructor/courses",
    icon: "courses",
    available: true,
  },
  {
    id: "instructor-create-course",
    label: "Create Course",
    href: "/instructor/courses/new",
    icon: "create-course",
    available: true,
  },
  {
    id: "instructor-analytics",
    label: "Course Analytics",
    href: "/instructor/analytics",
    icon: "analytics",
    available: true,
  },
] as const;

export const CORE_MODULES: readonly CoreModuleItem[] = [
  {
    id: "courses",
    title: "Courses",
    summary: "Structured learning and guided lessons.",
    icon: "courses",
    href: "/courses",
  },
  {
    id: "ask-and-answer",
    title: "Ask & Answer",
    summary: "Ask questions and share explanations.",
    icon: "questions",
    href: "/questions",
  },
  {
    id: "communities",
    title: "Communities",
    summary: "Learn and discuss with others.",
    icon: "communities",
    href: "/communities",
  },
  {
    id: "ai-help",
    title: "AI Help",
    summary: "Get help understanding concepts and solving problems.",
    icon: "ai-help",
    href: "/ai-help",
  },
] as const;

export const HOW_IT_WORKS_STEPS: readonly WorkflowStepItem[] = [
  {
    step: "01",
    title: "Explore a topic.",
    description:
      "Browse structured courses or jump into a subject you want to understand.",
  },
  {
    step: "02",
    title: "Learn and explain.",
    description:
      "Work through lessons, ask questions, and get guided AI help when stuck.",
  },
  {
    step: "03",
    title: "Share and grow.",
    description:
      "Contribute clear explanations in communities and learn alongside others.",
  },
] as const;

export const FOOTER_NAV_COLUMNS = [
  {
    title: "Platform",
    links: [
      { label: "Home", href: "/" },
      { label: "Features", href: "#features" },
      { label: "How It Works", href: "#how-it-works" },
      { label: "Dashboard", href: "/dashboard" },
    ],
  },
  {
    title: "Learning",
    links: [
      { label: "Courses", href: "/courses" },
      { label: "Ask & Answer", href: "/questions" },
      { label: "Communities", href: "/communities" },
      { label: "AI Help", href: "/ai-help" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Login", href: "/login" },
      { label: "Sign Up", href: "/signup" },
    ],
  },
] as const;
