import type { LanguageOption, SupportedLanguageId } from "@/types/compiler";

export const API_BASE_URL = "http://localhost:3001";

export const POLL_INTERVAL_MS = 250;
export const MAX_POLL_DURATION_MS = 60_000;

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    id: "js",
    label: "JavaScript (Node.js)",
    shortLabel: "JavaScript",
    fileName: "main.js",
    runtimeLabel: "Node.js",
    commandPreview: "node main.js",
    dotColorClass: "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.6)]",
    defaultCode: `// Online JavaScript Compiler
function greet(name) {
  return \`Hello, \${name}!\`;
}

console.log(greet("World"));
for (let i = 1; i <= 5; i++) {
  console.log(\`Step \${i}: \${i * i}\`);
}
`,
  },
  {
    id: "py",
    label: "Python 3",
    shortLabel: "Python 3",
    fileName: "main.py",
    runtimeLabel: "Python 3",
    commandPreview: "python3 main.py",
    dotColorClass: "bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.6)]",
    defaultCode: `# Online Python 3 Compiler
def greet(name):
    return f"Hello, {name}!"

print(greet("World"))
for i in range(1, 6):
    print(f"Step {i}: {i * i}")
`,
  },
  {
    id: "C++",
    label: "C++ (GCC)",
    shortLabel: "C++ 17",
    fileName: "main.cpp",
    runtimeLabel: "GCC C++17",
    commandPreview: "g++ main.cpp -o main && ./main",
    dotColorClass: "bg-violet-400 shadow-[0_0_8px_rgba(167,139,250,0.6)]",
    defaultCode: `// Online C++ Compiler
#include <iostream>
using namespace std;

int main() {
    cout << "Hello, World!" << endl;
    for (int i = 1; i <= 5; i++) {
        cout << "Step " << i << ": " << (i * i) << endl;
    }
    return 0;
}
`,
  },
];

export const LANGUAGE_MAP: Record<SupportedLanguageId, LanguageOption> = {
  js: LANGUAGE_OPTIONS[0]!,
  py: LANGUAGE_OPTIONS[1]!,
  "C++": LANGUAGE_OPTIONS[2]!,
};
