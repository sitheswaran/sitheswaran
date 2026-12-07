// All content below is taken from https://sithes.framer.website/ (inspected 2026-12-05)
// or from the brief supplied by Sitheswaran. Nothing here is invented.
// Images are hot-linked from the original Framer CDN (the owner's own assets).

import { siFramer, siCursor, siV0 } from "simple-icons";

// Official brand marks from the Simple Icons project (bundled, no network),
// rendered in the site's light text colour so monochrome marks read on dark.
const brand = (si, color = "#F2F0E9") =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="${color}" d="${si.path}"/></svg>`
  )}`;

const img = (id, size = 1024) =>
  `https://framerusercontent.com/images/${id}?scale-down-to=${size}`;
const icon = (id) => `https://framerusercontent.com/images/${id}`;

export const SOURCE_PORTFOLIO = "https://sithes.framer.website/";

// ✏️ EDIT: your full Behance profile URL (placeholder until you replace it).
export const BEHANCE_PROFILE_URL = "https://www.behance.net/your-profile";
// ✏️ EDIT: canonical address of this portfolio.
export const SITE_URL = "https://sitheswaran-portfolio.vercel.app/";

export const profile = {
  name: "Sitheswaran P.",
  shortName: "Sitheswaran",
  role: "UI/UX Designer",
  supportingRoles: ["Product Designer", "Web Designer", "Visual Designer", "Frontend Developer"],
  tagline: "Beyond the Interface.",
  description:
    "Designing meaningful digital experiences through research, creativity, interaction and technology.",
  journeyLine: "Designing meaningful digital experiences through creativity, research and technology.",
  location: "Chennai",
  status: "Open to new roles",
  portrait: img("h9AwXgAE77dZZslJhnLrpKO4ubc.png"),
  // Studio photo supplied by Sitheswaran (public/images).
  photo: `${import.meta.env.BASE_URL}images/sitheswaran-portrait.webp`,
  email: "sitheswaransara@gmail.com",
  linkedin: "https://www.linkedin.com/in/sitheswaran-p-64b97b24a/",
  // No Behance profile URL exists on the source portfolio; this is the FuelBook gallery it links to.
  behance: "https://www.behance.net/gallery/255267517/FuelBook-Smart-Fuel-Booking-App",
  behanceProfile: BEHANCE_PROFILE_URL,
  portfolio: SOURCE_PORTFOLIO,
  resume: "https://drive.google.com/file/d/1UgyNf_hhQSVBUlIiVTL4uwMiDlxImOfU/view?usp=sharing",
};

export const highlights = [
  { value: "3+", label: "Years designing digital products" },
  { value: "4+", label: "Product modules on one design system" },
  { value: "3", label: "Companies across design & development" },
];

export const domains = ["SaaS", "Blockchain & Web3", "AI products", "Web & mobile"];

export const about = {
  kicker: "01 / About me",
  headline: "I make complex ideas feel effortless.",
  intro:
    "I’m a UI/UX & Web Designer with 3+ years of experience creating digital experiences for SaaS, blockchain, and web products.",
  approach:
    "My approach combines user-centered thinking, visual craft, and technical understanding. I turn complex requirements into clear user flows, meaningful interactions, and responsive, development-friendly interfaces.",
  quote: "I use AI as a design partner, not a replacement for design thinking.",
  years: "3+",
  pillars: [
    {
      title: "Understanding user problems",
      text: "User research, requirement understanding and user flows come first — the end-to-end UX process starts with the problem.",
    },
    {
      title: "Meaningful experiences",
      text: "Wireframing, prototyping, UI design and usability testing turn business requirements and user needs into simple, intuitive solutions.",
    },
    {
      title: "Scalable design systems",
      text: "Reusable Figma components with Auto Layout and Variables keep UI patterns consistent across product modules.",
    },
    {
      title: "Responsive digital products",
      text: "Responsive web and mobile experiences, informed by hands-on front-end development.",
    },
    {
      title: "Working with teams",
      text: "Comfortable collaborating with product managers, developers, QA teams and stakeholders in Agile environments.",
    },
  ],
  specialization: [
    "UX/UI Design",
    "Web & Mobile Applications",
    "SaaS Platforms",
    "Dashboard & Data Visualization",
    "Responsive Design",
    "Prototyping",
    "AI-Enhanced UX",
    "User-Centered Design",
    "Usability & Interaction Design",
  ],
};

