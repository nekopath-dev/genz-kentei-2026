import React, { useMemo } from 'react';
import { GenZArchetype } from '../data/archetypes';
import { buildArchetypeSvgDataUrl } from '../utils/archetypeSvg';
import { AvatarStyleMode } from '../utils/storage';

interface ArchetypeAvatarProps {
  archetype: GenZArchetype;
  size?: number;
  avatarStyle?: AvatarStyleMode;
  className?: string;
}

export const ArchetypeAvatar: React.FC<ArchetypeAvatarProps> = ({
  archetype,
  size = 96,
  avatarStyle = 'auto',
  className,
}) => {
  const src = useMemo(
    () => buildArchetypeSvgDataUrl(archetype, avatarStyle),
    [archetype, avatarStyle]
  );
  return (
    <img
      src={src}
      alt={`${archetype.name}のキャラクターイラスト`}
      width={size}
      height={size}
      className={className}
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.16),
        display: 'block',
        flexShrink: 0,
      }}
    />
  );
};
