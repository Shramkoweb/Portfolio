import { JsonLd } from '@/components/json-ld';

interface FaqProps {
  items: { question: string; answer: string }[];
}

export function FaqJsonLd({ items }: FaqProps) {
  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: items.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: { '@type': 'Answer', text: item.answer },
        })),
      }}
    />
  );
}

export function FaqList({ items }: FaqProps) {
  return items.map((item) => (
    <div key={item.question}>
      <h3>{item.question}</h3>
      <p>{item.answer}</p>
    </div>
  ));
}
