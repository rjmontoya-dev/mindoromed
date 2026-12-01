// Staff roles: names and one-line descriptions shared by the sign-in page, users screen and APIs.

import type { Role } from "./types";

export const ROLES: Role[] = ["admin", "admitting", "nurse", "doctor", "medtech", "billing", "cashier", "editor"];

export const ROLE_LABEL: Record<Role, string> = {
  admin: "Hospital administrator",
  admitting: "Admitting and ER desk",
  nurse: "Nurse station",
  doctor: "Doctor",
  medtech: "Medical technologist",
  billing: "Billing and HMO",
  cashier: "Cashier",
  editor: "Editor",
};

export const ROLE_NOTE: Record<Role, string> = {
  admin: "Management view: census, reports, operations summary, feedback triage, users, activity log and demo tools. No patient charts or bills.",
  admitting: "Registers patients, logs ER arrivals, assigns beds on the doctor's admit order, transfers and completes discharges.",
  nurse: "Bed board, ER and wards: vital signs, nursing notes, medicines given and charges from the price list.",
  doctor: "Assessments, lab orders, admit and discharge orders, and signs the discharge packet.",
  medtech: "Laboratory queue: receives specimens, enters results and releases them to the doctor.",
  billing: "Final statement, charge checks, HMO letters of authorization and the PhilHealth deduction.",
  cashier: "Receives payments, issues receipts and closes the shift.",
  editor: "Keeps the website up to date and handles careers and feedback.",
};

export const isRole = (v: unknown): v is Role => typeof v === "string" && (ROLES as string[]).includes(v);
