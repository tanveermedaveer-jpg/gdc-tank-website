import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Download, FileText, Search, Trophy } from 'lucide-react';
import { subscribePublishedMeritLists } from '../lib/meritLists';

const programFilters = [
  'All Programs',
  'Primary',
  'Middle',
  'Matric',
  'F.A',
  'F.Sc',
  'ICS',
  'BS'
];

const getProgramFilterOptions = (lists, selectedProgram) => {
  const exactPrograms = [...new Set(lists.map((list) => list.program).filter(Boolean))].sort();
  if (selectedProgram && !programFilters.includes(selectedProgram) && !exactPrograms.includes(selectedProgram)) {
    exactPrograms.unshift(selectedProgram);
  }
  return [...programFilters, ...exactPrograms.filter((item) => !programFilters.includes(item))];
};

const matchesProgramFilter = (list, filter) => {
  if (filter === 'All Programs') return true;
  const program = `${list.program_level} ${list.program}`.toLowerCase();
  if (filter === 'F.Sc') return program.includes('f.sc') || program.includes('fsc');
  if (filter === 'F.A') return program.includes('f.a') || program.includes('fa ');
  if (['Primary', 'Middle', 'Matric', 'ICS', 'BS'].includes(filter)) return program.includes(filter.toLowerCase());
  return list.program === filter;
};

const formatDate = (date) => {
  if (!date) return 'Date not specified';
  const parsed = new Date(`${date}T00:00:00`);
  return Number.isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString('en-PK', { year: 'numeric', month: 'short', day: 'numeric' });
};

export default function MeritList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [lists, setLists] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [round, setRound] = useState('All Rounds');
  const [quota, setQuota] = useState('All Quotas');
  const initialProgram = searchParams.get('program') || 'All Programs';
  const [program, setProgram] = useState(initialProgram);

  useEffect(() => {
    setProgram(searchParams.get('program') || 'All Programs');
  }, [searchParams]);

  useEffect(() => {
    setIsLoading(true);
    const handleLoadError = (error) => {
      console.error('Unable to load public merit lists:', error);
      setLoadError(error.message || 'Published merit lists could not be loaded. Please try again later.');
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

  const quotas = useMemo(
    () => [...new Set(lists.map((list) => list.quota).filter(Boolean))].sort(),
    [lists]
  );
  const programOptions = useMemo(
    () => getProgramFilterOptions(lists, program),
    [lists, program]
  );

  const visibleLists = useMemo(() => {
    const query = search.trim().toLowerCase();
    return lists.filter((list) => {
      if (!matchesProgramFilter(list, program)) return false;
      if (round !== 'All Rounds' && Number(list.round_number) !== Number(round)) return false;
      if (quota !== 'All Quotas' && list.quota !== quota) return false;
      if (!query) return true;
      return (list.student_rows || []).some((student) => [
        student.studentName,
        student.applicationId,
        student.rollNumber
      ].some((value) => String(value || '').toLowerCase().includes(query)));
    });
  }, [lists, program, quota, round, search]);

  const updateProgram = (value) => {
    setProgram(value);
    const next = new URLSearchParams(searchParams);
    if (value === 'All Programs') next.delete('program');
    else next.set('program', value);
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <header className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-800 px-4 py-12 text-white sm:py-16">
        <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-teal-300/10 blur-3xl" />
        <div className="relative mx-auto max-w-7xl">
          <div className="flex items-center gap-3 text-teal-200">
            <Trophy className="h-6 w-6" />
            <span className="text-xs font-bold uppercase tracking-[.2em]">Academic Session 2026-27</span>
          </div>
          <h1 className="mt-4 font-serif text-3xl font-extrabold sm:text-5xl">Published Merit Lists</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-emerald-100 sm:text-base">
            Search official program, quota, and round-wise merit lists published by Captain Ashfaq Shaheed Degree College, Tank.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/admission" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-emerald-950 hover:bg-emerald-50">
              Admission Overview <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/apply" className="inline-flex items-center gap-2 rounded-xl border border-white/40 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/10">
              Apply Online <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <section aria-label="Search and filter merit lists" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="mb-4 flex items-center gap-2">
            <Search className="h-5 w-5 text-teal-700 dark:text-teal-400" />
            <h2 className="font-bold text-slate-900 dark:text-white">Find a Merit List or Student</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Program / Level
              <select value={program} onChange={(event) => updateProgram(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                {programOptions.map((filter) => <option key={filter}>{filter}</option>)}
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Merit List Round
              <select value={round} onChange={(event) => setRound(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                <option>All Rounds</option>
                <option value="1">1st Merit List</option>
                <option value="2">2nd Merit List</option>
                <option value="3">3rd Merit List</option>
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Quota
              <select value={quota} onChange={(event) => setQuota(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                <option>All Quotas</option>
                {quotas.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Student Name, Application ID, or Roll Number
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search published student rows" className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </label>
          </div>
        </section>

        <section className="mt-7 space-y-5" aria-live="polite">
          {isLoading ? (
            <p className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900" role="status">Loading published merit lists…</p>
          ) : loadError ? (
            <p className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm font-semibold text-rose-700" role="alert">{loadError}</p>
          ) : visibleLists.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
              <FileText className="mx-auto h-8 w-8 text-slate-400" />
              <h2 className="mt-3 font-bold text-slate-800 dark:text-white">No matching published lists</h2>
              <p className="mt-1 text-sm text-slate-500">Try another program, round, quota, or search term.</p>
            </div>
          ) : visibleLists.map((list) => {
            const query = search.trim().toLowerCase();
            const students = (list.student_rows || []).filter((student) => !query || [
              student.studentName,
              student.applicationId,
              student.rollNumber
            ].some((value) => String(value || '').toLowerCase().includes(query)));
            return (
              <article key={list.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-col gap-4 border-b border-slate-100 p-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                  <div className="min-w-0">
                    <p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-teal-700 dark:text-teal-400">{list.session} · {list.quota}</p>
                    <p className="mt-1 text-[10px] font-bold uppercase tracking-wide text-slate-400">Captain Ashfaq Shaheed Degree College, Tank</p>
                    <h2 className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">{list.program}</h2>
                    <p className="mt-1 text-xs text-slate-500">{list.program_level} · {list.round_number}{list.round_number === 1 ? 'st' : list.round_number === 2 ? 'nd' : 'rd'} Merit List · Published {formatDate(list.published_date)}</p>
                  </div>
                  <a href={list.pdf_url} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-xs font-bold text-white hover:bg-teal-800">
                    <Download className="h-4 w-4" /> View / Download PDF
                  </a>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-xs">
                    <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                      <tr>
                        <th className="px-5 py-3">Rank</th>
                        <th className="px-5 py-3">Application ID</th>
                        <th className="px-5 py-3">Roll Number</th>
                        <th className="px-5 py-3">Student Name</th>
                        <th className="px-5 py-3">Marks</th>
                        <th className="px-5 py-3">Merit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {students.map((student) => (
                        <tr key={student.applicationId} className="text-slate-700 dark:text-slate-200">
                          <td className="px-5 py-3 font-bold">#{student.rank}</td>
                          <td className="px-5 py-3 font-semibold text-teal-800 dark:text-teal-300">{student.applicationId}</td>
                          <td className="px-5 py-3">{student.rollNumber || '—'}</td>
                          <td className="px-5 py-3 font-semibold">{student.studentName}</td>
                          <td className="px-5 py-3">{student.marksObtained}/{student.marksTotal}</td>
                          <td className="px-5 py-3 font-bold">{Number(student.meritPct).toFixed(2)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>
            );
          })}
        </section>
      </main>
    </div>
  );
}
