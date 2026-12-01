// Shared data shapes for the MMCC site and admin.
// Every record created by the seed carries `sample: true` so it can be wiped in one step.

export type Role = "admin" | "nurse" | "editor" | "admitting" | "billing" | "cashier";

export type Phone = { label: string; display: string; tel: string; emergency?: boolean };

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
};

export type Department = {
  id: string;
  slug: string;
  name: string;
  summary: string;
  covers: string[];
  hours: string;
  location: string;
  icon: string;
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
};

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

export type HmoPartner = { id: string; name: string; note: string; verified: boolean; sample?: boolean };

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
};

export type LogEntry = {
  id: string;
  at: string;
  actor: string;
  actorType: "staff" | "agent" | "system" | "public";
  action: string;
  target: string;
};

export type AgentName = "front-desk" | "feedback" | "content" | "operations";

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
  settings: Settings;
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
