import { useState } from 'react';

interface AvatarProps {
  src?: string;
  alt?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  online?: boolean;
  className?: string;
}

const Avatar = ({ src, alt = '', size = 'md', online, className = '' }: AvatarProps) => {
  const [imageError, setImageError] = useState(false);

  const sizes = {
    sm: 'h-8 w-8',
    md: 'h-10 w-10',
    lg: 'h-12 w-12',
    xl: 'h-16 w-16',
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className={`relative inline-block ${sizes[size]} ${className}`}>
      {src && !imageError ? (
        <img
          src={src}
          alt={alt}
          className={`${sizes[size]} rounded-full object-cover`}
          onError={() => setImageError(true)}
        />
      ) : (
        <div
          className={`${sizes[size]} rounded-full bg-primary-500 flex items-center justify-center text-white font-semibold`}
        >
          {alt ? getInitials(alt) : '?'}
        </div>
      )}
      {online !== undefined && (
        <span
          className={`absolute bottom-0 right-0 block rounded-full border-2 ${
            size === 'sm' ? 'h-2.5 w-2.5' : 'h-3 w-3'
          } border-white dark:border-gray-900 ${
            online ? 'bg-green-500' : 'bg-gray-400'
          }`}
        />
      )}
    </div>
  );
};

export default Avatar;

