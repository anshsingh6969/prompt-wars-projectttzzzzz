import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Archive, Bookmark, Download, FileText, Search, Trash2 } from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { BookmarkRecord, Investigation, ResearchReport } from '../types';
import { InvestigationStatusBadge } from '../components/StatusBadge';

export const KnowledgeArchivePage: React.FC = () => {
  const [investigations, setInvestigations] = useState<Investigation[]>([]);
  const [reports, setReports] = useState<ResearchReport[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkRecord[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadArchive = async () => {
    setLoading(true);
    setError(null);
    try {
      const [invData, repData, bmData] = await Promise.all([
        apiClient.listInvestigations(),
        apiClient.listReports(),
        apiClient.listBookmarks(),
      ]);
      setInvestigations(invData);
      setReports(repData);
      setBookmarks(bmData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Knowledge Archive.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadArchive();
  }, []);

  const handleSaveBookmark = async (inv: Investigation) => {
    const note = window.prompt('Research note for this archive bookmark:', inv.question) ?? '';
    const category = window.prompt('Topic category (e.g., Cardiology, Oncology, Immunology):', 'General Medicine') || 'General Medicine';
    try {
      const saved = await apiClient.saveBookmark({
        investigationId: inv.id,
        category,
        collectionName: 'Primary Lab Archive',
        notes: note,
      });
      setBookmarks((prev) => [saved, ...prev.filter((b) => b.investigationId !== inv.id)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save bookmark.');
    }
  };

  const handleDeleteBookmark = async (id: string) => {
    try {
      await apiClient.deleteBookmark(id);
      setBookmarks((prev) => prev.filter((b) => b.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove bookmark.');
    }
  };

  const handleDeleteInvestigation = async (id: string) => {
    if (!window.confirm('Delete this investigation and its associated records permanently?')) return;
    try {
      await apiClient.deleteInvestigation(id);
      setInvestigations((prev) => prev.filter((i) => i.id !== id));
      setReports((prev) => prev.filter((r) => r.investigationId !== id));
      setBookmarks((prev) => prev.filter((b) => b.investigationId !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete investigation.');
    }
  };

  const categories = useMemo(() => {
    const set = new Set<string>(['ALL']);
    bookmarks.forEach((b) => set.add(b.category));
    return Array.from(set);
  }, [bookmarks]);

  const filteredInvestigations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return investigations.filter(
      (i) => !q || i.title.toLowerCase().includes(q) || i.question.toLowerCase().includes(q)
    );
  }, [investigations, search]);

  const filteredBookmarks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookmarks.filter((b) => {
      const catMatch = categoryFilter === 'ALL' || b.category === categoryFilter;
      const textMatch =
        !q ||
        b.investigationTitle.toLowerCase().includes(q) ||
        b.notes.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [bookmarks, categoryFilter, search]);

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-xs uppercase tracking-widest text-[#D8D2B5]">
          SCIENCE KINGDOM LIBRARY
        </p>
        <h1 className="heading-condensed text-3xl font-extrabold uppercase text-[#EAE6D3]">
          Knowledge Archive
        </h1>
      </div>

      {/* Search Bar */}
      <div className="lab-panel p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-[#53D4DE] absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search archived investigations, reports, notes..."
            className="lab-input pl-9"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="lab-input sm:w-52"
          aria-label="Filter bookmarks by category"
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              Category: {c}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="rounded-lg border border-red-400/50 bg-red-500/10 p-3.5 text-sm text-red-200">{error}</div>
      )}

      {/* Bookmarked Discoveries & Collections */}
      <section className="lab-panel-parchment p-5 space-y-4">
        <div className="flex items-center gap-2 text-[#E8A64D]">
          <Bookmark className="h-5 w-5" />
          <h2 className="heading-condensed text-xl font-bold uppercase text-[#EAE6D3]">
            Bookmarked Collections & Notes ({filteredBookmarks.length})
          </h2>
        </div>

        {filteredBookmarks.length === 0 ? (
          <p className="text-xs text-[#D8D2B5]/70">
            No bookmarks saved yet. Click "Bookmark" on any completed investigation below to organize your archive.
          </p>
        ) : (
          <div className="grid md:grid-cols-2 gap-3">
            {filteredBookmarks.map((bm) => (
              <div key={bm.id} className="rounded-lg border border-[#D8D2B5]/25 bg-[#101819]/85 p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-[10px] uppercase text-[#E8A64D]">
                      {bm.category} // {bm.collectionName}
                    </span>
                    <Link
                      to={`/app/reports/${encodeURIComponent(bm.investigationId)}`}
                      className="block text-sm font-semibold text-[#EAE6D3] hover:text-[#A8D96C] mt-0.5"
                    >
                      {bm.investigationTitle}
                    </Link>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteBookmark(bm.id)}
                    className="text-[#D8D2B5]/50 hover:text-red-300"
                    aria-label="Remove bookmark"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                {bm.notes && <p className="font-note text-base text-[#D8D2B5]/90">{bm.notes}</p>}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Investigation & Report History */}
      <section className="lab-panel p-5 space-y-4">
        <div className="flex items-center gap-2 text-[#53D4DE]">
          <Archive className="h-5 w-5" />
          <h2 className="heading-condensed text-xl font-bold uppercase text-[#EAE6D3]">
            Research History & Reports ({filteredInvestigations.length})
          </h2>
        </div>

        {loading ? (
          <p className="text-sm text-[#D8D2B5]/70">Loading archive...</p>
        ) : filteredInvestigations.length === 0 ? (
          <p className="text-sm text-[#D8D2B5]/70">No investigations found.</p>
        ) : (
          <div className="space-y-3">
            {filteredInvestigations.map((inv) => {
              const hasReport = reports.some((r) => r.investigationId === inv.id);
              return (
                <div
                  key={inv.id}
                  className="rounded-lg border border-[#53D4DE]/20 bg-[#0D1415] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <InvestigationStatusBadge status={inv.status} />
                      <span className="font-mono text-[11px] text-[#53D4DE]">{inv.mode}</span>
                      <span className="font-mono text-[11px] text-[#D8D2B5]/60">
                        {new Date(inv.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-[#EAE6D3] truncate">{inv.title}</h3>
                    <p className="text-xs text-[#D8D2B5]/75 line-clamp-2">{inv.question}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link
                      to={`/app/research-lab?id=${encodeURIComponent(inv.id)}`}
                      className="btn-cyan py-1.5 px-3 text-xs"
                    >
                      Inspect Run
                    </Link>
                    {hasReport && (
                      <>
                        <Link
                          to={`/app/reports/${encodeURIComponent(inv.id)}`}
                          className="btn-science py-1.5 px-3 text-xs"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          Report
                        </Link>
                        <a
                          href={apiClient.getReportPdfUrl(inv.id)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-cyan py-1.5 px-3 text-xs"
                        >
                          <Download className="h-3.5 w-3.5" />
                          PDF
                        </a>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleSaveBookmark(inv)}
                      className="rounded-lg border border-[#E8A64D]/40 px-2.5 py-1.5 text-xs text-[#E8A64D] hover:bg-[#E8A64D]/15"
                    >
                      Bookmark
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteInvestigation(inv.id)}
                      className="rounded-lg border border-red-400/30 px-2.5 py-1.5 text-xs text-red-300 hover:bg-red-500/15"
                      aria-label={`Delete investigation ${inv.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
