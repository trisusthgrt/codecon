import axios from "axios";

const WANDBOX_URL = "https://wandbox.org/api/compile.json";

const WANDBOX_COMPILERS = {
  javascript: "nodejs-18.20.4",
  typescript: "typescript-5.6.2",
  python: "cpython-3.10.22",
  java: "openjdk-jdk-21+35",
  csharp: "mono-6.12.0.199",
  php: "php-8.2.24",
};

const prepareSource = (language, sourceCode) => {
  if (language === "java") {
    // Wandbox compiles Java as prog.java, so a public class with any other
    // name fails to compile. Dropping the modifier keeps the original class.
    return sourceCode.replace(/\bpublic\s+class\b/g, "class");
  }
  return sourceCode;
};

const normalizeOutput = (value) => (typeof value === "string" ? value : "");

export const executeCode = async (language, sourceCode) => {
  const compiler = WANDBOX_COMPILERS[language];
  if (!compiler) {
    const error = new Error(`Unsupported language: ${language}`);
    throw error;
  }

  try {
    const response = await axios.post(
      WANDBOX_URL,
      {
        compiler,
        code: prepareSource(language, sourceCode),
        stdin: "",
      },
      { timeout: 45000 }
    );

    const result = response.data || {};
    const stdout = normalizeOutput(result.program_output);
    const compilerError = normalizeOutput(
      result.compiler_error || result.compiler_message
    ).trim();
    const programError = normalizeOutput(result.program_error).trim();
    const signal = normalizeOutput(result.signal).trim();
    const stderr = [compilerError, programError, signal && `Signal: ${signal}`]
      .filter(Boolean)
      .join("\n");
    const parsedStatus = Number(result.status);
    const exitCode = Number.isFinite(parsedStatus)
      ? parsedStatus
      : stderr
      ? 1
      : 0;

    return {
      data: {
        run: {
          stdout,
          stderr,
          code: exitCode,
          output: stdout || stderr,
        },
      },
    };
  } catch (error) {
    const remoteMessage =
      (typeof error?.response?.data === "string" && error.response.data) ||
      error?.response?.data?.message;
    const wrapped = new Error(
      remoteMessage || error.message || "Unable to execute code right now."
    );
    wrapped.response = error.response;
    throw wrapped;
  }
};
