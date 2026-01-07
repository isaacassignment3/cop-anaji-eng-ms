'use client';
import Image from 'next/image';
import Link from 'next/link';
import { notFound, useParams } from 'next/navigation';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { Button } from '@/components/ui/button';
import { ArrowRight, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';

// This is a naive markdown parser for demonstration.
// For a real app, use a library like 'react-markdown'.
function SimpleMarkdown({ content }: { content: string }) {
  if (!content) return null;
  const elements = content.trim().split('\n\n').map((block, blockIndex) => {
    const lines = block.split('\n');
    const firstLine = lines[0];

    if (firstLine.startsWith('# ')) {
      return <h1 key={blockIndex} className="text-3xl font-bold mt-8 mb-4 font-headline">{firstLine.substring(2)}</h1>;
    }
    if (firstLine.startsWith('## ')) {
      return <h2 key={blockIndex} className="text-2xl font-bold mt-6 mb-3 font-headline">{firstLine.substring(3)}</h2>;
    }
    if (firstLine.startsWith('- ')) {
      return (
        <ul key={blockIndex} className="list-disc pl-6 space-y-2 my-4">
          {lines.map((line, lineIndex) => (
            <li key={lineIndex}>{line.substring(2)}</li>
          ))}
        </ul>
      );
    }
    return <p key={blockIndex} className="my-4 leading-relaxed">{block}</p>;
  });

  return <div className="prose prose-blue dark:prose-invert max-w-none">{elements}</div>
}

export default function LessonPage() {
  const params = useParams();
  const lessonId = Array.isArray(params.lessonId) ? params.lessonId[0] : params.lessonId;
  const firestore = useFirestore();

  // Note: This assumes lessons are stored in a top-level 'lessons' collection for direct lookup.
  // If they are in a subcollection, the path needs to be adjusted e.g. doc(firestore, 'themes', themeId, 'lessons', lessonId)
  // For this example, we'll assume a 'lessons' collection.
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

  const image = PlaceHolderImages.find((img) => img.id === lesson.imageId);

  return (
    <div className="max-w-4xl mx-auto">
      <Card>
        <CardContent className="p-6 md:p-8">
          <div className="space-y-4">
            <h1 className="text-4xl font-bold font-headline tracking-tight">{lesson.title}</h1>
            <p className="text-lg text-muted-foreground">Duration: {lesson.duration} minutes</p>
            {image && (
              <div className="my-6 overflow-hidden rounded-lg">
                <Image
                  src={image.imageUrl}
                  alt={image.description}
                  width={800}
                  height={450}
                  className="object-cover aspect-video w-full"
                  data-ai-hint={image.imageHint}
                />
              </div>
            )}
            <Separator />
            <SimpleMarkdown content={lesson.content} />
          </div>
        </CardContent>
      </Card>
      <div className="mt-8 flex justify-end">
        <Button asChild size="lg">
          <Link href={`/dashboard/lessons/${lesson.id}/quiz`}>
            Test Your Knowledge
            <ArrowRight className="ml-2 h-5 w-5" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
