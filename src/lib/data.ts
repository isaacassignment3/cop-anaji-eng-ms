export type Theme = {
  id: string;
  title: string;
  description: string;
  imageId: string;
};

export type Lesson = {
  id: string;
  title: string;
  themeId: string;
  duration: number; // in minutes
  content: string;
  imageId: string;
};

export const themes: Theme[] = [
  {
    id: "math",
    title: "Mathematics",
    description:
      "Explore the world of numbers, from basic algebra to advanced calculus.",
    imageId: "theme-math",
  },
  {
    id: "science",
    title: "Science",
    description:
      "Uncover the mysteries of the universe, from the smallest particles to the largest galaxies.",
    imageId: "theme-science",
  },
  {
    id: "history",
    title: "History",
    description:
      "Journey through time and discover the events that shaped our world.",
    imageId: "theme-history",
  },
];

export const lessons: Lesson[] = [
  {
    id: "algebra-101",
    themeId: "math",
    title: "Introduction to Algebra",
    duration: 25,
    imageId: "lesson-algebra",
    content: `
# Welcome to Introduction to Algebra!

Algebra is a branch of mathematics that uses letters and other symbols to represent numbers and quantities in formulae and equations. It's a foundational skill for all higher-level math and many scientific fields.

## Key Concepts

- **Variables:** Symbols (like x or y) that represent an unknown value.
- **Constants:** Fixed values, like 5 or -10.
- **Expressions:** Combinations of variables, constants, and operators (like +, -, *, /). For example, \`2x + 5\`.
- **Equations:** A statement that two expressions are equal. For example, \`2x + 5 = 15\`.

## Solving a Simple Equation

Let's solve the equation \`2x + 5 = 15\`.

1. Our goal is to isolate 'x'.
2. Subtract 5 from both sides: \`2x = 15 - 5\`, which simplifies to \`2x = 10\`.
3. Divide both sides by 2: \`x = 10 / 2\`.
4. The solution is \`x = 5\`.

In this lesson, we will practice these fundamentals with various examples.`,
  },
  {
    id: "geometry-101",
    themeId: "math",
    title: "Basics of Geometry",
    duration: 35,
    imageId: "theme-math",
    content: `# Welcome to Basics of Geometry!\n\nGeometry is the branch of mathematics concerned with properties of space, such as the distance, shape, size, and relative position of figures.`,
  },
  {
    id: "biology-101",
    themeId: "science",
    title: "The Cell",
    duration: 40,
    imageId: "theme-science",
    content: `# Welcome to The Cell!\n\n The cell is the basic structural and functional unit of all known living organisms. It is the smallest unit of life that can replicate independently.`,
  },
  {
    id: "ww2-101",
    themeId: "history",
    title: "World War II Overview",
    duration: 55,
    imageId: "theme-history",
    content: `# Welcome to World War II Overview!\n\nWorld War II was a global war that lasted from 1939 to 1945. It involved the vast majority of the world's countries—including all the great powers—forming two opposing military alliances: the Allies and the Axis.`,
  },
];
