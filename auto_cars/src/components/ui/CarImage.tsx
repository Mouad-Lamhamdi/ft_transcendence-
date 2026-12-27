import { useState } from 'react'
import { CarFront } from 'lucide-react'

interface CarImageProps {
  src?: string | null
  alt: string
  className?: string
}

export function CarImage({ src, alt, className = '' }: CarImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  if (!src || failedSrc === src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-950 ${className}`}
      >
        <CarFront className="h-1/3 max-h-16 w-1/3 max-w-16 text-orange-500/70" />
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailedSrc(src)}
      className={`object-cover ${className}`}
    />
  )
}