// Tool logos — all authentic marks:
//  • framerusercontent: the logos already used on sithes.framer.website
//  • brand(): official Simple Icons marks (Framer, Cursor, v0)
//  • official app icon: Google Stitch (gstatic favicon, saved locally in public/logos so WebGL can use it)
//  • Figma Make is a Figma product and uses Figma's mark (as figma.com/make does)
// UX capabilities are practices, not products, so they use line pictograms.
// Tool details are limited to what the source portfolio states (FuelBook case
// study, About section, experience entries). Tools without a sourced use show
// only their category.
const FB = "FuelBook case study";
export const skillGroups = [
  {
    id: "design",
    label: "Design",
    blurb: "From exploration to polished interfaces",
    tools: [
      { name: "Figma", icon: icon("ndJdbHWUXq09pSz8dDyf9tbZjg.svg"), detail: "Reusable components with Auto Layout and Variables across 4+ product modules (Appstars)." },
      { name: "Adobe XD", icon: icon("eaFfwxnwKbL90wBbIDRS36sfbw.svg") },
      { name: "Photoshop", icon: icon("yMnuqn2Jbl8oikmX4FYFv7BZI.svg") },
      { name: "Illustrator", icon: icon("u3DR1sX00jAjt0aYXfTMTMQ0.svg") },
      { name: "Framer", icon: brand(siFramer), detail: "The original portfolio is built and hosted on Framer." },
    ],
  },
  {
    id: "dev",
    label: "Development",
    blurb: "Responsive interfaces, built with care",
    tools: [
      { name: "HTML", icon: icon("QUMZjLBEaefCugbhkaTAFcprOWQ.svg"), detail: "Responsive pages translated from Figma designs (Kiluvai Tech, Fabevy Tech)." },
      { name: "CSS", icon: icon("CPCoZIHh5IhKplr3oPeQOTLRy4A.svg"), detail: "Responsive layouts and reusable UI elements (Kiluvai Tech, Fabevy Tech)." },
      { name: "JavaScript", icon: icon("3YUFaml8g79aRw4dzohAaJUHOE.svg"), detail: "Functional interfaces for client websites (Kiluvai Tech, Fabevy Tech)." },
      { name: "Bootstrap", icon: icon("Rpbk4uBQ2LjT3HXHWIbjmrtdo.svg"), detail: "Responsive landing pages and product pages (Kiluvai Tech)." },
      { name: "WordPress", icon: icon("KofbhlEJQFv0k18QVWdkxDLuV8k.svg"), detail: "Built and customized WordPress websites (Kiluvai Tech)." },
    ],
  },
  {
    id: "ai",
    label: "AI Tools",
    blurb: "AI as a design partner, not a replacement",
    tools: [
      { name: "Claude", icon: icon("gR5zzenMQFvcSyb38Xu1yosJUk.svg"), mono: true, detail: `Research support, idea exploration and problem identification (${FB}).` },
      { name: "ChatGPT", icon: icon("iWmyxe16DJCDCdzFvgTfcx3oRUA.svg"), mono: true, detail: `User flows, feature ideas and UX scenarios (${FB}).` },
      { name: "Figma Make", icon: icon("ndJdbHWUXq09pSz8dDyf9tbZjg.svg"), detail: `Exploring UI concepts and layouts (${FB}).` },
      { name: "Google Stitch", icon: `${import.meta.env.BASE_URL}logos/google-stitch.png`, appIcon: true },
      { name: "Cursor", icon: brand(siCursor) },
      { name: "v0", icon: brand(siV0) },
    ],
  },
  {
    id: "ux",
    label: "UX Skills",
    blurb: "The process behind every interface",
    tools: [
      { name: "Research", glyph: "research", detail: "User research and requirement understanding start every project." },
      { name: "User Flows", glyph: "flows", detail: "End-to-end flows for dashboards, token platforms and chat systems (Appstars)." },
      { name: "Wireframes", glyph: "wireframe", detail: "Wireframes for dashboards, token platforms and LLM chat systems (Appstars)." },
      { name: "Prototyping", glyph: "prototype", detail: "Interactive prototypes for product dashboards and AI products (Appstars)." },
      { name: "Design Systems", glyph: "system", detail: "Reusable Figma components keeping UI patterns consistent across modules." },
      { name: "Usability Testing", glyph: "testing", detail: "Part of the end-to-end process: wireframing, prototyping, UI and usability testing." },
    ],
  },
];

