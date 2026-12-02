// Shared data shapes for the MMCC site and admin.
// Every record created by the seed carries `sample: true` so it can be wiped in one step.

export type Role = "admin" | "nurse" | "editor" | "admitting" | "billing" | "cashier" | "doctor" | "medtech";

export type Phone = { label: string; display: string; tel: string; emergency?: boolean; labelFil?: string; sourceUrl?: string };

/** A plain EN/FIL text pair. */
export type Bilingual = { en: string; fil: string };

/** An accreditation backed by a public document (never invented). */
export type Accreditation = {
  id: string;
  name: Bilingual;
  detail: Bilingual;
  /** Public document that lists MMCC. */
  evidenceUrl: string;
  /** Date the source list is "as of" (YYYY-MM-DD). */
  asOf: string;
  /** Expiry printed on the source list (YYYY-MM-DD). */
  validUntil?: string;
};

/** A real, publicly reported fact about MMCC, with its source. */
export type VerifiedFact = {
  id: string;
  text: Bilingual;
  sourceUrl: string;
  sourceName: string;
  /** Date of the source (YYYY-MM-DD) when it shows one. */
  date?: string;
};

export type Settings = {
  name: string;
  shortName: string;
  tagline: string;
  address: string;
  landmark: string;
  phones: Phone[];
  email: string;
  facebook: string;
  mapQuery: string;
  visitingHours: string;
  advisory: { active: boolean; text: string; level: "info" | "urgent" };
  stats: { label: string; value: number; suffix?: string }[];
  /** Public source for the tagline (the hospital's own posts). */
  taglineSourceUrl?: string;
  /** Accreditations backed by public lists (PhilHealth etc.). */
  accreditations?: Accreditation[];
  /** Other verified facts with their public sources. */
  facts?: VerifiedFact[];
};

/** A picture staff chose in the CMS (a site photo or an upload); its size comes from the library. */
export type ChosenImage = { src: string; width: number; height: number; alt: string; altFil?: string };

export type Department = {
  id: string;
  slug: string;
  name: string;
  summary: string;
  covers: string[];
  hours: string;
  location: string;
  icon: string;
  /** CMS photo; without one the page uses the stock photo for the slug (src/lib/media.ts). */
  photo?: ChosenImage;
  sample?: boolean;
};

export type Service = {
  id: string;
  slug: string;
  name: string;
  summary: string;
  details: string[];
  hours: string;
  icon: string;
  /** CMS photo; without one the page uses the stock photo for the slug (src/lib/media.ts). */
  photo?: ChosenImage;
  sample?: boolean;
};

export type Day = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";

export type Doctor = {
  id: string;
  name: string;
  specialty: string;
  departmentId: string;
  credentials: string;
  bio: string;
  room: string;
  schedule: { day: Day; start: string; end: string }[];
  acceptsHmo: boolean;
  avatar: { skin: string; hair: string; hairStyle: "short" | "bun" | "long" | "crop"; coat: string };
  sample?: boolean;
  // ---- Profile page fields (all optional; older records may lack them) ----
  /** URL slug: kebab-case of the name without "Dr." (use doctorSlug() from src/lib/doctors.ts). */
  slug?: string;
  /** Portrait path, e.g. /images/doctors/doc-01.webp (use doctorPhoto()). */
  photo?: string;
  /** Job title, e.g. "Emergency Medicine Physician". */
  title?: string;
  titleFil?: string;
  /** Filipino name of the specialty. */
  specialtyFil?: string;
  /** Consultation languages in English, e.g. ["Filipino", "English"] (see LANGUAGE_FIL). */
  languages?: string[];
  education?: DoctorEducation[];
  training?: DoctorTraining[];
  /** Short areas of focus. */
  expertise?: string[];
  expertiseFil?: string[];
  /** Professional societies matching the credentials (e.g. FPCP). Proper names, same in EN and FIL. */
  memberships?: string[];
  /** Condition slugs from src/lib/conditions.ts. */
  conditionSlugs?: string[];
  /** 3-4 sentence profile. */
  bioLong?: Bilingual;
  /** Filipino version of the short bio. */
  bioFil?: string;
};

export type DoctorEducation = { degree: string; degreeFil?: string; school: string; schoolFil?: string; year?: number };
export type DoctorTraining = { program: string; programFil?: string; place: string; placeFil?: string };

export type NewsCategory = "Announcement" | "Health tip" | "Training" | "Community";

export type NewsPost = {
  id: string;
  slug: string;
  title: string;
  category: NewsCategory;
  excerpt: string;
  body: string[];
  titleFil?: string;
  bodyFil?: string[];
  date: string;
  author: string;
  status: "published" | "draft";
  source: "facebook" | "cms" | "agent";
  sample?: boolean;
};

export type GuideSection = {
  id: string;
  slug: string;
  title: string;
  intro: string;
  steps: { title: string; text: string }[];
  icon: string;
  sample?: boolean;
};

export type Job = {
  id: string;
  title: string;
  department: string;
  type: "Full-time" | "Part-time" | "Reliever";
  summary: string;
  requirements: string[];
  postedAt: string;
  open: boolean;
  sample?: boolean;
  // ---- Optional detail fields ----
  /** URL slug (use jobSlug() from src/lib/doctors.ts for records without one). */
  slug?: string;
  /** Public posting this record was copied from (real postings only). */
  sourceUrl?: string;
  location?: string;
  titleFil?: string;
  summaryFil?: string;
  requirementsFil?: string[];
  responsibilities?: string[];
  responsibilitiesFil?: string[];
  /** Only benefits the hospital has published. */
  benefits?: string[];
  benefitsFil?: string[];
  howToApply?: Bilingual;
};

