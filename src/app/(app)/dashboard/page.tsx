'use client';
import Link from 'next/link';
import Image from 'next/image';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { Button } from '@/components/ui/button';
import { ArrowRight, Loader2 } from 'lucide-react';
import { useCollection, useFirestore } from '@/firebase';
import { collection } from 'firebase/firestore';

export default function DashboardPage() {
  const firestore = useFirestore();
  const themesQuery = collection(firestore, 'themes');
  const { data: themes, isLoading } = useCollection(themesQuery);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-full">
        <Loader2 className="h-16 w-16 animate-spin" />
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-bold font-headline">Explore Topics</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {themes?.map((theme: any) => {
          const image = PlaceHolderImages.find((img) => img.id === theme.imageId);
          return (
            <Card key={theme.id} className="flex flex-col overflow-hidden hover:shadow-lg transition-shadow duration-300">
              <CardHeader className="p-0">
                {image && (
                  <Image
                    src={image.imageUrl}
                    alt={image.description}
                    width={400}
                    height={225}
                    className="object-cover aspect-video"
                    data-ai-hint={image.imageHint}
                  />
                )}
              </CardHeader>
              <div className="p-6 flex flex-col flex-grow">
                <CardTitle>{theme.name}</CardTitle>
                <CardDescription className="mt-2 mb-4 flex-grow">{theme.description}</CardDescription>
                <CardFooter className="p-0 pt-4">
                  <Button asChild className="w-full">
                    <Link href={`/dashboard/themes/${theme.id}`}>
                      View Lessons <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </CardFooter>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
