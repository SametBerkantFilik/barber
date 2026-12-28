export default function ServiceIcon({ icon, className = "h-12 w-12" }: { icon: string; className?: string }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.3, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const paths: Record<string, React.ReactNode> = {
    scissors: <><circle cx="7" cy="8" r="3"/><circle cx="7" cy="16" r="3"/><path d="M9.5 9.5 20 4M9.5 14.5 20 20M12 12l8-4"/></>,
    razor: <><path d="M5 4h14v5H5zM7 9v3h10V9M9 12l-3 8M15 12l3 8"/><path d="M8 6.5h8"/></>,
    combo: <><path d="M4 19 19 4M5 5l14 14"/><circle cx="6" cy="6" r="2.3"/><circle cx="6" cy="18" r="2.3"/><path d="M13 15h7v4h-7z"/></>,
    brow: <><path d="M3 10c4-5 14-5 18 0-4 1-7 3-9 6-2-3-5-5-9-6Z"/><path d="M7 9c3-1 7-1 10 0M12 12v4"/></>,
    dryer: <><path d="M4 7h10c3 0 5 2 5 5s-2 5-5 5H9V7Z"/><path d="M9 17 7 21h5l1-4M19 10h3M19 14h3"/></>,
    face: <><path d="M12 3c5 0 8 4 8 9s-3 9-8 9-8-4-8-9 3-9 8-9Z"/><path d="M8.5 10h.01M15.5 10h.01M9 16c2 1 4 1 6 0"/><path d="M12 11v3"/></>,
    pin: <><path d="M12 21s7-6 7-12a7 7 0 1 0-14 0c0 6 7 12 7 12Z"/><circle cx="12" cy="9" r="2.5"/></>,
    hand: <><path d="M7 11V6a1.5 1.5 0 0 1 3 0v4M10 10V4.5a1.5 1.5 0 0 1 3 0V10M13 10V6a1.5 1.5 0 0 1 3 0v5M16 11V8a1.5 1.5 0 0 1 3 0v6c0 4-3 7-7 7h-1c-3 0-5-2-6-5l-1-4c-.4-1.4 1.5-2.2 2.3-1L8 13"/></>,
    care: <><path d="M12 20c4-3 7-7 7-11-4 0-6 1-7 4-1-3-3-4-7-4 0 4 3 8 7 11Z"/><path d="M12 13V5M9 8l3-3 3 3"/></>,
    hair: <><path d="M5 13c0-6 3-10 7-10s7 4 7 10v3c0 3-3 5-7 5s-7-2-7-5v-3Z"/><path d="M5 13c3-1 5-4 6-7 1 3 3 5 8 6M9 16c2 1 4 1 6 0"/></>,
    mask: <><path d="M4 7c5-2 11-2 16 0v7c-2 4-5 6-8 6s-6-2-8-6V7Z"/><path d="M4 9 1 7M20 9l3-2M8 12h2M14 12h2M10 16h4"/></>,
    zenit: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/><path d="m8.5 15.5 7-7"/></>,
    crown: <><path d="m4 8 4 4 4-7 4 7 4-4-2 10H6L4 8Z"/><path d="M7 21h10"/></>,
    spark: <><path d="M12 2c1 5 3 8 8 10-5 2-7 5-8 10-1-5-3-8-8-10 5-2 7-5 8-10Z"/><path d="M19 3v4M17 5h4"/></>,
  };
  return <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...common}>{paths[icon] ?? paths.scissors}</svg>;
}
