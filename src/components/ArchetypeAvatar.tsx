import React, { useMemo } from 'react';
import { GenZArchetype } from '../data/archetypes';
import { buildArchetypeSvgDataUrl } from '../utils/archetypeSvg';

interface ArchetypeAvatarProps {
  archetype: GenZArchetype;
  size?: number;
  className?: string;
}

export const ArchetypeAvatar: React.FC<ArchetypeAvatarProps> = ({
  archetype,
  size = 96,
  className,
}) => {
  const src = useMemo(() => buildArchetypeSvgDataUrl(archetype), [archetype]);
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
