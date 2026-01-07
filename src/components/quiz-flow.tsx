"use client";

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import {
  generateQuizQuestions,
  GenerateQuizQuestionsOutput,
} from '@/ai/flows/generate-quiz-questions';
import {
  providePersonalizedFeedback,
  PersonalizedFeedbackOutput,
} from '@/ai/flows/provide-personalized-feedback';
import type { Lesson } from '@/lib/data';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';

type QuizFlowProps = {
  lesson: Lesson;
};

type QuizAnswers = {
  [key: string]: string;
};

export function QuizFlow({ lesson }: QuizFlowProps) {
  const [quizData, setQuizData] = useState<GenerateQuizQuestionsOutput | null>(null);
  const [feedback, setFeedback] = useState<PersonalizedFeedbackOutput | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [score, setScore] = useState<number | null>(null);

  const form = useForm<QuizAnswers>();

  useEffect(() => {
    async function getQuiz() {
      try {
        const result = await generateQuizQuestions({
          lessonContent: lesson.content,
          numberOfQuestions: 3,
        });
        setQuizData(result);
      } catch (error) {
        console.error('Failed to generate quiz:', error);
      } finally {
        setIsLoading(false);
      }
    }
    getQuiz();
  }, [lesson.content]);

  const onFormSubmit = async (data: QuizAnswers) => {
    if (!quizData) return;

    if (currentQuestionIndex < quizData.questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      setIsSubmitting(true);
      const quizResponses = quizData.questions.map((q, i) => ({
        question: q.question,
        answer: data[`question-${i}`],
        correctAnswer: q.answer,
      }));

      let correctCount = 0;
      quizResponses.forEach((r, i) => {
        if (r.answer?.toLowerCase().trim() === quizData.questions[i].answer.toLowerCase().trim()) {
            correctCount++;
        }
      });
      setScore((correctCount / quizResponses.length) * 100);

      try {
        const feedbackResult = await providePersonalizedFeedback({
          quizResponses,
          lessonContent: lesson.content,
        });
        setFeedback(feedbackResult);
      } catch (error) {
        console.error('Failed to get feedback:', error);
      } finally {
        setIsSubmitting(false);
      }
    }
  };
  
  if (isLoading) {
    return (
      <Card className="w-full max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Generating Quiz...</CardTitle>
          <CardDescription>Our AI is preparing questions for {lesson.title}.</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-40">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  if (!quizData || quizData.questions.length === 0) {
    return (
      <Card className="w-full max-w-2xl mx-auto">
        <CardContent className="p-6 text-center text-muted-foreground">Could not generate a quiz for this lesson.</CardContent>
      </Card>
    );
  }
  
  if (feedback) {
     return (
       <Card className="w-full max-w-2xl mx-auto">
         <CardHeader className="text-center">
           <CardTitle>Quiz Results</CardTitle>
           <CardDescription className="text-2xl font-bold text-primary">{score?.toFixed(0)}%</CardDescription>
         </CardHeader>
         <CardContent className="space-y-4">
           {feedback.feedback.map((fb, index) => {
             const userAnswer = form.getValues(`question-${index}`);
             const correctAnswer = quizData.questions[index].answer;
             const isCorrect = userAnswer?.toLowerCase().trim() === correctAnswer.toLowerCase().trim();
             return (
              <Alert key={index} variant={isCorrect ? 'default' : 'destructive'}>
                {isCorrect ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                <AlertTitle className="font-bold">{fb.question}</AlertTitle>
                <AlertDescription>
                  <p className="mb-2">{fb.feedback}</p>
                  {!isCorrect && <p className="text-xs">Your answer: {userAnswer} | Correct: {correctAnswer}</p>}
                </AlertDescription>
              </Alert>
            );
           })}
         </CardContent>
         <CardFooter className="justify-center">
            <Button onClick={() => window.location.reload()}>Try Again</Button>
         </CardFooter>
       </Card>
     );
  }

  const currentQuestion = quizData.questions[currentQuestionIndex];
  const questionKey = `question-${currentQuestionIndex}` as const;
  const totalQuestions = quizData.questions.length;
  const progress = ((currentQuestionIndex) / totalQuestions) * 100;

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>{lesson.title} Quiz</CardTitle>
        <CardDescription>Question {currentQuestionIndex + 1} of {totalQuestions}</CardDescription>
        <Progress value={progress} className="mt-2" />
      </CardHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onFormSubmit)}>
          <CardContent>
            <FormField
              control={form.control}
              name={questionKey}
              rules={{ required: 'Please select an answer.' }}
              render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormLabel className="text-lg font-semibold">{currentQuestion.question}</FormLabel>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      className="flex flex-col space-y-2"
                    >
                      {currentQuestion.options?.map((option, index) => (
                        <FormItem key={index} className="flex items-center space-x-3 space-y-0 p-3 rounded-lg border border-transparent has-[:checked]:border-primary has-[:checked]:bg-secondary transition-all">
                          <FormControl>
                            <RadioGroupItem value={option} />
                          </FormControl>
                          <FormLabel className="font-normal flex-grow cursor-pointer">{option}</FormLabel>
                        </FormItem>
                      ))}
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
          <CardFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="animate-spin" /> : currentQuestionIndex === totalQuestions - 1 ? 'Finish & See Results' : 'Next Question'}
            </Button>
          </CardFooter>
        </form>
      </Form>
    </Card>
  );
}
