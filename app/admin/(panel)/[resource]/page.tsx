import { notFound } from 'next/navigation';
import { getResource } from '@/lib/panel';
import ResourceManager from '@/components/admin/ResourceManager';

export default async function ResourcePage({ params }: { params: Promise<{ resource: string }> }) {
  const resource = getResource((await params).resource);
  if (!resource) notFound();
  return <ResourceManager resource={resource} />;
}
