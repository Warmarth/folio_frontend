import { redirect } from "next/navigation";

// There is no page for a single learner yet, so go to the full list.
export default function LearnerDetail() {
  redirect("/mentor/learners");
}