// Only FuelBook has a published case study on the source portfolio.
// The other five cards on the source link to an unfinished CMS route, so their
// descriptions are limited to what their published titles state.
// ---------------------------------------------------------------------------
// Case studies. Every project shares one structure (documented below).
// Text in [square brackets] is a placeholder for you to replace — nothing in
// those fields is invented. Set `published: false` to hide a project from the
// carousel, the 3D gallery and the case-study pages.
//
// caseStudy: {
//   overview:   { problem, role, timeline, tools: string[] }
//   research:   string[]            — research methods / key insights
//   notes:      string[]            — optional extra paragraphs for Research
//   userFlow:   string[]            — ordered steps
//   wireframes: { src, alt }[]      — empty → a placeholder box is shown
//   screens:    { src, alt }[]      — final UI screens gallery
//   outcome:    string              — outcome / what you learned
// }
// ---------------------------------------------------------------------------
const TODO = (what) => `[Add: ${what}]`;
const draftCase = (title, cover) => ({
  overview: { problem: TODO("problem statement"), role: TODO("your role"), timeline: TODO("timeline"), tools: [TODO("tools used")] },
  research: [TODO("research method or key insight"), TODO("research method or key insight")],
  userFlow: [TODO("first step"), TODO("next step"), TODO("final step")],
  wireframes: [],
  screens: [{ src: cover, alt: `${title} — final UI screens` }],
  outcome: TODO("outcome / what you learned"),
});

