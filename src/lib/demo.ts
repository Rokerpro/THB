import type { CourseChapter } from "./course.ts";

// The checkpoint on /demo, which works without an account. It is the one drawn on the home page.
export const demoChapter: CourseChapter = {
  id: "demo",
  title: "Keep only what is in stock",
  summary: "filter makes a new array with only the items for which your function returns something true.",
  start_seconds: 0,
  end_seconds: 0,
  checkpoint_seconds: 0,
  questions: [
    {
      id: "demo-1",
      prompt: "What does `[1, 2, 3].filter(n => n > 5)` return?",
      options: ["undefined", "An empty array", "null", "An error"],
      correct_index: 1,
      explanation: "`filter` always gives you a new array, even with nothing in it.",
    },
    {
      id: "demo-2",
      prompt: "`const big = prices.filter(p => p > 100);` What happens to `prices`?",
      options: [
        "It loses the prices of 100 or less",
        "It becomes the same array as big",
        "It is sorted",
        "It does not change",
      ],
      correct_index: 3,
      explanation: "`filter` never changes the array you call it on. The result is a new array.",
    },
    {
      id: "demo-3",
      prompt: "When does `filter` keep an item?",
      options: [
        "When your function returns something true",
        "When your function returns the item's index",
        "When your function returns nothing",
        "When the item is a number",
      ],
      correct_index: 0,
      explanation: "The function is a test. A true result keeps the item, and a false one drops it.",
    },
  ],
  tasks: {
    id: "demo",
    language: "javascript",
    instructions:
      "Write `inStock` so it returns a new array with only the products whose `stock` is above 0.\n\nA product looks like `{ name: \"Mug\", stock: 4 }`.",
    starter_code: "function inStock(products) {\n  // your code here\n}",
    solution_code: "function inStock(products) {\n  return products.filter(p => p.stock > 0);\n}",
    tests: [
      {
        description: "Keeps products with stock above 0",
        code: 'assertEqual(inStock([{ name: "Mug", stock: 4 }]), [{ name: "Mug", stock: 4 }]);',
      },
      { description: "Drops products with 0 stock", code: 'assertEqual(inStock([{ name: "Lamp", stock: 0 }]), []);' },
      {
        description: "Drops products with negative stock",
        code: 'assertEqual(inStock([{ name: "Desk", stock: -1 }]), []);',
      },
    ],
    estimated_minutes: 3,
    hints: [
      "`filter` keeps an item when your function returns something true.",
      "Compare `stock` to a number, so that negatives come out false.",
      "Return `products.filter(...)`. You need `>` between `p.stock` and `0`.",
    ],
  },
};
