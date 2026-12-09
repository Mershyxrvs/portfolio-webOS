import { describe, expect, it, afterEach } from 'vitest';
import { render, screen, cleanup, within } from '@testing-library/react';
import { ResumeWindow } from './ResumeWindow';
import { content } from '../content/content';

afterEach(() => cleanup());

describe('Resume window', () => {
  it('renders summary, experience, education and skills (reused from identity) from the content module', () => {
    render(<ResumeWindow />);
    expect(screen.getByText(content.resume.summary)).toBeInTheDocument();
    for (const job of content.resume.experience) {
      expect(screen.getByText(job.role)).toBeInTheDocument();
      expect(screen.getByText(job.organization)).toBeInTheDocument();
      expect(screen.getByText(job.period)).toBeInTheDocument();
      for (const h of job.highlights) expect(screen.getByText(h)).toBeInTheDocument();
    }
    for (const edu of content.resume.education) {
      expect(screen.getByText(edu.institution)).toBeInTheDocument();
      expect(screen.getByText(edu.qualification)).toBeInTheDocument();
      expect(screen.getByText(edu.period)).toBeInTheDocument();
    }
    const skills = screen.getByRole('list', { name: /skills/i });
    for (const s of content.identity.skills) {
      expect(within(skills).getByText(s)).toBeInTheDocument();
    }
    expect(screen.getByText(content.identity.name)).toBeInTheDocument();
  });

  it('Download PDF button links to the PDF asset with a download attribute', () => {
    render(<ResumeWindow />);
    const link = screen.getByRole('link', { name: /download pdf/i });
    expect(link.getAttribute('href')).toBe(content.identity.resumePath);
    expect(link).toHaveAttribute('download');
  });
});
