import type { Metadata } from "next";
import ContactStage from "../components/ContactStage";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Talk to Grace, the assistant living inside this MacBook, or write to me directly.",
};

export default function ContactPage() {
  return <ContactStage />;
}