import { Building2, ExternalLink, Link2, MapPin, Users } from "lucide-react";
import type { UserProfile as UserProfileT } from "@/types";
import { formatCompact, formatNumber } from "@/lib/format";

interface UserProfileProps {
  user: UserProfileT;
}

export function UserProfile({ user }: UserProfileProps) {
  const blogHref = user.blog
    ? user.blog.startsWith("http")
      ? user.blog
      : `https://${user.blog}`
    : null;

  return (
    <article className="bg-white border border-ink-200 rounded-xl shadow-card p-6 animate-fade-in">
      <div className="flex flex-col items-center text-center">
        <img
          src={user.avatarUrl}
          alt={`${user.login} avatar`}
          width={120}
          height={120}
          className="rounded-full ring-1 ring-ink-200"
          loading="lazy"
        />
        <h2 className="mt-4 text-xl font-semibold text-ink-900">
          {user.name ?? user.login}
        </h2>
        <a
          href={user.htmlUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 inline-flex items-center gap-1 font-mono text-sm text-ink-500 hover:text-accent-600 transition-colors"
        >
          @{user.login}
          <ExternalLink className="h-3 w-3" aria-hidden />
        </a>

        {user.bio && (
          <p className="mt-4 text-sm text-ink-600 leading-relaxed">{user.bio}</p>
        )}
      </div>

      <dl className="mt-6 grid grid-cols-3 gap-2 text-center border-y border-ink-100 py-4">
        <Stat label="Followers" value={user.followers} compact />
        <Stat label="Following" value={user.following} compact />
        <Stat label="Repos" value={user.publicRepos} compact />
      </dl>

      <ul className="mt-4 space-y-2 text-sm text-ink-600">
        {user.company && (
          <Meta icon={<Building2 className="h-4 w-4" />} text={user.company} />
        )}
        {user.location && (
          <Meta icon={<MapPin className="h-4 w-4" />} text={user.location} />
        )}
        {blogHref && (
          <Meta
            icon={<Link2 className="h-4 w-4" />}
            text={
              <a
                href={blogHref}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-accent-600 transition-colors break-all"
              >
                {user.blog}
              </a>
            }
          />
        )}
        <Meta
          icon={<Users className="h-4 w-4" />}
          text={`Joined ${new Date(user.createdAt).toLocaleDateString("en", {
            month: "short",
            year: "numeric",
          })}`}
        />
      </ul>
    </article>
  );
}

function Stat({ label, value, compact = false }: { label: string; value: number; compact?: boolean }) {
  return (
    <div>
      <div
        className="font-mono text-lg font-semibold text-ink-900 tabular-nums"
        title={formatNumber(value)}
      >
        {compact ? formatCompact(value) : formatNumber(value)}
      </div>
      <div className="text-[11px] font-mono uppercase tracking-wider text-ink-400">
        {label}
      </div>
    </div>
  );
}

function Meta({ icon, text }: { icon: React.ReactNode; text: React.ReactNode }) {
  return (
    <li className="flex items-center gap-2">
      <span className="text-ink-400" aria-hidden>
        {icon}
      </span>
      <span className="truncate">{text}</span>
    </li>
  );
}
