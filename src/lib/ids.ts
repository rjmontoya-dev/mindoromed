import { randomBytes } from "node:crypto";

export function newId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}${randomBytes(3).toString("hex")}`;
}
