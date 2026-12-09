const avatarTones = ['blue', 'teal', 'violet', 'amber'] as const;

export function PersonAvatar({ name, className, announceName = false }: {
  name: string;
  className?: string;
  announceName?: boolean;
}) {
  const displayName = name.normalize('NFC').trim().replace(/\s+/g, ' ');
  const initials = displayName.split(' ').slice(-2)
    .map((word) => Array.from(word)[0]?.toLocaleUpperCase('vi') ?? '')
    .join('') || 'CF';
  let hash = 0;
  for (const character of displayName.toLocaleLowerCase('vi')) {
    hash = (Math.imul(31, hash) + (character.codePointAt(0) ?? 0)) >>> 0;
  }
  const tone = avatarTones[hash % avatarTones.length];

  return <span
    className={className ? `person-avatar ${className}` : 'person-avatar'}
    data-avatar-tone={tone}
    role={announceName ? 'img' : undefined}
    aria-label={announceName ? displayName || 'Tài khoản ContestFlow' : undefined}
    aria-hidden={announceName ? undefined : true}
  >{initials}</span>;
}
