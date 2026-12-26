export const LANGUAGE_META = [
  {
    id: 'javascript',
    label: 'JavaScript',
    shortLabel: 'JS',
    runtime: 'Node.js',
    version: '18.20.4',
    compiler: 'nodejs-18.20.4',
    fileName: 'main.js',
    cmMode: { name: 'javascript', json: false },
    badgeBg: 'rgba(250, 204, 21, 0.14)',
    badgeBorder: 'rgba(250, 204, 21, 0.32)',
    badgeColor: '#fde047',
  },
  {
    id: 'typescript',
    label: 'TypeScript',
    shortLabel: 'TS',
    runtime: 'TS Node',
    version: '5.6.2',
    compiler: 'typescript-5.6.2',
    fileName: 'main.ts',
    cmMode: 'text/typescript',
    badgeBg: 'rgba(96, 165, 250, 0.14)',
    badgeBorder: 'rgba(96, 165, 250, 0.32)',
    badgeColor: '#93c5fd',
  },
  {
    id: 'python',
    label: 'Python',
    shortLabel: 'PY',
    runtime: 'CPython',
    version: '3.10.22',
    compiler: 'cpython-3.10.22',
    fileName: 'main.py',
    cmMode: 'python',
    badgeBg: 'rgba(56, 189, 248, 0.14)',
    badgeBorder: 'rgba(56, 189, 248, 0.32)',
    badgeColor: '#7dd3fc',
  },
  {
    id: 'java',
    label: 'Java',
    shortLabel: 'JV',
    runtime: 'OpenJDK',
    version: '21',
    compiler: 'openjdk-jdk-21+35',
    fileName: 'Main.java',
    cmMode: 'text/x-java',
    badgeBg: 'rgba(251, 146, 60, 0.14)',
    badgeBorder: 'rgba(251, 146, 60, 0.32)',
    badgeColor: '#fdba74',
  },
  {
    id: 'csharp',
    label: 'C#',
    shortLabel: 'C#',
    runtime: 'Mono',
    version: '6.12.0',
    compiler: 'mono-6.12.0.199',
    fileName: 'Program.cs',
    cmMode: 'text/x-csharp',
    badgeBg: 'rgba(192, 132, 252, 0.14)',
    badgeBorder: 'rgba(192, 132, 252, 0.32)',
    badgeColor: '#d8b4fe',
  },
  {
    id: 'php',
    label: 'PHP',
    shortLabel: 'PHP',
    runtime: 'PHP CLI',
    version: '8.2.24',
    compiler: 'php-8.2.24',
    fileName: 'index.php',
    cmMode: 'text/x-php',
    badgeBg: 'rgba(129, 140, 248, 0.14)',
    badgeBorder: 'rgba(129, 140, 248, 0.32)',
    badgeColor: '#a5b4fc',
  },
  {
    id: 'c',
    label: 'C',
    shortLabel: 'C',
    runtime: 'GCC',
    version: '13.2.0',
    compiler: 'gcc-13.2.0-c',
    fileName: 'main.c',
    cmMode: 'text/x-csrc',
  },
  {
    id: 'cpp',
    label: 'C++',
    shortLabel: 'C++',
    runtime: 'GCC',
    version: '13.2.0',
    compiler: 'gcc-13.2.0',
    fileName: 'main.cpp',
    cmMode: 'text/x-c++src',
  },
  {
    id: 'go',
    label: 'Go',
    shortLabel: 'GO',
    runtime: 'Go',
    version: '1.16.3',
    compiler: 'go-1.16.3',
    timeoutMs: 65000,
    fileName: 'main.go',
    cmMode: 'text/x-go',
  },
  {
    id: 'rust',
    label: 'Rust',
    shortLabel: 'RS',
    runtime: 'rustc',
    version: '1.100.0',
    compiler: 'rust-1.100.0',
    timeoutMs: 65000,
    fileName: 'main.rs',
    cmMode: 'text/x-rustsrc',
  },
  {
    id: 'sql',
    label: 'SQL',
    shortLabel: 'SQL',
    runtime: 'SQLite',
    version: '3.46.1',
    compiler: 'sqlite-3.46.1',
    fileName: 'main.sql',
    cmMode: 'text/x-sqlite',
  },
];

export const LANGUAGE_VERSIONS = Object.fromEntries(
  LANGUAGE_META.map(({ id, version }) => [id, version])
);

export const getLanguageMeta = (languageId) =>
  LANGUAGE_META.find((lang) => lang.id === languageId) || LANGUAGE_META[0];

export const CODE_SNIPPETS = {
  javascript: `function greet(name) {\n  return \`Hello, \${name}! Welcome to CodeCon.\`;\n}\n\nconsole.log(greet("World"));\n`,
  typescript: `type GreetingParams = {\n  name: string;\n  role: string;\n};\n\nfunction greet({ name, role }: GreetingParams): string {\n  return \`Hello, \${name} (\${role})!\`;\n}\n\nconsole.log(greet({ name: "Alex", role: "Engineer" }));\n`,
  python: `def greet(name: str) -> str:\n    return f"Hello, {name}! Welcome to CodeCon."\n\nprint(greet("World"))\n`,
  java: `public class HelloWorld {\n    public static void main(String[] args) {\n        System.out.println("Hello, World! Welcome to CodeCon.");\n    }\n}\n`,
  csharp: `using System;\n\nnamespace HelloWorld\n{\n    class Hello\n    {\n        static void Main(string[] args)\n        {\n            Console.WriteLine("Hello, World! Welcome to CodeCon.");\n        }\n    }\n}\n`,
  php: `<?php\n\nfunction greet($name) {\n    return "Hello, " . $name . "! Welcome to CodeCon.";\n}\n\necho greet("World") . "\\n";\n`,
  c: `#include <stdio.h>

int main(void) {
    puts("Hello, World! Welcome to CodeCon.");
    return 0;
}
`,
  cpp: `#include <iostream>

int main() {
    std::cout << "Hello, World! Welcome to CodeCon.\\n";
    return 0;
}
`,
  go: `package main

import "fmt"

func main() {
    fmt.Println("Hello, World! Welcome to CodeCon.")
}
`,
  rust: `fn main() {
    println!("Hello, World! Welcome to CodeCon.");
}
`,
  sql: `CREATE TABLE greetings (
    id INTEGER PRIMARY KEY,
    message TEXT NOT NULL
);

INSERT INTO greetings (message) VALUES ('Hello, World! Welcome to CodeCon.');

SELECT message FROM greetings ORDER BY id;
`,
};
