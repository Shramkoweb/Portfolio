import Image from 'next/image';

import type { LinkedinTestimonial } from '@/lib/types';

interface Props {
  feedbackList: LinkedinTestimonial[];
}

function LinkedinFeedback(props: Props) {
  const { feedbackList } = props;

  return (
    <section>
      <h2>Feedback ❤️</h2>

      <ul className="m-0 grid list-none grid-cols-1 gap-8 p-0">
        {feedbackList.map((feedback) => (
          <li className="m-0 p-0" key={feedback.author.name}>
            <blockquote className="m-0 border-0 p-0">
              <cite className="flex">
                <Image
                  width={64}
                  height={64}
                  sizes="64px"
                  className="m-0 h-16 w-16 rounded-lg"
                  src={feedback.author.avatar}
                  alt={`${feedback.author.name} avatar`}
                />

                <div className="ml-3 flex flex-col">
                  <a
                    href={feedback.author.linkedinLink}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <h3 className="not-prose">{feedback.author.name}</h3>
                  </a>
                  <p className="m-0 text-xs text-gray-700 dark:text-gray-300">
                    {`${feedback.author.position} `}
                    <a
                      href={feedback.author.company.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      @{feedback.author.company.name}
                    </a>
                  </p>
                </div>
              </cite>
              <p>{feedback.text}</p>
            </blockquote>
          </li>
        ))}
      </ul>
    </section>
  );
}

export { LinkedinFeedback };
