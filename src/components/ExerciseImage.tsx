import { Dumbbell } from 'lucide-react';
import { useState } from 'react';
import type { Exercise } from '../domain';
export function ExerciseImage({ exercise, images, eager = false }: { exercise: Exercise; images: Record<string, string>; eager?: boolean }) {
  const [failedUrl, setFailedUrl] = useState('');
  const src = exercise.image_url.startsWith('upload:') ? images[exercise.id] : exercise.image_url;
  return <div className="exercise-image">{src && failedUrl !== src ? <img src={src} alt={exercise.name} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setFailedUrl(src)} /> : <Dumbbell size={36} strokeWidth={1.2} aria-hidden="true" />}</div>;
}
