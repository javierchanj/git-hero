// Pulls everything the hero needs from the GitHub GraphQL API.
async function gql(token, query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `bearer ${token}`, 'content-type': 'application/json', 'user-agent': 'git-hero' },
    body: JSON.stringify({ query, variables }),
  });
  const body = await res.json();
  if (!res.ok || body.errors) throw new Error(`GitHub API: ${JSON.stringify(body.errors ?? body)}`);
  return body.data;
}

export async function fetchStats(login, token, now = new Date()) {
  const { user } = await gql(token, `query($login: String!) { user(login: $login) {
    login createdAt
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, orderBy: {field: PUSHED_AT, direction: DESC}) {
      nodes { languages(first: 10, orderBy: {field: SIZE, direction: DESC}) { edges { size node { name } } } }
    } } }`, { login });
  if (!user) throw new Error(`no GitHub user "${login}"`);

  const languages = {};
  for (const repo of user.repositories.nodes)
    for (const { size, node } of repo.languages.edges) languages[node.name] = (languages[node.name] ?? 0) + size;

  // contributionsCollection spans at most one year, so ask for each year since the account was made
  const days = [];
  for (let y = new Date(user.createdAt).getUTCFullYear(); y <= now.getUTCFullYear(); y++) {
    const to = y === now.getUTCFullYear() ? now.toISOString() : `${y}-12-31T23:59:59Z`;
    const { user: u } = await gql(token, `query($login: String!, $from: DateTime!, $to: DateTime!) { user(login: $login) {
      contributionsCollection(from: $from, to: $to) { contributionCalendar { weeks { contributionDays { date contributionCount } } } } } }`,
      { login, from: `${y}-01-01T00:00:00Z`, to });
    for (const w of u.contributionsCollection.contributionCalendar.weeks)
      for (const d of w.contributionDays) days.push({ date: d.date, count: d.contributionCount });
  }
  return { login: user.login, createdAt: user.createdAt, days, languages };
}
