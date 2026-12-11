import Image from "next/image";
export function Art({
  src,
  alt = "",
  className = "",
  priority = false,
}: {
  src: string;
  alt?: string;
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src={src}
      alt={alt}
      width={640}
      height={320}
      className={className}
      unoptimized
      loading={priority ? "eager" : "lazy"}
    />
  );
}
