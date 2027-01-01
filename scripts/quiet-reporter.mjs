// Prints failing tests and a short summary. Passing tests stay silent.
import { relative } from 'node:path';

function fileOf(data) {
  return data?.file ? relative(process.cwd(), data.file) : '';
}

function isFileWrapper(data) {
  const error = data.details?.error;
  return error?.failureType === 'testCodeFailure' && error.cause === 'test failed';
}

function formatError(error) {
  if (!error) return '';
  const cause = error.cause && error.cause !== 'test failed' ? error.cause : error;
  return String(cause.stack || cause.message || cause);
}

export default async function* quietReporter(source) {
  const stderr = new Map();
  const failedFiles = new Set();
  let summary;

  for await (const event of source) {
    const data = event.data ?? {};
    if (event.type === 'test:stderr') {
      const file = data.file ?? '';
      stderr.set(file, (stderr.get(file) ?? '') + data.message);
      continue;
    }
    if (event.type === 'test:fail') {
      if (data.details?.type === 'suite') continue;
      if (isFileWrapper(data)) {
        if (!failedFiles.has(data.file)) {
          const where = fileOf(data) || data.name;
          yield `\n✖ ${where}\n${stderr.get(data.file) ?? ''}${formatError(data.details?.error)}\n`;
        }
        continue;
      }
      failedFiles.add(data.file);
      const where = fileOf(data);
      const line = data.line ? `:${data.line}` : '';
      yield `\n✖ ${data.name}\n  ${where}${line}\n${formatError(data.details?.error)}\n`;
      continue;
    }
    if (event.type === 'test:summary' && data.file == null) summary = data;
  }

  const counts = summary?.counts ?? {};
  const parts = [`${counts.passed ?? 0} passed`, `${counts.failed ?? 0} failed`];
  if (counts.skipped) parts.push(`${counts.skipped} skipped`);
  if (counts.todo) parts.push(`${counts.todo} todo`);
  if (counts.cancelled) parts.push(`${counts.cancelled} cancelled`);
  yield parts.join(', ') + '\n';
}
