import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { executeCode } from './wandbox';

const EMPTY_CONSOLE = { output: '', outputState: 'idle', execMeta: null };

export function useCodeExecution() {
  const [execution, setExecution] = useState(EMPTY_CONSOLE);
  const executionIdRef = useRef(0);

  useEffect(() => () => {
    executionIdRef.current += 1;
  }, []);

  const clearOutput = useCallback(() => {
    executionIdRef.current += 1;
    setExecution(EMPTY_CONSOLE);
  }, []);

  const run = useCallback(async (language, code) => {
    const executionId = ++executionIdRef.current;
    if (!code.trim()) {
      setExecution({ output: 'Write some code before running.', outputState: 'error', execMeta: null });
      return false;
    }

    setExecution((previous) => ({ ...previous, outputState: 'running', execMeta: null }));
    const started = performance.now();
    const duration = () => Math.max(1, Math.round(performance.now() - started));

    try {
      const response = await executeCode(language, code);
      if (executionId !== executionIdRef.current) return false;
      const result = response.data?.run;
      if (!result) {
        setExecution({
          output: 'Unexpected response received from execution engine.',
          outputState: 'error',
          execMeta: { durationMs: duration(), exitCode: 1 },
        });
        return false;
      }

      const { stdout, stderr, code: exitCode = stderr ? 1 : 0 } = result;
      const text = [stdout, stderr].filter(Boolean).join('\n');
      setExecution({
        output: text || 'Program finished with no output.',
        outputState: exitCode === 0 ? 'success' : 'error',
        execMeta: { durationMs: duration(), exitCode },
      });
      return true;
    } catch (error) {
      if (executionId !== executionIdRef.current) return false;
      setExecution({
        output: error.message || 'Unable to execute code right now.',
        outputState: 'error',
        execMeta: { durationMs: duration(), exitCode: 1 },
      });
      toast.error('Execution failed');
      return false;
    }
  }, []);

  return { execution, run, clearOutput };
}