const allProjects = [
  {
    slug: "fuelbook",
    index: "01",
    title: "Boost FuelBook",
    subtitle: "Smart Fuel Booking App",
    category: "Mobile App · UX Concept",
    image: img("AjaeCVC2TLF6ZyPsbGT3HfJeXY.png", 2048),
    description:
      "A smart fuel booking experience designed to make refueling simpler, faster and more convenient — find nearby stations, pre-book fuel, pick a time slot and verify the booking with a QR code.",
    detail: {
      status: "Work in progress",
      flow: [
        "Find Station",
        "Select Fuel Station",
        "Book Fuel",
        "Choose Time Slot",
        "Booking Confirmation",
        "QR Code",
        "Navigate to Station",
        "QR Verification",
        "Fuel Filling",
      ],
      research: [
        "User Problems & Pain Points",
        "Target Users",
        "User Needs & Goals",
        "User Persona",
        "Competitive Analysis",
        "User Journey",
        "User Flow",
        "Feature Prioritization",
      ],
      process:
        "AI-assisted research with Claude and ChatGPT for problem identification, user flows and UX scenarios; UI explored in Figma and Figma Make.",
      direction:
        "A dark, premium visual language with yellow accents inspired by energy and fuel stations, clean mobile interfaces, QR-based verification and time-slot booking.",
      tools: ["Figma", "Figma Make", "Claude", "ChatGPT"],
      journey: ["Find station", "Book fuel", "Pick a time slot", "Scan QR", "Fill up"],
    },
    published: true,
    caseStudy: {
      overview: {
        problem: TODO("problem statement — what made refuelling slow or frustrating"),
        role: TODO("your role"),
        timeline: TODO("timeline"),
        tools: ["Figma", "Figma Make", "Claude", "ChatGPT"],
      },
      research: [
        "User Problems & Pain Points",
        "Target Users",
        "User Needs & Goals",
        "User Persona",
        "Competitive Analysis",
        "User Journey",
        "User Flow",
        "Feature Prioritization",
      ],
      notes: [
        "AI-assisted research with Claude and ChatGPT for problem identification, user flows and UX scenarios; UI explored in Figma and Figma Make.",
        "A dark, premium visual language with yellow accents inspired by energy and fuel stations, clean mobile interfaces, QR-based verification and time-slot booking.",
      ],
      userFlow: [
        "Find Station",
        "Select Fuel Station",
        "Book Fuel",
        "Choose Time Slot",
        "Booking Confirmation",
        "QR Code",
        "Navigate to Station",
        "QR Verification",
        "Fuel Filling",
      ],
      wireframes: [],
      screens: [{ src: img("AjaeCVC2TLF6ZyPsbGT3HfJeXY.png", 2048), alt: "Boost FuelBook — booking screens on a phone" }],
      outcome: TODO("outcome / what you learned"),
    },
    links: [
      {
        label: "View on Behance",
        href: "https://www.behance.net/gallery/255267517/FuelBook-Smart-Fuel-Booking-App",
      },
    ],
  },
  {
    slug: "wah-wah",
    index: "02",
    title: "Wah Wah",
    subtitle: "Smart POS & Kitchen Operations",
    category: "Product Design · POS",
    image: img("OLXs2WhM2yzUK7lbjpTYgeXvI.png", 2048),
    description: "Smart POS & kitchen operations — product interface design.",
    published: true,
    caseStudy: draftCase("Wah Wah", img("OLXs2WhM2yzUK7lbjpTYgeXvI.png", 2048)),
  },
  {
    slug: "lern360",
    index: "03",
    title: "LERN360",
    subtitle: "The Future of Decentralized Learning",
    category: "Web3 · Learning Platform",
    image: img("UbMLSnLaRvcRpz3qLgMJik1XKc.png", 2048),
    description: "A decentralized learning platform — product interface design.",
    published: true,
    caseStudy: draftCase("LERN360", img("UbMLSnLaRvcRpz3qLgMJik1XKc.png", 2048)),
  },
  {
    slug: "rwa",
    index: "04",
    title: "RWA Tokenization",
    subtitle: "Platform",
    category: "Web3 · Tokenization",
    image: img("7tybbtnqMkL4qI52NeHcuEtA.png", 2048),
    description: "A real-world-asset tokenization platform — product interface design.",
    published: true,
    caseStudy: draftCase("RWA Tokenization", img("7tybbtnqMkL4qI52NeHcuEtA.png", 2048)),
  },
  {
    slug: "pawmate",
    index: "05",
    title: "PawMate",
    subtitle: "Smart Pet Care Mobile App",
    category: "Mobile App",
    image: img("nu9aQJJtnaWS77aMmwPmsiYBIXY.png", 2048),
    description: "A smart pet care mobile app — UI/UX design.",
    published: true,
    caseStudy: draftCase("PawMate", img("nu9aQJJtnaWS77aMmwPmsiYBIXY.png", 2048)),
  },
  {
    slug: "nexa",
    index: "06",
    title: "NEXA",
    subtitle: "Smart Digital Wallet App",
    category: "Mobile App · Fintech",
    image: img("IvpI2Hg2y5CYZkUn0u5huw7gLr0.png", 2048),
    description: "A smart digital wallet app — UI/UX design.",
    published: true,
    caseStudy: draftCase("NEXA", img("IvpI2Hg2y5CYZkUn0u5huw7gLr0.png", 2048)),
  },
];

/** Published projects only, numbered in order — every counter derives from this array. */
export const projects = allProjects
  .filter((p) => p.published)
  .map((p, i) => ({ ...p, index: String(i + 1).padStart(2, "0") }));

