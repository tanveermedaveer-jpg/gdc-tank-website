import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Download, FileText, Search, Trophy } from 'lucide-react';
import { subscribePublishedMeritLists } from '../lib/meritLists';
import { COLLEGE_NAME, formatMeritListDate, formatMeritListRound } from '../lib/meritListUtils';

const formatPercentage = (value) => {
  const percentage = Number(value);
  return Number.isFinite(percentage) ? `${percentage.toFixed(2)}%` : '—';
};

export default function MeritListDetail() {
  const { id } = useParams();
  const [lists, setLists] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    setIsLoading(true);
    const handleLoadError = (error) => {
      console.error('Unable to load the published merit list:', error);
      setLoadError(error.message || 'This merit list could not be loaded. Please try again later.');
      setIsLoading(false);
    };
    try {
      return subscribePublishedMeritLists((publishedLists) => {
        setLists(publishedLists);
        setLoadError('');
        setIsLoading(false);
      }, handleLoadError);
    } catch (error) {
      handleLoadError(error);
      return undefined;
    }
  }, []);

  const meritList = lists.find((item) => item.id === id);
  const visibleStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    const students = meritList?.student_rows || [];
    if (!query) return students;
    return students.filter((student) => [
      student.applicationId,
      student.studentName,
      student.fatherName,
      student.rollNumber,
      student.remarks,
      student.meritStatus
    ].some((value) => String(value || '').toLowerCase().includes(query)));
  }, [meritList, search]);

  if (isLoading) {
    return (
      <main className="flex min-h-[50vh] flex-1 items-center justify-center px-4">
        <p className="rounded-xl border border-slate-200 bg-white px-6 py-4 text-sm font-semibold text-slate-500 shadow-sm dark:border-slate-800 dark:bg-slate-900" role="status">
          Loading merit list…
        </p>
      </main>
    );
  }

  if (loadError || !meritList) {
    return (
      <main className="mx-auto flex min-h-[50vh] w-full max-w-4xl flex-1 flex-col items-center justify-center px-4 py-12 text-center">
        <FileText className="h-10 w-10 text-slate-400" />
        <h1 className="mt-4 text-xl font-extrabold text-slate-900 dark:text-white">
          {loadError ? 'Merit list unavailable' : 'Published merit list not found'}
        </h1>
        <p className="mt-2 max-w-lg text-sm text-slate-500 dark:text-slate-400">
          {loadError || 'This list may have been removed or its browser data is no longer available.'}
        </p>
        <Link to="/merit-list" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-800">
          <ArrowLeft className="h-4 w-4" /> View All Merit Lists
        </Link>
      </main>
    );
  }

  const pdfName = `${meritList.program || 'merit-list'}-round-${meritList.round_number}.pdf`;

  return (
    <div className="min-h-screen flex-1 bg-slate-50 dark:bg-slate-950">
      <header className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-800 px-4 py-10 text-white sm:py-14">
        <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-teal-300/10 blur-3xl" />
        <div className="relative mx-auto max-w-7xl">
          <Link to="/merit-list" className="inline-flex items-center gap-2 text-xs font-bold text-teal-100 transition-colors hover:text-white">
            <ArrowLeft className="h-4 w-4" /> View All Merit Lists
          </Link>
          <div className="mt-6 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <div className="flex items-center gap-3 text-teal-200">
                <Trophy className="h-6 w-6" />
                <span className="text-xs font-bold uppercase tracking-[.2em]">Academic Session {meritList.session || '2026-27'}</span>
              </div>
              <p className="mt-4 text-xs font-bold uppercase tracking-[.16em] text-amber-200">{meritList.quota}</p>
              <h1 className="mt-2 font-serif text-3xl font-extrabold sm:text-5xl">
                {meritList.title || `${meritList.program} - ${formatMeritListRound(meritList.round_number)}`}
              </h1>
              <p className="mt-3 text-sm text-emerald-100 sm:text-base">{COLLEGE_NAME}</p>
              <p className="mt-1 text-sm font-semibold text-teal-100">{meritList.program} · {formatMeritListRound(meritList.round_number)}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              {meritList.pdf_url ? (
                <>
                  <a href={meritList.pdf_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-white/40 px-4 py-3 text-xs font-bold text-white transition-colors hover:bg-white/10">
                    <FileText className="h-4 w-4" /> View PDF
                  </a>
                  <a href={meritList.pdf_url} download={pdfName} className="inline-flex items-center gap-2 rounded-xl bg-amber-300 px-4 py-3 text-xs font-extrabold text-emerald-950 transition-colors hover:bg-amber-200">
                    <Download className="h-4 w-4" /> Download PDF
                  </a>
                </>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <section aria-labelledby="important-dates-heading" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="mb-4 flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-teal-700 dark:text-teal-300" />
            <h2 id="important-dates-heading" className="font-bold text-slate-900 dark:text-white">Important Dates</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800">
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Merit List Published</p>
              <p className="mt-1 text-sm font-bold text-slate-800 dark:text-white">{formatMeritListDate(meritList.published_date)}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800">
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Academic Session</p>
              <p className="mt-1 text-sm font-bold text-slate-800 dark:text-white">{meritList.session || '2026-27'}</p>
            </div>
          </div>
        </section>

        <section className="mt-7 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-4 border-b border-slate-100 p-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">Complete Student Merit List</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {visibleStudents.length} of {(meritList.student_rows || []).length} students · ranked by merit
              </p>
            </div>
            <label className="relative block w-full sm:max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name, father name, or ID"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-800 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </label>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left text-xs">
              <thead className="bg-slate-50 text-[10px] font-extrabold uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                <tr>
                  <th className="px-4 py-3"># / Rank</th>
                  <th className="px-4 py-3">Application / Tracking ID</th>
                  <th className="px-4 py-3">Student Name</th>
                  <th className="px-4 py-3">Father Name</th>
                  <th className="px-4 py-3">Total Marks</th>
                  <th className="px-4 py-3">Obtained Marks</th>
                  <th className="px-4 py-3">Percentage</th>
                  <th className="px-4 py-3">Remarks / Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {visibleStudents.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-sm text-slate-500">
                      No students match this search.
                    </td>
                  </tr>
                ) : visibleStudents.map((student, index) => (
                  <tr key={student.applicationId || `${student.rank}-${index}`} className="text-slate-700 dark:text-slate-200">
                    <td className="px-4 py-3 font-extrabold text-teal-800 dark:text-teal-300">#{student.rank || index + 1}</td>
                    <td className="px-4 py-3 font-semibold">{student.applicationId || '—'}</td>
                    <td className="px-4 py-3 font-bold">{student.studentName || '—'}</td>
                    <td className="px-4 py-3">{student.fatherName || '—'}</td>
                    <td className="px-4 py-3">{student.marksTotal ?? '—'}</td>
                    <td className="px-4 py-3">{student.marksObtained ?? '—'}</td>
                    <td className="px-4 py-3 font-bold">{formatPercentage(student.meritPct)}</td>
                    <td className="px-4 py-3">{student.remarks || student.meritStatus || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            This published snapshot is preserved with the merit-list record for consistent viewing.
          </p>
          <Link to="/merit-list" className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-700 hover:border-teal-500 hover:text-teal-700 dark:border-slate-700 dark:text-slate-200">
            <ArrowLeft className="h-4 w-4" /> View All Merit Lists
          </Link>
        </div>
      </main>
    </div>
  );
}
