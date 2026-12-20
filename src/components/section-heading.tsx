import { Fragment } from "react";

type SectionHeadingProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  titleId?: string;
  level?: 1 | 2;
  reveal?: boolean;
  motion?: "words";
};

export function SectionHeading({
  eyebrow,
  title,
  description,
  titleId,
  level = 2,
  reveal = false,
  motion,
}: SectionHeadingProps) {
  const words = motion === "words" ? title.trim().split(/\s+/) : [];
  const Heading = level === 1 ? "h1" : "h2";

  return (
    <div className="section-heading" data-reveal={reveal ? "" : undefined}>
      {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
      <Heading id={titleId}>
        {motion === "words" ? (
          <>
            <span className="visually-hidden">{title}</span>
            <span className="section-heading__word-reveal" aria-hidden="true">
              {words.map((word, index) => (
                <Fragment key={`${word}-${index}`}>
                  {index > 0 ? " " : null}
                  <span
                    className="section-heading__word"
                    style={{ "--word-index": index } as React.CSSProperties}
                  >
                    {word}
                  </span>
                </Fragment>
              ))}
            </span>
          </>
        ) : (
          title
        )}
      </Heading>
      {description ? <p className="section-heading__description">{description}</p> : null}
    </div>
  );
}
