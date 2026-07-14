import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import AccessControlPage from '@/app/owner/access/page';

// Mock Next.js router
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
}));

describe('Access Control Page', () => {
  it('renders the header and search bar', () => {
    render(<AccessControlPage />);
    
    // Check for main title
    expect(screen.getByRole('heading', { name: 'Access Control' })).toBeInTheDocument();
    
    // Check for search input
    expect(screen.getByPlaceholderText(/search roles/i)).toBeInTheDocument();
  });

  it('renders all 19 roles in the table by default', () => {
    render(<AccessControlPage />);
    
    // The component maps over ROLES to create 19 buttons with class .table-row
    const rowElements = document.querySelectorAll('.table-row');
    expect(rowElements.length).toBe(19);
  });

  it('filters roles based on search input', async () => {
    render(<AccessControlPage />);
    
    const searchInput = screen.getByPlaceholderText(/search roles/i);
    fireEvent.change(searchInput, { target: { value: 'waiter' } });
    
    await waitFor(() => {
      // The header is one row, plus the 'waiter' role, makes 2 rows total in the container
      const rowElements = document.querySelectorAll('.table-row');
      expect(rowElements.length).toBe(1); // excluding header, which is .table-header-cell / .table-head
      expect(screen.getByText('Waiter')).toBeInTheDocument();
    });
  });

  it('opens the role detail modal when Edit is clicked', async () => {
    render(<AccessControlPage />);
    
    // Find the first Edit button (Platform Owner)
    const editButtons = screen.getAllByText('Edit');
    fireEvent.click(editButtons[0]);
    
    // Verify modal appears with specific role details
    await waitFor(() => {
      // The modal header displays the role name directly
      expect(screen.getByRole('heading', { name: 'Platform Owner' })).toBeInTheDocument();
      expect(screen.getByText('Save Changes')).toBeInTheDocument();
    });
  });
});
