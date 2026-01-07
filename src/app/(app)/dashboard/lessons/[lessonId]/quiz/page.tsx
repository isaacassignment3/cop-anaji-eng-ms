import { notFound } from 'next/navigation';
import { lessons } from '@/lib/data';
import { QuizFlow } from '@/components/quiz-flow';

export default function QuizPage({ params }: { params: { lessonId: string } }) {
  const lesson = lessons.find(l => l.id === params.lessonId);

  if (!lesson) {
    notFound();
  }

  return (
    <div className="flex justify-center items-start pt-8">
      <QuizFlow lesson={lesson} />
    </div>
  );
}
