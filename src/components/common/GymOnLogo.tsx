interface GymOnLogoProps {
  size?: 'sm' | 'md' | 'lg';
  collapsed?: boolean;
  onClick?: () => void;
  className?: string;
}

/**
 * Official GymOn Brand Logo Component for Admin Panel
 * Replaces the old dumbbell logo with the official GymOn brand lockup
 * featuring the cyan power-mark and "ADMIN PANEL" subtitle.
 */
export function GymOnLogo({
  size = 'md',
  collapsed = false,
  onClick,
  className = '',
}: GymOnLogoProps) {
  const heightClasses = {
    sm: 'h-6 sm:h-7',
    md: 'h-8 sm:h-[34px]',
    lg: 'h-10 sm:h-11',
  };

  const iconSizeClasses = {
    sm: 'h-7 w-7',
    md: 'h-8 w-8 sm:h-9 sm:w-9',
    lg: 'h-10 w-10 sm:h-11 sm:w-11',
  };

  if (collapsed) {
    return (
      <div
        onClick={onClick}
        className={`inline-flex items-center justify-center select-none ${onClick ? 'cursor-pointer group' : ''} ${className}`}
        title="GYMON Admin Panel"
      >
        <img
          src="/gymon-icon.png"
          alt="GymOn Icon"
          className={`${iconSizeClasses[size]} object-contain group-hover:scale-105 transition-transform`}
        />
      </div>
    );
  }

  return (
    <div
      onClick={onClick}
      className={`inline-flex items-center select-none ${onClick ? 'cursor-pointer group' : ''} ${className}`}
      title="GYMON Admin Panel"
    >
      <img
        src="/gymon-admin-logo.svg"
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).src = '/gymon-admin-logo.png';
        }}
        alt="GymOn Admin Panel"
        className={`${heightClasses[size]} w-auto object-contain object-left group-hover:opacity-90 transition-opacity`}
      />
    </div>
  );
}

/**
 * Standalone GymOn Brand Icon (square/ring mark)
 */
export function GymOnIcon({
  className = 'h-9 w-9',
  size,
}: {
  className?: string;
  size?: number | string;
}) {
  return (
    <img
      src="/gymon-icon.png"
      alt="GymOn Icon"
      style={size ? { width: size, height: size } : undefined}
      className={`object-contain rounded-xl ${className}`}
    />
  );
}

export default GymOnLogo;
