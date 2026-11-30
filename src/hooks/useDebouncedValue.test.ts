import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useDebouncedValue } from './useDebouncedValue';

describe('useDebouncedValue', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('delays updates until the specified debounce duration elapses', () => {
    vi.useFakeTimers();

    const { result, rerender } = renderHook(({ value, delay }) => useDebouncedValue(value, delay), {
      initialProps: { value: 'LTK', delay: 250 },
    });

    expect(result.current).toBe('LTK');

    rerender({ value: 'LTK-4821', delay: 250 });
    expect(result.current).toBe('LTK');

    act(() => {
      vi.advanceTimersByTime(249);
    });
    expect(result.current).toBe('LTK');

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toBe('LTK-4821');
  });

  it('clears the pending timer deterministically on unmount', () => {
    vi.useFakeTimers();
    const clearTimeoutSpy = vi.spyOn(window, 'clearTimeout');

    const { unmount } = renderHook(() => useDebouncedValue('LTK-9034', 250));
    unmount();

    expect(clearTimeoutSpy).toHaveBeenCalled();
    clearTimeoutSpy.mockRestore();
  });
});
