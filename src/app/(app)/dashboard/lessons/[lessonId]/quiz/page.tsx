'use client';
import { notFound, useParams } from 'next/navigation';
// import { QuizFlow } from '@/components/quiz-flow';
import { useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export default function QuizPage() {
  const params = useParams();
  const lessonId = Array.isArray(params.lessonId) ? params.lessonId[0] : params.lessonId;
  const firestore = useFirestore();
  
  const lessonRef = useMemoFirebase(() => doc(firestore, 'lessons', lessonId), [firestore, lessonId]);
  const { data: lesson, isLoading } = useDoc(lessonRef);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-full">
        <Loader2 className="h-16 w-16 animate-spin" />
      </div>
    );
  }

  if (!lesson) {
    notFound();
  }

  return (
    <div className="flex justify-center items-start pt-8">
      {/* <QuizFlow lesson={lesson as any} /> */}
      <Card><CardContent><p className="p-6">Quiz functionality has been temporarily disabled to resolve build issues.</p></CardContent></Card>
    </div>
  );
}
