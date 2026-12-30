export type DashboardActivityKind = "question" | "answer" | "community";

export interface DashboardActivityEvent {
  kind: DashboardActivityKind;
  createdAt: Date;
}

export interface ActivityChartBucket {
  id: string;
  label: string;
  fullLabel: string;
  questions: number;
  answers: number;
  communities: number;
  total: number;
}

export interface DashboardActivitySeries {
  weekly: ActivityChartBucket[];
  monthly: ActivityChartBucket[];
  weeklyTotal: number;
  monthlyTotal: number;
}

export interface RecentActivityItem {
  id: string;
  kind: DashboardActivityKind;
  title: string;
  subtitle: string;
  href: string;
  createdAt: Date;
}

export interface DashboardStats {
  coursesEnrolled: number | null;
  questionsAsked: number | null;
  answersContributed: number | null;
  communitiesJoined: number | null;
}

export interface DashboardData {
  stats: DashboardStats;
  activity: DashboardActivitySeries;
  recentActivity: RecentActivityItem[];
  hasLoadError: boolean;
}
