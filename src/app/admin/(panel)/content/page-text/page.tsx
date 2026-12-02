import { redirect } from "next/navigation";

// Page text now lives on each page's Text tab (Website content > Pages).
export default function PageTextPage() {
  redirect("/admin/content");
}
