import { redirect } from "next/navigation";

// The assistant lives in the quick-add box on Home now.
export default function AssistantPage() {
  redirect("/home");
}
