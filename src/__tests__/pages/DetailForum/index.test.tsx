import React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import DetailForum from '../../../pages/DetailForum';

const useSessionMock = vi.fn();
const usePostDetailMock = vi.fn();
const useCreateCommentMock = vi.fn();

vi.mock('../../../features/auth/useSession', () => ({
  useSession: () => useSessionMock(),
}));

vi.mock('../../../queries/usePostQueries', () => ({
  usePostDetail: () => usePostDetailMock(),
}));

vi.mock('../../../queries/useCommentQueries', () => ({
  useCreateComment: () => useCreateCommentMock(),
}));

vi.mock('../../../components/layout/Navbar', () => ({
  default: () => <div data-testid="navbar" />,
}));

vi.mock('../../../components/ui/Skeleton', () => ({
  SkeletonCard: () => <div data-testid="skeleton-card" />,
}));

vi.mock('../../../components/ui/Toast', () => ({
  useToast: () => ({
    contextHolder: null,
    success: vi.fn(),
    error: vi.fn(),
  }),
}));

const basePost = {
  title: 'Pertanyaan',
  nama: 'Budi',
  role: 'ORANG_TUA',
  time: '2026-06-16T00:00:00.000Z',
  content: 'Isi pertanyaan',
  comments: [],
};

function renderAt(path: string, routePath: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path={routePath} element={<DetailForum />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('DetailForum', () => {
  beforeEach(() => {
    useSessionMock.mockReset();
    usePostDetailMock.mockReset();
    useCreateCommentMock.mockReset();
    useCreateCommentMock.mockReturnValue({ mutate: vi.fn(), isPending: false });

    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation(() => ({
        matches: false,
        media: '',
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    class ResizeObserverMock {
      observe() {}
      unobserve() {}
      disconnect() {}
    }

    Object.defineProperty(window, 'ResizeObserver', {
      writable: true,
      value: ResizeObserverMock,
    });
  });

  test('orang tua kembali ke daftar forum yang tepat', () => {
    useSessionMock.mockReturnValue({
      user: { id: 1, role: 'ORANG_TUA' },
      role: 'ORANG_TUA',
    });
    usePostDetailMock.mockReturnValue({ data: basePost, isLoading: false });

    renderAt('/orangtua/forum/1', '/orangtua/forum/:id');

    expect(screen.getByRole('link', { name: /kembali ke daftar pertanyaan/i })).toHaveAttribute(
      'href',
      '/orangtua/forum'
    );
  });

  test('tenaga kesehatan kembali ke daftar forum tenaga kesehatan', () => {
    useSessionMock.mockReturnValue({
      user: { id: 2, role: 'TENAGA_KESEHATAN' },
      role: 'TENAGA_KESEHATAN',
    });
    usePostDetailMock.mockReturnValue({ data: basePost, isLoading: false });

    renderAt('/tenkes/balita/1', '/tenkes/balita/:id');

    expect(screen.getByRole('link', { name: /kembali ke daftar pertanyaan/i })).toHaveAttribute(
      'href',
      '/tenkes/forum'
    );
  });

  test('menampilkan komentar dari detail post', () => {
    useSessionMock.mockReturnValue({
      user: { id: 1, role: 'ORANG_TUA' },
      role: 'ORANG_TUA',
    });
    usePostDetailMock.mockReturnValue({
      data: {
        ...basePost,
        comments: [
          {
            comment_id: 10,
            nama: 'Bidan Sari',
            role: 'TENAGA_KESEHATAN',
            time: '2026-06-17T08:00:00.000Z',
            content: 'Coba perbanyak protein.',
          },
        ],
      },
      isLoading: false,
    });

    renderAt('/orangtua/forum/1', '/orangtua/forum/:id');

    expect(screen.getByText('Komentar (1)')).toBeInTheDocument();
    expect(screen.getByText('Coba perbanyak protein.')).toBeInTheDocument();
    expect(screen.queryByText('Belum ada komentar')).not.toBeInTheDocument();
  });

  test('tidak crash saat post belum punya field comment atau masih loading', () => {
    useSessionMock.mockReturnValue({
      user: { id: 1, role: 'ORANG_TUA' },
      role: 'ORANG_TUA',
    });
    const { comments: _omit, ...postTanpaKomentar } = basePost;
    usePostDetailMock.mockReturnValue({ data: postTanpaKomentar, isLoading: false });

    const { unmount } = renderAt('/orangtua/forum/1', '/orangtua/forum/:id');
    expect(screen.getByText('Komentar (0)')).toBeInTheDocument();
    expect(screen.getByText('Belum ada komentar')).toBeInTheDocument();
    unmount();

    usePostDetailMock.mockReturnValue({ data: undefined, isLoading: true });
    renderAt('/orangtua/forum/1', '/orangtua/forum/:id');
    expect(screen.getAllByTestId('skeleton-card').length).toBeGreaterThan(0);
  });
});
