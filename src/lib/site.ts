/** Facts used in more than one place, plus the career history from the resume. */

export const site = {
  name: "Colton Spahmer",
  description:
    "Colton Spahmer is a network engineer in New York who builds AI agents that run a homelab, and makes art, music and 3D prints.",
  /**
   * There is no email address on the site on purpose: scrapers harvest them.
   * Contact goes through LinkedIn.
   */
  linkedin: "https://linkedin.com/in/coltonspahmer",
  github: "https://github.com/unorthabox",
  resume: "/resume.pdf",
} as const;

export const nav = [
  { label: "Networking", href: "/#networking" },
  { label: "Projects", href: "/#projects" },
  { label: "About", href: "/#about" },
  { label: "Resume", href: site.resume },
];

/** Ports on the upper panel of the home page. Eight fit; keep them short. */
export const skills = ["BGP", "OSPF", "VLANS", "CIENA", "CISCO", "RAD", "WAN", "LAN"];

/** Ports on the lower panel. Each is a link. Eight fit, seven letters at most. */
export const ports = [
  { label: "HOMELAB", name: "The homelab", href: "/work/homelab/" },
  { label: "AGENTS", name: "Mission Control and its agents", href: "/work/mission-control/" },
  { label: "PAINT", name: "Paint", href: "/#made" },
  { label: "SCULPT", name: "Sculpture", href: "/#made" },
  { label: "MOSAICS", name: "Mosaics", href: "/#made" },
  { label: "MUSIC", name: "Music", href: "/#made" },
  { label: "PRINTS", name: "3D prints", href: "/#made" },
  { label: "ROBOTS", name: "Robots", href: "/#made" },
];

export const strengths = [
  {
    title: "Making vendors work together",
    text: "I integrated RAD hardware into Ciena and Cisco networks across 50 to 100+ client sites, and was the subject-matter expert for the Megaplex-4100 and Megaplex-1.",
  },
  {
    title: "Building Ethernet and WAN circuits",
    text: "I engineered and deployed circuits to enterprise requirements on ETX-series and Megaplex platforms, legacy MP-2100, and AirMux wireless links.",
  },
  {
    title: "Getting service back",
    text: "I diagnose outages, drive the escalation and stay the main technical contact until there is a fix, for carriers and enterprise clients.",
  },
];

export const jobs = [
  { years: "2026 to now", title: "NOC Technician", org: "FirstLight Fiber" },
  { years: "2023 to 2025", title: "Network Engineer", org: "RAD Data Communications" },
  { years: "2022 to 2023", title: "Repair Technician II", org: "FirstLight Fiber" },
  { years: "2021 to 2022", title: "Technical Support Associate II", org: "WyreStorm" },
  { years: "2017 to 2020", title: "Programmer and Installer", org: "Xssentials" },
  { years: "2014 to 2015", title: "After Hours Trouble Resolution Specialist II", org: "EarthLink Business" },
];

/** Things without a page of their own yet. */
export const made = [
  { title: "Paint, plaster and grout", text: "Paintings, sculpture and mosaics." },
  { title: "Music", text: "Tracks I write and produce." },
  { title: "3D prints", text: "Objects I model and print, watched over by my own printer monitor." },
  { title: "Robots", text: "The newest one. I'm learning it as I go." },
];
