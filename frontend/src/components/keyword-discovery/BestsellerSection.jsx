import BestsellerCarousel from '../BestsellerCarousel';
import { useRemoteResource } from '../../hooks/useRemoteResource';

export default function BestsellerSection() {
  const resource = useRemoteResource('/api/insights/bestsellers');
  return <BestsellerCarousel resource={resource} />;
}
