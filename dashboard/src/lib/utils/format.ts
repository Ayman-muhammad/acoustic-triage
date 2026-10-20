export function formatDateTime(iso: string | null | undefined): string {
    if (!iso) return "—";
    return new Date(iso).toLocaleString();
  }
  
  export function formatRelativeTime(iso: string | null | undefined): string {
    if (!iso) return "never";
    const diffMs = Date.now() - new Date(iso).getTime();
    const seconds = Math.floor(diffMs / 1000);
    if (seconds < 60) return `${seconds}s ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  }
  
  export function formatScore(
    score: number | null,
    semantic: string | null
  ): string {
    if (score === null) return "—";
    const value = score.toFixed(3);
    return semantic ? `${value} (${semantic})` : value;
  }