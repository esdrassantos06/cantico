export function PageTransition({
  children,
}: {
  children: React.ReactNode;
  transitionKey?: string;
}) {
  return <div>{children}</div>;
}
