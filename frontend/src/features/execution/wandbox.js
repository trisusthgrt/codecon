import axios from "axios";
import { getLanguageMeta } from "../languages/catalog";

const WANDBOX_URL = "https://wandbox.org/api/compile.json";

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
  const meta = getLanguageMeta(language);
  if (meta.id !== language) {
    throw new Error(`Unsupported language: ${language}`);
  }

  try {
    const response = await axios.post(
      WANDBOX_URL,
      {
        compiler: meta.compiler,
        code: prepareSource(language, sourceCode),
        stdin: "",
      },
      { timeout: meta.timeoutMs ?? 45000 }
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
    let exitCode = Number(result.status ?? NaN);
    if (signal || !Number.isInteger(exitCode)) {
      exitCode = stderr ? 1 : 0;
    }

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
    const timedOut =
      error.code === "ECONNABORTED" || error.code === "ETIMEDOUT" || error.response?.status === 504;
    const remoteMessage = timedOut
      ? "Wandbox did not return a result in time. Try running the code again."
      : (typeof error.response?.data === "string" && error.response.data) ||
        error.response?.data?.message;
    const wrapped = new Error(
      remoteMessage || error.message || "Unable to execute code right now."
    );
    wrapped.response = error.response;
    throw wrapped;
  }
};
