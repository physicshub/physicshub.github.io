// Words of /contribute that the page, its metadata, its JSON-LD and llms.txt share.
export const DESCRIPTION =
  "Contribute to PhysicsHub, an open-source physics project in JavaScript: run it locally, build a simulation, fix an issue and open your first pull request.";

export const SETUP = [
  {
    title: /* i18n */ "Copy the repository",
    body: /* i18n */ "Install Git and Node.js 24 or later. Press Fork on GitHub, then clone your copy.",
    code: `git clone https://github.com/YOUR-USERNAME/physicshub.github.io.git
cd physicshub.github.io`,
  },
  {
    title: /* i18n */ "Start the site",
    body: /* i18n */ "It opens at localhost:3000 and updates while you write. There is nothing to configure: without keys, accounts and presets are simply off.",
    code: `npm install
npm run dev`,
  },
  {
    title: /* i18n */ "Make a branch",
    body: /* i18n */ "Keep one change in each branch: it is easier to review.",
    code: "git switch -c wave-tank",
  },
];

export const FAQ = [
  {
    q: /* i18n */ "Can I contribute to PhysicsHub as a beginner?",
    a: /* i18n */ "Yes. A first pull request can be a corrected sentence or a translated line. If you get stuck, ask on Discord.",
  },
  {
    q: /* i18n */ "Which languages and libraries does PhysicsHub use?",
    a: /* i18n */ "JavaScript and TypeScript, with Next.js, React and Tailwind CSS. The simulations are drawn with p5.js and run on our own physics engine.",
  },
  {
    q: /* i18n */ "Do I need to know physics to contribute?",
    a: /* i18n */ "Only for simulations and articles. For the interface, the translations and the rest of the code you don't need it.",
  },
  {
    q: /* i18n */ "Can I contribute without writing code?",
    a: /* i18n */ "Yes. You can translate the site, write an article, suggest a simulation or report a mistake.",
  },
  {
    q: /* i18n */ "Which licence covers my contribution?",
    a: /* i18n */ "The MIT licence, like the rest of the project. Anyone can use, change and share the code for free.",
  },
];
