import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SheetGrid } from '@/components/sheet-grid';
import { PageHeader } from '@/components/ui';
import { getContent } from '@/lib/content';
import { getTopics } from '@/lib/content/topics';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => getContent().categories.map((c) => ({ slug: c.id }));

const find = async ({ params }: Props) => {
  const { slug } = await params;
  return getContent().categories.find((c) => c.id === slug);
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  return { title: (await find(props))?.name };
}

export default async function CategoryPage(props: Props) {
  const category = await find(props);
  if (!category) notFound();
  return (
    <>
      <PageHeader title={category.name}><p className="mt-3 text-lg text-muted">{category.description}</p></PageHeader>
      <div className="page py-8"><SheetGrid topics={getTopics().filter((t) => t.category === category.id)} /></div>
    </>
  );
}
