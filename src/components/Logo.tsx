export function Logo({ size = 36 }: { size?: number }) {
  return (
    <img
      src="/favicon.svg"
      alt=""
      width={size}
      height={size}
      aria-hidden="true"
      className="shrink-0 object-contain"
      style={{ width: size, height: size }}
    />
  );
}
