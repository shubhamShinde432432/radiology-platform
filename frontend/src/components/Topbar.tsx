interface TopbarProps {
  title: string;
  onLogout: () => void;
}

export default function Topbar({ title, onLogout }: TopbarProps) {
  return (
    <header className="topbar">
      <div className="topbar-title">{title}</div>
      <div className="spacer" />
      <button className="btn btn-ghost" onClick={onLogout}>
        Log out
      </button>
    </header>
  );
}
