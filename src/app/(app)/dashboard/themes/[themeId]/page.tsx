'use client';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Clock, Book, Loader2, ArrowLeft } from 'lucide-react';
import { notFound } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useCollection, useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, doc } from 'firebase/firestore';

export default function ThemeLessonsPage({ params }: { params: { themeId: string } }) {
  const firestore = useFirestore();
  
  const themeRef = useMemoFirebase(() => doc(firestore, 'themes', params.themeId), [firestore, params.themeId]);
  const { data: theme, isLoading: themeLoading } = useDoc(themeRef);

  const lessonsQuery = useMemoFirebase(() => collection(firestore, 'themes', params.themeId, 'lessons'), [firestore, params.themeId]);
  const { data: themeLessons, isLoading: lessonsLoading } = useCollection(lessonsQuery);

  if (themeLoading || lessonsLoading) {
    return (
      <div className="flex justify-center items-center h-full">
        <Loader2 className="h-16 w-16 animate-spin" />
      </div>
    );
  }

  if (!theme) {
    notFound();
  }

  return (
    <div className="grid gap-6">
      <div>
        <Button variant="ghost" asChild className="mb-4">
            <Link href="/dashboard"><ArrowLeft className="mr-2 h-4 w-4" />Back to Topics</Link>
        </Button>
        <h1 className="text-3xl font-bold font-headline">{theme.name}</h1>
        <p className="text-muted-foreground mt-2">{theme.description}</p>
      </div>
      <div className="grid gap-4">
        {themeLessons && themeLessons.length > 0 ? (
          themeLessons.map((lesson: any) => (
            <Link href={`/dashboard/lessons/${lesson.id}`} key={lesson.id} className="block">
              <Card className="hover:border-primary transition-colors duration-300">
                <CardHeader className="flex flex-row items-center justify-between space-y-0">
                  <div className="flex items-center gap-4">
                     <div className="bg-secondary p-3 rounded-lg">
                        <Book className="h-6 w-6 text-primary" />
                     </div>
                     <div>
                        <CardTitle>{lesson.title}</CardTitle>
                        <CardDescription>A foundational lesson to get you started.</CardDescription>
                     </div>
                  </div>
                  <Badge variant="outline" className="flex items-center gap-1.5 whitespace-nowrap">
                    <Clock className="h-4 w-4" />
                    {lesson.duration} min
                  </Badge>
                </CardHeader>
              </Card>
            </Link>
          ))
        ) : (
          <Card>
            <CardContent className="p-6 text-center text-muted-foreground">
              <p>No lessons available for this topic yet. Check back soon!</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