// Further work shown on the source portfolio (title and cover image only —
// the source has no case study text for these).
export const moreProjects = [
  { title: "Healthcare AI", subtitle: "Healthcare • AI • UI/UX Design • Mobile App", image: img("SN9tMS72PdBFR3j1ccseEvAos1o.png", 1024) },
  { title: "Brutalism UI", subtitle: "Brutalism UI for Railway App", image: img("HAatnGBVdLtadzDTqKNE7FXI.png", 1024) },
  { title: "CHAI", subtitle: "Crafting a Modern Coffee Shop Brand Identity", image: img("PAMlcaxB01yI4M6zL02ZuYqwyQ.png", 1024) },
  { title: "CalorieLens", subtitle: "CalorieLens", image: img("7KdqRumFQPgnweyfe7EMlhvVg.png", 1024) },
];

export const experience = [
  {
    period: "2024 — Present",
    current: true,
    role: "UI/UX & Web Designer",
    company: "Appstars Applications Pvt Ltd",
    domain: "AI products · Web3 platforms · Product dashboards",
    summary: "Turning complex AI and Web3 workflows into clear, usable product experiences.",
    points: [
      "Design end-to-end flows, wireframes and interactive prototypes for dashboards, token platforms and LLM-based chat systems.",
      "Build reusable Figma components with Auto Layout and Variables, maintaining consistent UI patterns across 4+ product modules.",
      "Partner with React developers and blockchain engineers to refine interactions and deliver clear, implementation-ready handoffs.",
    ],
    tools: "Figma · Design systems · Wireframing · Prototyping · Responsive design",
    highlights: ["4+ product modules", "LLM chat systems", "Token platforms", "Product dashboards"],
  },
  {
    period: "2023 — 2024",
    role: "Junior Web Developer / UI Designer",
    company: "Kiluvai Tech Solutions",
    domain: "Enterprise product pages · Client websites",
    summary: "Bridging visual design and front-end implementation for enterprise and client projects.",
    points: [
      "Translated Figma designs into responsive interfaces using HTML, CSS, JavaScript and Bootstrap.",
      "Designed and developed product pages for clients including Intellect Design Arena and Precision Informatics.",
      "Built and customized WordPress websites, reusable UI elements and responsive landing pages with cross-functional teams.",
    ],
    tools: "HTML · CSS · Bootstrap · JavaScript · WordPress · Figma",
    highlights: ["Intellect Design Arena", "Precision Informatics", "WordPress builds"],
  },
  {
    period: "2023",
    role: "Frontend Development Intern",
    company: "Fabevy Tech",
    domain: "Responsive websites · Interface implementation",
    summary: "Built a practical foundation in responsive development and the design-to-code workflow.",
    points: [
      "Developed responsive pages using HTML, CSS, JavaScript and Bootstrap.",
      "Converted design concepts into functional interfaces and checked mobile and cross-browser behaviour.",
      "Supported UI improvements, bug fixes and website updates.",
    ],
    tools: "HTML · CSS · JavaScript · Bootstrap · Responsive design",
    highlights: ["Design-to-code", "Cross-browser checks", "Responsive pages"],
  },
];

export const education = [
  { period: "2024 · 5 months", title: "UI/UX Designer Course", school: "Web D School", note: "Typography, digital design, and UI/UX fundamentals." },
  { period: "2023 · 5 months", title: "Frontend Development", school: "Fabevy Technologies", note: "Training in frontend development and building web interfaces." },
  { period: "2019 – 2022", title: "Bachelor of Engineering", school: "Kongunadu College of Engineering", note: "Civil Engineering" },
  { period: "2016 – 2019", title: "Diploma", school: "Kongunadu Polytechnic", note: "Civil Engineering" },
];

export const scenes = [
  { id: "home", label: "Home", title: "Enter my universe" },
  { id: "about", label: "About", title: "My creative story" },
  { id: "skills", label: "Skills", title: "My creative tools" },
  { id: "projects", label: "Projects", title: "Selected works" },
  { id: "experience", label: "Experience", title: "My professional journey" },
  { id: "contact", label: "Contact", title: "Let's create together" },
];
