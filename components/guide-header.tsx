import { ArticleDates } from '@/components/article-dates';

interface GuideHeaderProps {
  heading: string;
  createDate: number;
  updateDate?: number | null;
}

export function GuideHeader(props: GuideHeaderProps) {
  const { heading, createDate, updateDate = null } = props;

  return (
    <div className="mb-8 flex w-full justify-between">
      <div>
        <h1 className="mb-4 text-3xl font-bold tracking-tight text-black md:text-5xl dark:text-white">
          {heading}
        </h1>
        <ArticleDates createDate={createDate} updateDate={updateDate} />
      </div>
    </div>
  );
}
