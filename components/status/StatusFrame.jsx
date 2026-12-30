// The frame around a StatusMessage that isn't inside the app's own frame.
export default function StatusFrame({ children }) {
  return (
    <div className="flex min-h-dvh flex-col bg-mv-bg">
      <header className="px-5 py-10 font-[family-name:Syne,sans-serif] text-xl font-bold tracking-widest text-mv-accent">
        sma
      </header>
      <main>{children}</main>
    </div>
  );
}
