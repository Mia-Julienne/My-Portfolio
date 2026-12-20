import type { IconDefinition } from "@fortawesome/fontawesome-common-types";

type BrandIconProps = {
  icon: IconDefinition;
  className?: string;
};

export function BrandIcon({ icon, className }: BrandIconProps) {
  const [width, height, , , pathData] = icon.icon;
  const paths = Array.isArray(pathData) ? pathData : [pathData];

  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox={`0 0 ${width} ${height}`}
      fill="currentColor"
    >
      {paths.map((path, index) => (
        <path d={path} key={index} />
      ))}
    </svg>
  );
}
