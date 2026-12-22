import type { Metadata } from "next";
import { InstructorsManager } from "@/components/instructors/InstructorsManager";

export const metadata: Metadata = {
  title: "Instructors | Instructor Search",
};

export default function InstructorsPage() {
  return <InstructorsManager />;
}
