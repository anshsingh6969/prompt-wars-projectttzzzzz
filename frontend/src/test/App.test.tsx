import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '../App';
import { AuthProvider } from '../contexts/AuthContext';
import { DiscoveryReactor, mapInvestigationStatusToReactor } from '../components/DiscoveryReactor';
import { apiClient } from '../services/apiClient';
import { UserProfile } from '../types';

const mockUser: UserProfile = {
  id: 'usr-1',
  email: 'elena@sciencekingdom.org',
  displayName: 'Dr. Elena Vance',
  role: 'RESEARCHER',
  emailVerified: true,
  affiliation: 'Science Kingdom Lab',
  preferences: {
    theme: 'science-kingdom',
    animationsEnabled: true,
    reducedMotion: false,
    notificationsEnabled: true,
    defaultResearchMode: 'QUICK_DISCOVERY',
  },
  createdAt: '2026-12-12T00:00:00Z',
};

describe('MEDISCOPE AI Frontend', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders the cinematic Science Kingdom landing page', async () => {
    vi.spyOn(apiClient, 'getCurrentUser').mockRejectedValue(new Error('Unauthenticated'));

    render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByText(/Rebuilding Medical Knowledge/i)).toBeInTheDocument();
    expect(screen.getByText(/REAL WEB RESEARCH \+ CONTRADICTION DETECTION/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Medical research disclaimer/i)).toBeInTheDocument();
  });

  it('maps investigation statuses accurately in the Discovery Reactor', () => {
    expect(mapInvestigationStatusToReactor(null)).toBe('STANDBY');
    expect(mapInvestigationStatusToReactor('PLANNING')).toBe('PLANNING');
    expect(mapInvestigationStatusToReactor('RESEARCHING')).toBe('RESEARCHING');
    expect(mapInvestigationStatusToReactor('ANALYZING')).toBe('ANALYZING');
    expect(mapInvestigationStatusToReactor('COMPLETED')).toBe('COMPLETED');
    expect(mapInvestigationStatusToReactor('FAILED')).toBe('FAILED');

    render(
      <DiscoveryReactor
        status="RESEARCHING"
        currentStage="Collecting PubMed abstracts via TinyFish"
        progressPercent={55}
        sourcesCollected={3}
        sourcesTarget={5}
        title="GLP-1 Agonist Study"
      />
    );

    const reactor = screen.getByTestId('discovery-reactor');
    expect(reactor).toHaveAttribute('data-reactor-state', 'RESEARCHING');
    expect(screen.getByText(/Sources: 3\/5/i)).toBeInTheDocument();
    expect(screen.getByText(/Collecting PubMed abstracts via TinyFish/i)).toBeInTheDocument();
  });

  it('supports login flow and navigates to Command Center', async () => {
    vi.spyOn(apiClient, 'getCurrentUser').mockRejectedValue(new Error('Unauthenticated'));
    vi.spyOn(apiClient, 'login').mockResolvedValue(mockUser);
    vi.spyOn(apiClient, 'listInvestigations').mockResolvedValue([]);
    vi.spyOn(apiClient, 'listReports').mockResolvedValue([]);
    vi.spyOn(apiClient, 'listBookmarks').mockResolvedValue([]);
    vi.spyOn(apiClient, 'getAgentStatuses').mockResolvedValue([]);

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/auth?mode=login']}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/Email Address/i), 'elena@sciencekingdom.org');
    await user.type(screen.getByLabelText(/Password/i), 'SuperSecurePass123!');
    await user.click(screen.getByRole('button', { name: /Initialize Lab Session/i }));

    await waitFor(() => {
      expect(screen.getByText(/Welcome back, Dr\. Elena Vance/i)).toBeInTheDocument();
    });
  });

  it('submits a research investigation in Research Lab and handles API error honestly', async () => {
    vi.spyOn(apiClient, 'getCurrentUser').mockResolvedValue(mockUser);
    const createSpy = vi.spyOn(apiClient, 'createInvestigation').mockRejectedValue(
      new Error('TinyFish API key is not configured on backend.')
    );

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/app/research-lab']}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByLabelText(/Medical \/ Scientific Research Question/i)).toBeInTheDocument();
    });

    await user.type(
      screen.getByLabelText(/Medical \/ Scientific Research Question/i),
      'What is the evidence for omega-3 supplementation in cardiovascular prevention?'
    );
    await user.click(screen.getByRole('button', { name: /Run Investigation/i }));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledTimes(1);
      expect(screen.getByRole('alert')).toHaveTextContent(/TinyFish API key is not configured/i);
    });
  });

  it('renders Evidence Vault and allows navigating across core Science Kingdom modules', async () => {
    vi.spyOn(apiClient, 'getCurrentUser').mockResolvedValue(mockUser);
    vi.spyOn(apiClient, 'getAllEvidence').mockResolvedValue([
      {
        id: 'ev-1',
        investigationId: 'inv-1',
        sourceId: 'src-1',
        sourceTitle: 'PubMed Randomized Trial',
        sourceUrl: 'https://pubmed.ncbi.nlm.nih.gov/123456/',
        claim: 'Randomized trial demonstrated statistically significant risk reduction.',
        supportingPassage: 'In 800 adults, primary outcome declined by 18%.',
        studyType: 'Randomized Controlled Trial',
        population: '800 adults',
        sampleSize: '800',
        interventions: ['Drug A'],
        comparators: ['Placebo'],
        outcomes: 'Primary event reduction',
        isCausal: true,
        classification: 'SUPPORTING',
        limitations: ['Single geographic cohort'],
        reliabilityNote: 'High — Indexed Biomedical Literature',
        rubricExplanation: 'RCT causal evidence',
      },
    ]);
    vi.spyOn(apiClient, 'getAgentStatuses').mockResolvedValue([
      {
        agentKey: 'query_understanding',
        agentName: 'Query Understanding Agent',
        characterName: 'Dr. Renji Kurosawa',
        characterTitle: 'Chief Scientist',
        responsibilities: ['Topic framing'],
        status: 'IDLE',
      },
    ]);

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/app/evidence-vault']}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Randomized trial demonstrated statistically significant risk reduction/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('link', { name: /Agent Control/i }));
    await waitFor(() => {
      expect(screen.getByText(/Dr\. Renji Kurosawa/i)).toBeInTheDocument();
    });
  });
});
