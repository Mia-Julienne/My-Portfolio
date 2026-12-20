import { SectionHeading } from "@/components/section-heading";

type PagePlaceholderProps = {
  title: string;
};

export function PagePlaceholder({ title }: PagePlaceholderProps) {
  return (
    <section className="placeholder-page content-width">
      <SectionHeading eyebrow="Portfolio" title={title} />
    </section>
  );
}
