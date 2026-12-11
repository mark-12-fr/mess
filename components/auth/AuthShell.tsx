export function AuthShell({
  eyebrow,
  title,
  description,
  children,
  footer,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <main className="auth-canvas relative flex min-h-dvh flex-col overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 top-1/4 h-96 w-96 rounded-full bg-[#f09433] opacity-[0.07] blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-0 h-[420px] w-[420px] rounded-full bg-[#bc1888] opacity-[0.09] blur-[130px]"
      />
      <div aria-hidden="true" className="dot-grid absolute inset-0 opacity-[0.12]" />

      <div className="relative z-10 flex w-full flex-1 items-center justify-center px-5 py-10 sm:px-8">
        <section className="w-full max-w-[440px]">
          <div className="glass-strong relative overflow-hidden rounded-[30px] border border-line p-6 shadow-glass sm:p-8">
            <div
              aria-hidden="true"
              className="ig-gradient pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full opacity-[0.08] blur-3xl"
            />
            <p className="relative text-[10px] font-semibold tracking-[0.18em] text-faint uppercase">
              {eyebrow}
            </p>
            <h2 className="relative mt-2 text-balance text-[28px] font-semibold leading-tight tracking-[-0.04em]">
              {title}
            </h2>
            <p className="relative mt-2 text-[13px] leading-relaxed text-muted">
              {description}
            </p>
            <div className="relative mt-7">{children}</div>
            {footer ? (
              <div className="relative mt-6 border-t border-line pt-5 text-center text-[12.5px] text-muted">
                {footer}
              </div>
            ) : null}
          </div>
        </section>
      </div>
    </main>
  );
}
