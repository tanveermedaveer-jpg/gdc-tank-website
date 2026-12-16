import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Award, CalendarDays, ClipboardList, Search, Trophy } from 'lucide-react';
import { subscribePublishedMeritLists } from '../lib/meritLists';
import { COLLEGE_NAME, formatMeritListDate, formatMeritListRound } from '../lib/meritListUtils';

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

const matchesSearch = (list, search) => {
  const query = search.trim().toLowerCase();
  if (!query) return true;
  const metadata = [list.title, list.program, list.program_level, list.quota, list.session, list.id];
  const studentRows = (list.student_rows || []).flatMap((student) => [
    student.studentName,
    student.fatherName,
    student.applicationId,
    student.rollNumber,
    student.remarks,
    student.meritStatus
  ]);
  return [...metadata, ...studentRows].some((value) =>
    String(value || '').toLowerCase().includes(query)
  );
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

  const visibleLists = useMemo(() => lists.filter((list) => {
    if (!matchesProgramFilter(list, program)) return false;
    if (round !== 'All Rounds' && Number(list.round_number) !== Number(round)) return false;
    if (quota !== 'All Quotas' && list.quota !== quota) return false;
    return matchesSearch(list, search);
  }), [lists, program, quota, round, search]);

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
            Browse official program, quota, and round-wise merit lists published by {COLLEGE_NAME}.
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
              Search list or student name, father name, ID, or roll number
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search published merit lists" className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </label>
          </div>
        </section>

        <section className="mt-7" aria-live="polite">
          {isLoading ? (
            <p className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900" role="status">Loading published merit lists…</p>
          ) : loadError ? (
            <p className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm font-semibold text-rose-700" role="alert">{loadError}</p>
          ) : visibleLists.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
              <ClipboardList className="mx-auto h-8 w-8 text-slate-400" />
              <h2 className="mt-3 font-bold text-slate-800 dark:text-white">No matching published lists</h2>
              <p className="mt-1 text-sm text-slate-500">Try another program, round, quota, or search term.</p>
            </div>
          ) : (
            <>
              <div className="mb-4 flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                  {visibleLists.length} published merit list{visibleLists.length === 1 ? '' : 's'}
                </p>
                {search || program !== 'All Programs' || round !== 'All Rounds' || quota !== 'All Quotas' ? (
                  <Link to="/merit-list" className="text-xs font-bold text-teal-700 hover:underline dark:text-teal-300">
                    View All Merit Lists
                  </Link>
                ) : null}
              </div>
              <div className="grid gap-5 lg:grid-cols-2">
                {visibleLists.map((list) => (
                  <article key={list.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
                    <div className="border-b border-slate-100 bg-gradient-to-r from-emerald-950 to-teal-800 px-5 py-4 text-white dark:border-slate-800">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="rounded-xl bg-white/10 p-2.5"><Award className="h-5 w-5 text-amber-300" /></span>
                          <div className="min-w-0">
                            <p className="truncate text-[10px] font-bold uppercase tracking-[.15em] text-teal-200">{list.session || '2026-27'} · {list.quota}</p>
                            <h2 className="mt-1 truncate text-base font-extrabold">{list.program}</h2>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full bg-amber-300/15 px-3 py-1 text-[10px] font-extrabold text-amber-200">
                          {formatMeritListRound(list.round_number)}
                        </span>
                      </div>
                    </div>
                    <div className="p-5">
                      <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">{COLLEGE_NAME}</p>
                      <div className="mt-4 grid grid-cols-2 gap-3">
                        <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
                          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Program</p>
                          <p className="mt-1 text-sm font-bold text-slate-800 dark:text-white">{list.program}</p>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
                          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Quota</p>
                          <p className="mt-1 text-sm font-bold text-slate-800 dark:text-white">{list.quota}</p>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
                          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Merit List No.</p>
                          <p className="mt-1 text-sm font-bold text-slate-800 dark:text-white">{list.round_number}</p>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
                          <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                            <CalendarDays className="h-3 w-3" /> Published Date
                          </p>
                          <p className="mt-1 text-sm font-bold text-slate-800 dark:text-white">{formatMeritListDate(list.published_date)}</p>
                        </div>
                      </div>
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {(list.student_rows || []).length} student{(list.student_rows || []).length === 1 ? '' : 's'} listed
                        </p>
                        <Link to={`/merit-list/${encodeURIComponent(list.id)}`} className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-teal-800">
                          View Merit List <ArrowRight className="h-4 w-4" />
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
