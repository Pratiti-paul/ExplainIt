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
  detail: string;
  icon: IconName;
  tag: string;
  href?: string;
}

export interface WorkflowStepItem {
  step: string;
  title: string;
  description: string;
}

export const PUBLIC_NAV_LINKS: readonly NavLinkItem[] = [
  { id: "home", label: "Home", href: "/" },
  { id: "explore", label: "Explore", href: "#modules" },
  { id: "communities", label: "Communities", href: "#how-it-works" },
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
    id: "ask-and-answer",
    title: "Ask & Answer",
    summary: "Clear questions met with structured, peer-reviewed explanations.",
    detail:
      "Move beyond quick snippets with thoughtful write-ups that surface assumptions, trade-offs, and mental models.",
    icon: "questions",
    tag: "Q&A",
    href: "/questions",
  },
  {
    id: "communities",
    title: "Communities",
    summary: "Focused study circles organized by discipline, course, and topic.",
    detail:
      "Learn alongside peers working through the same subjects, share curated guides, and build shared clarity.",
    icon: "communities",
    tag: "Spaces",
    href: "/communities",
  },
  {
    id: "ai-help",
    title: "AI Help",
    summary: "Guided reasoning support designed to strengthen your own explanation.",
    detail:
      "Draft, refine, and pressure-test ideas step by step while keeping human understanding at the center.",
    icon: "ai-help",
    tag: "Assisted",
    href: "/ai-help",
  },
  {
    id: "debug-together",
    title: "DebugTogether",
    summary: "Collaborative troubleshooting rooms for real code and thorny bugs.",
    detail:
      "Trace failures methodically, annotate root causes, and turn every fixed defect into reusable knowledge.",
    icon: "debug",
    tag: "Code",
  },
  {
    id: "thinktank",
    title: "ThinkTank",
    summary: "Long-form discussions for architecture, theory, and open problems.",
    detail:
      "Compare competing perspectives in a calm, editorial format built for depth rather than noise.",
    icon: "thinktank",
    tag: "Dialogs",
  },
  {
    id: "profile-recognition",
    title: "Profile & Recognition",
    summary: "A living scholarly record of the ideas you have clarified for others.",
    detail:
      "Showcase verified explanations, helpful reviews, and contributions across the communities you support.",
    icon: "recognition",
    tag: "Reputation",
  },
] as const;

export const HOW_IT_WORKS_STEPS: readonly WorkflowStepItem[] = [
  {
    step: "01",
    title: "Bring a question or concept",
    description:
      "Start with a challenging topic, an unresolved bug, or an idea you want to articulate more clearly.",
  },
  {
    step: "02",
    title: "Explain and refine together",
    description:
      "Write in your own words, receive peer feedback, debug collaboratively, or sharpen drafts with guided AI help.",
  },
  {
    step: "03",
    title: "Verify and build lasting mastery",
    description:
      "Capture vetted explanations inside focused communities so future learners benefit from your clarity.",
  },
] as const;

export const FOOTER_NAV_COLUMNS = [
  {
    title: "Platform",
    links: [
      { label: "Home", href: "/" },
      { label: "Explore Modules", href: "#modules" },
      { label: "How It Works", href: "#how-it-works" },
      { label: "Dashboard", href: "/dashboard" },
    ],
  },
  {
    title: "Learning Spaces",
    links: [
      { label: "Ask & Answer", href: "#modules" },
      { label: "Communities", href: "#modules" },
      { label: "DebugTogether", href: "#modules" },
      { label: "ThinkTank", href: "#modules" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "About ExplainIt", href: "#about" },
      { label: "Editorial Standards", href: "#about" },
      { label: "Community Guidelines", href: "#about" },
      { label: "Help Center", href: "#about" },
    ],
  },
] as const;

export const SOCIAL_PLACEHOLDERS = [
  { id: "github", label: "GitHub" },
  { id: "x", label: "X" },
  { id: "linkedin", label: "LinkedIn" },
  { id: "discord", label: "Discord" },
] as const;
