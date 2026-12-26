import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const CONFIG_PATH = path.join(ROOT, 'profile', 'config.json');
const OUTPUT_DIR = path.join(ROOT, 'profile', 'data');
const OUTPUT_PATH = path.join(OUTPUT_DIR, 'github.json');

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatGmt7(isoString) {
  const d = new Date(isoString);
  const gmt7 = new Date(d.getTime() + 7 * 60 * 60 * 1000);
  const day = String(gmt7.getUTCDate()).padStart(2, '0');
  const mon = MONTHS[gmt7.getUTCMonth()];
  const year = gmt7.getUTCFullYear();
  const hh = String(gmt7.getUTCHours()).padStart(2, '0');
  const mm = String(gmt7.getUTCMinutes()).padStart(2, '0');
  return `${day} ${mon} ${year} ${hh}:${mm} GMT+7`;
}

function computeStreaks(weeks) {
  const days = weeks.flatMap((w) => w.contributionDays);
  if (days.length === 0) {
    return {
      totalContributions: 0,
      currentStreak: { length: 0, start: null, end: null },
      longestStreak: { length: 0, start: null, end: null }
    };
  }

  let longest = { length: 0, start: null, end: null };
  let runLen = 0;
  let runStart = null;

  for (const day of days) {
    if (day.contributionCount > 0) {
      if (runLen === 0) runStart = day.date;
      runLen += 1;
      if (runLen >= longest.length) {
        longest = { length: runLen, start: runStart, end: day.date };
      }
    } else {
      runLen = 0;
      runStart = null;
    }
  }

  // Current streak: include today if > 0; otherwise check ending yesterday.
  let idx = days.length - 1;
  if (days[idx].contributionCount === 0 && idx > 0 && days[idx - 1].contributionCount > 0) {
    idx -= 1;
  }

  let curLen = 0;
  let curEnd = null;
  let curStart = null;
  while (idx >= 0 && days[idx].contributionCount > 0) {
    if (curLen === 0) curEnd = days[idx].date;
    curStart = days[idx].date;
    curLen += 1;
    idx -= 1;
  }

  return {
    currentStreak: { length: curLen, start: curStart, end: curEnd },
    longestStreak: longest
  };
}

async function graphql(token, query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'ToiLaConCa-profile-cards'
    },
    body: JSON.stringify({ query, variables })
  });

  if (!res.ok) {
    throw new Error(`GitHub GraphQL HTTP ${res.status}: ${await res.text()}`);
  }
  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(`GitHub GraphQL errors: ${JSON.stringify(json.errors)}`);
  }
  return json.data;
}

const PROFILE_QUERY = `
query($login: String!) {
  user(login: $login) {
    login
    followers {
      totalCount
    }
    pullRequests {
      totalCount
    }
    issues {
      totalCount
    }
    contributionsCollection {
      totalCommitContributions
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            weekday
            contributionCount
            contributionLevel
          }
        }
      }
    }
    pinnedItems(first: 4, types: REPOSITORY) {
      nodes {
        ... on Repository {
          name
          nameWithOwner
          url
          description
          isPrivate
          isFork
          stargazerCount
          forkCount
          updatedAt
          primaryLanguage {
            name
            color
          }
          repositoryTopics(first: 3) {
            nodes {
              topic {
                name
              }
            }
          }
        }
      }
    }
    repositories(
      first: 100
      ownerAffiliations: OWNER
      privacy: PUBLIC
      orderBy: { field: PUSHED_AT, direction: DESC }
    ) {
      totalCount
      nodes {
        name
        nameWithOwner
        url
        description
        isFork
        stargazerCount
        forkCount
        updatedAt
        pushedAt
        primaryLanguage {
          name
          color
        }
        repositoryTopics(first: 3) {
          nodes {
            topic {
              name
            }
          }
        }
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
        defaultBranchRef {
          name
          target {
            ... on Commit {
              history(first: 12) {
                nodes {
                  oid
                  messageHeadline
                  committedDate
                  author {
                    user {
                      login
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
}
`;

function mapRepo(repo) {
  return {
    name: repo.name,
    url: repo.url,
    description: repo.description || 'No description provided.',
    language: repo.primaryLanguage?.name || null,
    languageColor: repo.primaryLanguage?.color || null,
    tags: (repo.repositoryTopics?.nodes || [])
      .map((n) => n?.topic?.name)
      .filter(Boolean)
      .slice(0, 3),
    stars: repo.stargazerCount || 0,
    forks: repo.forkCount || 0,
    updatedAt: repo.updatedAt
  };
}

