'use server';

/**
 * @fileOverview This file defines a Genkit flow for providing personalized feedback on quiz responses using generative AI.
 *
 * - `providePersonalizedFeedback`: A function that takes quiz responses as input and returns personalized feedback.
 * - `PersonalizedFeedbackInput`: The input type for the `providePersonalizedFeedback` function.
 * - `PersonalizedFeedbackOutput`: The return type for the `providePersonalizedFeedback` function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const PersonalizedFeedbackInputSchema = z.object({
  quizResponses: z.array(
    z.object({
      question: z.string().describe('The quiz question.'),
      answer: z.string().describe('The learner\'s answer to the question.'),
      correctAnswer: z.string().describe('The correct answer to the question.'),
    })
  ).describe('An array of quiz questions, the learner\'s answers, and the correct answers.'),
  lessonContent: z.string().describe('The content of the lesson the quiz is based on.')
});
export type PersonalizedFeedbackInput = z.infer<typeof PersonalizedFeedbackInputSchema>;

const PersonalizedFeedbackOutputSchema = z.object({
  feedback: z.array(
    z.object({
      question: z.string().describe('The quiz question.'),
      feedback: z.string().describe('Personalized feedback on the learner\'s answer.'),
    })
  ).describe('An array of feedback objects, one for each question.'),
});
export type PersonalizedFeedbackOutput = z.infer<typeof PersonalizedFeedbackOutputSchema>;

export async function providePersonalizedFeedback(input: PersonalizedFeedbackInput): Promise<PersonalizedFeedbackOutput> {
  return providePersonalizedFeedbackFlow(input);
}

const prompt = ai.definePrompt({
  name: 'personalizedFeedbackPrompt',
  input: {schema: PersonalizedFeedbackInputSchema},
  output: {schema: PersonalizedFeedbackOutputSchema},
  prompt: `You are an AI tutor providing personalized feedback on a learner's quiz responses. 

  Analyze the learner's answers in relation to the correct answers and the lesson content. Provide constructive and specific feedback for each question, explaining where the learner went wrong and how they can improve. Focus on helping the learner understand the underlying concepts. Each feedback should be no more than 3 sentences.

  Lesson Content: {{{lessonContent}}}

  Quiz Responses:
  {{#each quizResponses}}
  Question: {{{question}}}
  Learner's Answer: {{{answer}}}
  Correct Answer: {{{correctAnswer}}}
  {{/each}}

  Format your response as a JSON array of feedback objects, where each object includes the question and the corresponding feedback. Make sure the feedback is helpful and easy to understand.
  Ensure that the JSON is parseable.
  `,
});

const providePersonalizedFeedbackFlow = ai.defineFlow(
  {
    name: 'providePersonalizedFeedbackFlow',
    inputSchema: PersonalizedFeedbackInputSchema,
    outputSchema: PersonalizedFeedbackOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
