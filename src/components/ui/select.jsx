export function Select({ children, className, ...props }) {
  return (
    <select className={`border rounded p-2 w-full ${className}`} {...props}>
      {children}
    </select>
  );
}