export type Application = {
  id: string;
  jobId: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  cvFile?: string;
  cvName?: string;
  createdAt: string;
  status: "new" | "shortlisted" | "interview" | "closed";
  sample?: boolean;
};

export type FeedbackStatus = "new" | "in_review" | "resolved";

export type Feedback = {
  id: string;
  name: string;
  contact: string;
  type: "Compliment" | "Concern" | "Suggestion" | "Question";
  department: string;
  message: string;
  rating: number;
  createdAt: string;
  status: FeedbackStatus;
  source: "web" | "chat";
  topic?: string;
  urgency?: "low" | "medium" | "high";
  draftReply?: string;
  agentNote?: string;
  assignedTo?: string;
  sample?: boolean;
};

export type Appointment = {
  id: string;
  name: string;
  phone: string;
  departmentId: string;
  doctorId?: string;
  preferredDate: string;
  preferredTime: string;
  reason: string;
  createdAt: string;
  status: "new" | "confirmed" | "done" | "cancelled";
  source: "web" | "chat";
  sample?: boolean;
};

export type HmoKind = "hmo" | "government" | "insurer";

export type HmoPartner = {
  id: string;
  name: string;
  note: string;
  verified: boolean;
  sample?: boolean;
  /** Logo path under /images/hmo/ (transparent PNG or SVG). */
  logo?: string;
  /** Public provider list that names MMCC. */
  evidenceUrl?: string;
  /** "government" = PhilHealth; "insurer" = health insurer, not an HMO. Missing = "hmo". */
  kind?: HmoKind;
  noteFil?: string;
  /** Set for logos with a small source file; show at about this width or less (px). */
  logoMaxWidth?: number;
};

export type HealthPackage = {
  id: string;
  name: string;
  forWho: string;
  includes: string[];
  icon: string;
  sample?: boolean;
};

export type Story = {
  id: string;
  name: string;
  department: string;
  quote: string;
  rating: number;
  sample?: boolean;
  /** Language the quote is written in (screen readers switch pronunciation; SC 3.1.2). */
  lang?: "en" | "fil";
};

export type RoomStatus = "available" | "occupied" | "cleaning" | "reserved" | "maintenance";
export type RoomType = "Ward" | "Semi-private" | "Private" | "Suite" | "ICU" | "NICU";

export type Room = {
  id: string;
  number: string;
  floor: number;
  ward: string;
  type: RoomType;
  beds: number;
  status: RoomStatus;
  note: string;
  updatedAt: string;
  updatedBy: string;
  sample?: boolean;
};

export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
  title: string;
  salt: string;
  passwordHash: string;
  sample?: boolean;
  /** For doctor accounts: the doctor record this person signs as (orders, discharge packets). */
  doctorId?: string;
};

/** An image uploaded in the CMS. */
export type MediaItem = { id: string; file: string; src: string; width: number; height: number; alt: string; name: string; bytes: number; uploadedAt: string; uploadedBy: string };

export type LogEntry = {
  id: string;
  at: string;
  actor: string;
  actorType: "staff" | "agent" | "system" | "public";
  action: string;
  target: string;
};

export type AgentName = "front-desk" | "feedback" | "content" | "operations" | "registration" | "discharge" | "charge-check" | "claims" | "close-out";

export type AgentRun = {
  id: string;
  agent: AgentName;
  at: string;
  title: string;
  input: string;
  output: string;
  status: "pending" | "approved" | "dismissed" | "info";
  refId?: string;
  engine: "claude" | "rules";
};

export type Db = {
  version: number;
  /** Named data migrations already applied to this document (see src/lib/db.ts). */
  meta?: { migrations: string[] };
  settings: Settings;
  /** CMS edits to page banner text, "<page>.<field>" -> { en, fil } (see src/lib/pageText.ts). */
  pageText?: Record<string, { en?: string; fil?: string }>;
  /** CMS image choices, "<page>.<slot>" -> image (see src/lib/pageImages.ts). */
  pageImages?: Record<string, ChosenImage>;
  /** Images staff uploaded in the CMS (files in data/uploads/media, served at /media/<file>). */
  media?: MediaItem[];
  departments: Department[];
  services: Service[];
  doctors: Doctor[];
  news: NewsPost[];
  guide: GuideSection[];
  jobs: Job[];
  applications: Application[];
  feedback: Feedback[];
  appointments: Appointment[];
  hmo: HmoPartner[];
  packages: HealthPackage[];
  stories: Story[];
  rooms: Room[];
  users: User[];
  log: LogEntry[];
  agentRuns: AgentRun[];
};

/** Collections the CMS can edit as plain lists. */
export type CollectionKey =
  | "departments"
  | "services"
  | "doctors"
  | "news"
  | "guide"
  | "jobs"
  | "hmo"
  | "packages"
  | "stories";

export const ROOM_STATUSES: RoomStatus[] = ["available", "occupied", "cleaning", "reserved", "maintenance"];
export const DAYS: Day[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
