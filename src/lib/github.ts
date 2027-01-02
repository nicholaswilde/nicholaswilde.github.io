interface GitHubRepo {
  name: string;
  stargazers_count: number;
}

let cachedStarsPromise: Promise<Map<string, number>> | null = null;

// ponytail: fetches up to 100*5 repos at build time and falls back silently offline -> paginate via Link header or load gh-stats JSON if repo count exceeds 500
async function fetchAllStars(): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'nicholaswilde.io-build',
  };

  const token = (
    globalThis as { process?: { env?: Record<string, string | undefined> } }
  ).process?.env?.GITHUB_TOKEN;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    for (let page = 1; page <= 5; page++) {
      const response = await fetch(
        `https://api.github.com/users/nicholaswilde/repos?per_page=100&page=${page}&type=owner`,
        {
          headers,
          signal: AbortSignal.timeout(5000),
        },
      );
      if (!response.ok) break;
      const repos = (await response.json()) as GitHubRepo[];
      if (!Array.isArray(repos) || repos.length === 0) break;
      for (const repo of repos) {
        if (repo?.name && typeof repo.stargazers_count === 'number') {
          map.set(repo.name.toLowerCase(), repo.stargazers_count);
        }
      }
      if (repos.length < 100) break;
    }
  } catch {
    // Offline or rate-limited builds gracefully use frontmatter fallback counts.
  }

  return map;
}

export function getRepoStarsMap(): Promise<Map<string, number>> {
  if (!cachedStarsPromise) {
    cachedStarsPromise = fetchAllStars();
  }
  return cachedStarsPromise;
}

export function resolveStars(
  repoUrl: string | undefined,
  fallback: number | undefined,
  map?: Map<string, number>,
): number | undefined {
  if (repoUrl && map) {
    const match = repoUrl.match(/github\.com\/nicholaswilde\/([^/#?]+)/i);
    if (match?.[1]) {
      const live = map.get(match[1].toLowerCase());
      if (typeof live === 'number') return live;
    }
  }
  return fallback;
}
