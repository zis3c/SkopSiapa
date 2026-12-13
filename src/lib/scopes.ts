export type Scope = {
  id: string;
  name: string;
  nameMs: string;
  summary: string;
  group: "MT" | "EXCO";
  tasks: string[];
  examples: string[];
};

export const ORG = {
  name: "Persatuan Sains Teknologi dan Multimedia (STEM)",
  university: "Universiti Sultan Azlan Shah (USAS)",
  session: "Sem 1 2026/2027",
  advisorNote: "All official roles and job scopes are prepared for Madam Yan for Sem 1 2026/2027.",
  context:
    "A student society uniting interests in science, technology, and multimedia through academic, skill-building, and innovation activities. Structure: Advisors (including Madam Yan) & Field Coordinators (lecturers), Supreme Council (MT), and 7 EXCO bureaus. All official scopes in SkopSiapa are prepared for Madam Yan for Sem 1 2026/2027. SkopSiapa only stores official roles and job scopes, with no personal member information.",
};

export const SCOPES: Scope[] = [
  {
    id: "president",
    name: "President",
    nameMs: "Pengerusi",
    summary: "Head of the society, overall leader, and official representative.",
    group: "MT",
    tasks: [
      "Lead and oversee the STEM Society.",
      "Plan and coordinate society-wide initiatives and direction.",
      "Ensure every EXCO bureau carries out its responsibilities effectively.",
      "Chair meetings and make strategic decisions together with the committee.",
      "Serve as the official representative of the society in university matters.",
    ],
    examples: ["Strategic direction decisions", "Representing the society at university events"],
  },
  {
    id: "deputy-president",
    name: "Deputy President",
    nameMs: "Timbalan Pengerusi",
    summary: "Assists the President, deputizes when needed, and monitors EXCO execution.",
    group: "MT",
    tasks: [
      "Assist the President in managing and administering the society.",
      "Deputize for the President when required.",
      "Monitor the execution of EXCO programs and activities.",
      "Ensure each bureau fulfills its duties according to plan.",
      "Help resolve cross-bureau issues and keep workflows running smoothly.",
    ],
    examples: ["Track EXCO program progress", "Resolve overlaps between bureaus"],
  },
  {
    id: "secretary",
    name: "Secretary",
    nameMs: "Setiausaha",
    summary: "Meeting minutes, official correspondence, and society records.",
    group: "MT",
    tasks: [
      "Record and prepare official meeting minutes.",
      "Manage official correspondence, letters, and society documents.",
      "Prepare activity reports and maintain official society records.",
      "Ensure administrative information is kept up to date.",
    ],
    examples: ["Meeting minutes", "Invitation and approval letters", "Membership records"],
  },
  {
    id: "assistant-secretary",
    name: "Assistant Secretary",
    nameMs: "Timbalan Setiausaha",
    summary: "Supports the Secretary, covers duties, and organizes documentation.",
    group: "MT",
    tasks: [
      "Assist the Secretary in handling administrative affairs.",
      "Cover the Secretary's duties whenever necessary.",
      "Help prepare meeting minutes and post-event reports.",
      "Ensure society records and files remain organized.",
    ],
    examples: ["Drafting meeting minutes", "Organizing program documentation"],
  },
  {
    id: "treasurer",
    name: "Treasurer",
    nameMs: "Bendahari",
    summary: "Society finances: collections, expenses, and financial reports.",
    group: "MT",
    tasks: [
      "Manage society financial collections and expenditures.",
      "Record every financial transaction accurately.",
      "Prepare periodic and post-event financial reports.",
      "Ensure society funds are used properly and transparently.",
    ],
    examples: ["Program budgeting", "Receipt claims & reimbursements", "Fee collection"],
  },
  {
    id: "exco-programs-activities",
    name: "Exco of Programs & Activities",
    nameMs: "Exco Program dan Aktiviti",
    summary: "Plans and executes programs, event schedules, and evaluations.",
    group: "EXCO",
    tasks: [
      "Plan, coordinate, and execute society programs and activities.",
      "Manage event schedules, flow, and program logistics.",
      "Evaluate program effectiveness and prepare post-mortem reports.",
    ],
    examples: ["Annual program proposals", "Activity working papers", "Event itinerary"],
  },
  {
    id: "exco-multimedia-creativity",
    name: "Exco of Multimedia & Creativity",
    nameMs: "Exco Multimedia dan Kreativiti",
    summary: "Visual assets: posters, videos, infographics, and digital archive.",
    group: "EXCO",
    tasks: [
      "Produce multimedia assets (posters, videos, infographics) for society programs.",
      "Support the society's creative direction and visual identity.",
      "Document activities and manage the society's digital archive.",
    ],
    examples: ["Event posters", "Montage videos", "Social media infographics"],
  },
  {
    id: "exco-media-publicity",
    name: "Exco of Media & Publicity",
    nameMs: "Exco Media dan Publisiti",
    summary: "Announcements, promotions, and coverage across official channels.",
    group: "EXCO",
    tasks: [
      "Publicize society programs and updates via social media and official channels.",
      "Manage publications, announcements, and promotional campaigns.",
      "Prepare copywriting, media statements, and live event coverage.",
    ],
    examples: ["Instagram & WhatsApp blasts", "Live event coverage", "Media statements"],
  },
  {
    id: "exco-entrepreneurship",
    name: "Exco of Entrepreneurship",
    nameMs: "Exco Keusahawanan",
    summary: "Sales initiatives, booths, and business exposure for members.",
    group: "EXCO",
    tasks: [
      "Plan and run student entrepreneurship programs.",
      "Provide business exposure, training, and opportunities (booths, sales, collaborations).",
      "Foster entrepreneurial interest and skills among members.",
      "Partner with units, external vendors, and entrepreneurs to support society activities.",
    ],
    examples: ["Sales booths", "Young entrepreneur programs", "External vendor collaborations"],
  },
  {
    id: "exco-corporate-protocol",
    name: "Exco of Corporate & Protocol",
    nameMs: "Exco Korporat dan Protokol",
    summary: "Official affairs, sponsorships, event protocol, and society image.",
    group: "EXCO",
    tasks: [
      "Manage relationships and collaborations with internal and external parties.",
      "Coordinate official affairs, VIP invitations, and program sponsorships.",
      "Manage event protocol (seating, guest arrival, welcoming, ceremony flow).",
      "Maintain a professional image and reputation for the society.",
    ],
    examples: ["Sponsorship letters", "Opening ceremony protocol", "VIP guest reception"],
  },
  {
    id: "exco-relations-networking",
    name: "Exco of Relations & Networking",
    nameMs: "Exco Jaringan dan Hubungan",
    summary: "Strategic partnerships, external communication, and collaboration.",
    group: "EXCO",
    tasks: [
      "Build and manage strategic networks with internal and external parties (university, industry, community, agencies).",
      "Manage official society communication and external liaison.",
      "Identify collaboration, sponsorship, and program support opportunities.",
      "Nurture goodwill to expand benefits and opportunities for members.",
    ],
    examples: ["Inter-club collaborations", "Industry partnerships", "Alumni networking"],
  },
  {
    id: "exco-operations-logistics",
    name: "Exco of Operations & Logistics",
    nameMs: "Exco Operasi dan Logistik",
    summary: "Equipment, technical setup, venue layout, and digital systems.",
    group: "EXCO",
    tasks: [
      "Manage operational and logistical needs for all society programs and activities.",
      "Prepare, coordinate, and ensure sufficient equipment, materials, and facilities.",
      "Build and oversee the society's digital systems (registration systems, microsites, technical setup).",
      "Manage venue layout, setup, and post-event teardown.",
      "Ensure safety, smooth execution, and operational efficiency throughout activities.",
    ],
    examples: [
      "Build event registration systems",
      "Booth, table, and PA system setup",
      "Hall layout arrangement",
      "Program equipment & safety",
    ],
  },
];

export const SCOPE_IDS = new Set(SCOPES.map((s) => s.id));

// Cache salt: when scopes change, old cached answers are automatically invalidated.
export const SCOPES_VERSION = (() => {
  const s = JSON.stringify(SCOPES);
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(36);
})();

export function getScope(id: string): Scope | undefined {
  return SCOPES.find((s) => s.id === id);
}
