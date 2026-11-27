import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';

describe('JSON Lens Application Integration', () => {
  beforeEach(() => {
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn().mockResolvedValue(undefined),
        readText: vi.fn().mockResolvedValue(''),
      },
    });
    window.localStorage.clear();
  });

  it('renders brand header, tagline, valid status, and initial sample JSON statistics', () => {
    render(<App />);
    expect(screen.getByText('JSON Lens')).toBeInTheDocument();
    expect(screen.getByText('Make sense of your JSON.')).toBeInTheDocument();
    expect(screen.getByTestId('validation-status')).toHaveTextContent('Valid JSON');
    expect(Number(screen.getByTestId('stat-keys').textContent)).toBeGreaterThan(10);
  });

  it('minifies and formats JSON via toolbar controls', () => {
    render(<App />);
    const textarea = screen.getByTestId('json-input-textarea') as HTMLTextAreaElement;

    const minifyBtn = screen.getByRole('button', { name: /^Minify$/i });
    fireEvent.click(minifyBtn);
    expect(textarea.value.split('\n').length).toBe(1);

    const formatBtn = screen.getByRole('button', { name: /^Format$/i });
    fireEvent.click(formatBtn);
    expect(textarea.value.split('\n').length).toBeGreaterThan(10);
  });

  it('detects invalid JSON and shows meaningful syntax error diagnostics', () => {
    render(<App />);
    const textarea = screen.getByTestId('json-input-textarea');
    fireEvent.change(textarea, { target: { value: '{\n  "broken": true,\n}' } });

    expect(screen.getByTestId('validation-status')).toHaveTextContent(/Invalid JSON/i);
    expect(screen.getByTestId('json-error-banner')).toBeInTheDocument();
  });

  it('searches across keys and values in the interactive tree', () => {
    render(<App />);
    const searchInput = screen.getByTestId('tree-search-input');
    fireEvent.change(searchInput, { target: { value: 'us-east-1' } });

    const matchBadge = screen.getByTestId('search-match-count');
    expect(Number(matchBadge.textContent)).toBeGreaterThanOrEqual(1);
  });

  it('copies JSONPath when clicking a tree node', () => {
    render(<App />);
    const serviceNode = screen.getByTestId('tree-node-$.service');
    fireEvent.click(serviceNode);

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('$.service');
    expect(screen.getByTestId('selected-node-path')).toHaveTextContent('$.service');
    expect(screen.getByTestId('copied-path-banner')).toHaveTextContent('$.service');
  });

  it('supports Expand All, Collapse All, Clear, and Sample JSON Reset', () => {
    render(<App />);
    const collapseAllBtn = screen.getByRole('button', { name: /Collapse all tree nodes/i });
    fireEvent.click(collapseAllBtn);
    expect(screen.queryByTestId('tree-node-$.cluster.region')).not.toBeInTheDocument();

    const expandAllBtn = screen.getByRole('button', { name: /Expand all tree nodes/i });
    fireEvent.click(expandAllBtn);
    expect(screen.getByTestId('tree-node-$.cluster.region')).toBeInTheDocument();

    const clearBtn = screen.getByRole('button', { name: /^Clear$/i });
    fireEvent.click(clearBtn);
    expect(screen.getByTestId('validation-status')).toHaveTextContent('Awaiting JSON Input');

    const sampleBtn = screen.getByRole('button', { name: /^Sample JSON$/i });
    fireEvent.click(sampleBtn);
    expect(screen.getByTestId('validation-status')).toHaveTextContent('Valid JSON');
  });
});
