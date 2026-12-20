import "server-only";

import { revalidatePath } from "next/cache";

export function revalidatePublicCmsPaths() {
  revalidatePath("/", "page");
  revalidatePath("/projects", "page");
  revalidatePath("/about", "page");
  revalidatePath("/contact", "page");
  revalidatePath("/feedback", "page");
}
