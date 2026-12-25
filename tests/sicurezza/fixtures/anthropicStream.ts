// A streamed answer of the Messages API (T585), as Anthropic gives it: for the fake upstreams of the tests of the direct route.

export function streamed(text: string, usage = { input_tokens: 1000, output_tokens: 200 }, stopReason = 'end_turn'): string {
  const ev = (type: string, data: Record<string, unknown>) => `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`;
  return (
    ev('message_start', { message: { id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-opus-5-5', content: [], usage: { input_tokens: usage.input_tokens, output_tokens: 1 } } }) +
    ev('content_block_start', { index: 0, content_block: { type: 'thinking', thinking: '' } }) +
    ev('content_block_delta', { index: 0, delta: { type: 'thinking_delta', thinking: 'segreto' } }) +
    ev('content_block_stop', { index: 0 }) +
    ev('content_block_start', { index: 1, content_block: { type: 'text', text: '' } }) +
    ev('ping', {}) +
    ev('content_block_delta', { index: 1, delta: { type: 'text_delta', text: text.slice(0, 3) } }) +
    ev('content_block_delta', { index: 1, delta: { type: 'text_delta', text: text.slice(3) } }) +
    ev('content_block_stop', { index: 1 }) +
    ev('message_delta', { delta: { stop_reason: stopReason }, usage: { output_tokens: usage.output_tokens } }) +
    ev('message_stop', {})
  );
}