async function main() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    console.log('No GITHUB_TOKEN found. Skipping GitHub API fetch (render will use sample data if no cached data exists).');
    process.exit(0);
  }

  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const login = config.username;

  console.log(`Fetching GitHub data for ${login}...`);
  const data = await graphql(token, PROFILE_QUERY, { login });
  const user = data.user;
  if (!user) {
    throw new Error(`GitHub user "${login}" not found.`);
  }

  const allRepos = (user.repositories?.nodes || []).filter(Boolean);
  const ownedNonForkRepos = allRepos.filter((r) => !r.isFork);

  // Aggregate stars and language sizes across owned public non-fork repos
  let totalStars = 0;
  const langMap = new Map();

  for (const repo of ownedNonForkRepos) {
    totalStars += repo.stargazerCount || 0;
    for (const edge of repo.languages?.edges || []) {
      const name = edge.node.name;
      const existing = langMap.get(name) || { name, color: edge.node.color, size: 0 };
      existing.size += edge.size;
      langMap.set(name, existing);
    }
  }

  const languages = [...langMap.values()]
    .sort((a, b) => b.size - a.size)
    .map((l) => ({ ...l }));

  // Pinned repos (public only), falling back to starred/updated non-fork repos excluding profile repo
  const profileRepoFull = `${login}/${login}`.toLowerCase();
  const pinnedPublic = (user.pinnedItems?.nodes || [])
    .filter((r) => r && !r.isPrivate)
    .map(mapRepo);

  const fallbackRepos = ownedNonForkRepos
    .filter((r) => r.nameWithOwner.toLowerCase() !== profileRepoFull)
    .sort((a, b) => (b.stargazerCount - a.stargazerCount) || (new Date(b.updatedAt) - new Date(a.updatedAt)))
    .map(mapRepo);

  const projects = [];
  const seenNames = new Set();
  for (const repo of [...pinnedPublic, ...fallbackRepos]) {
    if (projects.length >= 4) break;
    if (seenNames.has(repo.name)) continue;
    seenNames.add(repo.name);
    projects.push(repo);
  }

  // Extract 6 most recent public commits across repositories (excluding automated card updates)
  const commitPool = [];
  const seenOid = new Set();

  for (const repo of allRepos) {
    const branch = repo.defaultBranchRef?.name;
    const history = repo.defaultBranchRef?.target?.history?.nodes || [];
    if (!branch) continue;

    for (const commit of history) {
      if (!commit || seenOid.has(commit.oid)) continue;
      const headline = (commit.messageHeadline || '').trim();
      if (!headline) continue;
      if (headline.toLowerCase().startsWith('chore: update profile cards')) continue;

      // Prefer user's own commits if author login is resolved, skip obvious bots
      const authorLogin = commit.author?.user?.login?.toLowerCase();
      if (authorLogin && authorLogin !== login.toLowerCase() && authorLogin.endsWith('[bot]')) continue;
      if (authorLogin && authorLogin !== login.toLowerCase() && repo.isFork) continue;

      seenOid.add(commit.oid);
      commitPool.push({
        sha: commit.oid.slice(0, 7),
        repoBranch: `${repo.name}/${branch}`,
        message: headline,
        committedDate: commit.committedDate,
        timestamp: formatGmt7(commit.committedDate)
      });
    }
  }

  commitPool.sort((a, b) => new Date(b.committedDate) - new Date(a.committedDate));
  const recentCommits = commitPool.slice(0, 6);

  // Calendar and streaks
  const calendar = user.contributionsCollection.contributionCalendar;
  const streaks = computeStreaks(calendar.weeks);

  const output = {
    fetchedAt: new Date().toISOString(),
    username: user.login,
    stats: {
      commits: user.contributionsCollection.totalCommitContributions || 0,
      prs: user.pullRequests?.totalCount || 0,
      issues: user.issues?.totalCount || 0,
      stars: totalStars,
      repos: user.repositories?.totalCount || 0,
      followers: user.followers?.totalCount || 0
    },
    calendar: {
      totalContributions: calendar.totalContributions,
      weeks: calendar.weeks
    },
    streaks,
    languages,
    projects,
    recentCommits
  };

  await fs.mkdir(OUTPUT_DIR, { recursive: true });
  await fs.writeFile(OUTPUT_PATH, JSON.stringify(output, null, 2), 'utf8');
  console.log(`Saved ${OUTPUT_PATH} (${recentCommits.length} commits, ${languages.length} languages, ${projects.length} projects).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
