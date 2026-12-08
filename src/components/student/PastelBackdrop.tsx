import { Sparkles, Star } from 'lucide-react';

export function PastelBackdrop() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      <div className="animate-float-slow absolute -top-16 -left-16 h-48 w-48 rounded-full bg-tint-speaking opacity-80 md:h-72 md:w-72" />
      <div className="animate-float-reverse absolute top-24 -right-20 h-52 w-52 rounded-full bg-tint-vocabulary opacity-75 md:h-80 md:w-80" />
      <div className="animate-float-slow absolute bottom-12 left-10 h-44 w-44 rounded-full bg-tint-grammar opacity-70 md:h-64 md:w-64" />
      <div className="animate-float-reverse absolute -bottom-20 right-12 h-56 w-56 rounded-full bg-light-secondary-container opacity-65 md:h-96 md:w-96" />
      <div className="animate-float-slow absolute top-1/2 left-1/3 hidden h-40 w-40 rounded-full bg-tint-reading opacity-60 md:block" />

      <Star
        className="animate-twinkle-soft absolute top-28 left-8 h-7 w-7 fill-current text-tint-vocabulary md:left-1/4 md:h-10 md:w-10"
        strokeWidth={1.5}
      />
      <Star
        className="animate-twinkle-soft absolute right-8 bottom-32 h-7 w-7 fill-current text-tint-grammar md:right-1/4 md:h-8 md:w-8"
        style={{ animationDelay: '1.5s' }}
        strokeWidth={1.5}
      />
      <Sparkles
        className="animate-twinkle-soft absolute top-1/3 right-16 hidden h-9 w-9 fill-current text-tint-reading md:block"
        style={{ animationDelay: '2.8s' }}
        strokeWidth={1.5}
      />
    </div>
  );
}
