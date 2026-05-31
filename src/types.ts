export interface GithubMetrics {
  username: string;
  name: string | null;
  avatar: string;
  bio: string | null;
  followers: number;
  following: number;
  repoCount: number;
  stars: number;
  languages: string[];
  commitGap: number;
  readmeScore: number;
  abandonedRepos: number;
  worstRepoName: string;
  forkCount: number;
  totalSize: number;
  healthScore: number;
  recentCommits: number;
  topDay: string;
  eventCount: number;
  contributionData: Record<string, number>; // date -> count for heatmap
  createdAt: string;
  topRepos: { name: string; stars: number; language: string | null; description: string | null }[];
}

export type ScanStatus = 'idle' | 'fetching_github' | 'diagnosing' | 'complete' | 'error';

export type AppMode = 'solo' | 'compare';

export interface CompareResult {
  metricsA: GithubMetrics;
  metricsB: GithubMetrics;
  verdict: string;
}
