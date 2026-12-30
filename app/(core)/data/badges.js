// The badges of members' public pages (components/community/Badges.tsx draws
// them). The database decides who has them: private.badges_of() in
// supabase/migrations/20261231120000_member_profiles.sql. `goals` repeats its
// numbers to explain them, one per level: change both.

export const BADGES = [
  // Roles, given by hand (supabase/README.md).
  {
    id: "owner",
    name: /* i18n */ "Founder",
    how: /* i18n */ "Started PhysicsHub.",
  },
  {
    id: "moderator",
    name: /* i18n */ "Moderator",
    how: /* i18n */ "Looks after the community.",
  },
  {
    id: "contributor",
    name: /* i18n */ "Contributor",
    how: /* i18n */ "Had a pull request merged on GitHub.",
  },
  {
    id: "author",
    name: /* i18n */ "Article author",
    how: /* i18n */ "Wrote an article published on the blog.",
  },
  {
    id: "bug_hunter",
    name: /* i18n */ "Bug hunter",
    how: /* i18n */ "Reported a bug that was then fixed.",
  },
  {
    id: "supporter",
    name: /* i18n */ "Supporter",
    how: /* i18n */ "Supports PhysicsHub on Ko-fi.",
  },
  // Earned.
  {
    id: "early",
    name: /* i18n */ "First light",
    how: /* i18n */ "Joined before April 2027.",
  },
  {
    id: "experimenter",
    name: /* i18n */ "Experimenter",
    how: /* i18n */ "Simulations with a preset published",
    goals: [1, 5, 15],
  },
  {
    id: "attractor",
    name: /* i18n */ "Attractor",
    how: /* i18n */ "Likes received",
    goals: [10, 50, 250],
  },
  {
    id: "chain_reaction",
    name: /* i18n */ "Chain reaction",
    how: /* i18n */ "Remixes made by others",
    goals: [1, 5, 25],
  },
  {
    id: "resonance",
    name: /* i18n */ "Resonance",
    how: /* i18n */ "Days in a row with a simulation",
    goals: [7, 30, 100],
  },
];

export const badgeById = Object.fromEntries(
  BADGES.map((badge) => [badge.id, badge])
);
