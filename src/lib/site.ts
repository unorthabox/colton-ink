/** Facts used in more than one place, plus the text of each section. */

export const site = {
  name: "Colton Spahmer",
  description:
    "Colton Spahmer is a network engineer in New York. His resume and side projects, inside a small pixel art dungeon game.",
  /**
   * There is no email address on the site on purpose: scrapers harvest them.
   * Contact goes through LinkedIn.
   */
  linkedin: "https://linkedin.com/in/coltonspahmer",
  github: "https://github.com/unorthabox",
  resume: "/resume.pdf",
} as const;

/** The five sections. Each has a menu link and a gold block in the game, and the
    ids are also used in scripts/quest.js. */
export const sections = [
  { id: "about", label: "About me" },
  { id: "resume", label: "Resume" },
  { id: "projects", label: "Side projects" },
  { id: "models", label: "3D models" },
  { id: "games", label: "Games" },
] as const;

export const jobs = [
  { years: "2026 to now", title: "NOC Technician", org: "FirstLight Fiber" },
  { years: "2023 to 2025", title: "Network Engineer", org: "RAD Data Communications" },
  { years: "2022 to 2023", title: "Repair Technician II", org: "FirstLight Fiber" },
  { years: "2021 to 2022", title: "Technical Support Associate II", org: "WyreStorm" },
  { years: "2017 to 2020", title: "Programmer and Installer", org: "Xssentials" },
  { years: "2014 to 2015", title: "After Hours Trouble Resolution Specialist II", org: "EarthLink Business" },
];

export const projects = [
  {
    title: "The homelab",
    text: "A Proxmox host where every service lives in its own container, and AI agents get a safe place to break things.",
  },
  { title: "Printer monitor", text: "My own watcher for the 3D printer. It runs in the lab next to everything else." },
  { title: "Robots", text: "The newest one. I am learning it as I go." },
];

/** Shown in this order. A game on this site gets a path, one elsewhere a full address. */
export const games = [
  {
    title: "Snackbox",
    href: "/snackbox/",
    text: "Party games for the couch. The TV shows the game and phones are the controllers.",
  },
];
