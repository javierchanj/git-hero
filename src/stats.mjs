// Pulls everything the hero needs from the GitHub GraphQL API.
async function gql(token, query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `bearer ${token}`, 'content-type': 'application/json', 'user-agent': 'git-hero' },
    body: JSON.stringify({ query, variables }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.errors) throw new Error(`GitHub API ${res.status}: ${JSON.stringify(body.errors ?? body.message ?? body)}`);
  return body.data;
}

export async function fetchStats(login, token, now = new Date()) {
  const { user } = await gql(token, `query($login: String!) { user(login: $login) {
    login createdAt
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, orderBy: {field: STARGAZERS, direction: DESC}) {
      nodes { stargazerCount languages(first: 10, orderBy: {field: SIZE, direction: DESC}) { edges { size node { name } } } }
    } } }`, { login });
  if (!user) throw new Error(`no GitHub user "${login}"`);

  const languages = {};
  let stars = 0;
  for (const repo of user.repositories.nodes) {
    stars += repo.stargazerCount;
    for (const { size, node } of repo.languages.edges) languages[node.name] = (languages[node.name] ?? 0) + size;
  }

  // contributionsCollection spans at most one year, so ask once per year since the account was made
  const days = [], totals = { commits: 0, prs: 0, reviews: 0, issues: 0 };
  for (let y = new Date(user.createdAt).getUTCFullYear(); y <= now.getUTCFullYear(); y++) {
    const to = y === now.getUTCFullYear() ? now.toISOString() : `${y}-12-31T23:59:59Z`;
    const { user: u } = await gql(token, `query($login: String!, $from: DateTime!, $to: DateTime!) { user(login: $login) {
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions totalPullRequestContributions totalPullRequestReviewContributions totalIssueContributions
        contributionCalendar { weeks { contributionDays { date contributionCount } } } } } }`,
      { login, from: `${y}-01-01T00:00:00Z`, to });
    const c = u.contributionsCollection;
    totals.commits += c.totalCommitContributions;
    totals.prs += c.totalPullRequestContributions;
    totals.reviews += c.totalPullRequestReviewContributions;
    totals.issues += c.totalIssueContributions;
    for (const w of c.contributionCalendar.weeks)
      for (const d of w.contributionDays) days.push({ date: d.date, count: d.contributionCount });
  }
  return { login: user.login, createdAt: user.createdAt, days, languages, totals, stars };
}
