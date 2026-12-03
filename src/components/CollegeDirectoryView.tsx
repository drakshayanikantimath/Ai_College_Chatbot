import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  ExternalLink,
  Globe,
  GraduationCap,
  MapPin,
  MessageSquare,
  Phone,
  Search,
  Users,
} from 'lucide-react';
import campusBanner from '../assets/images/college_campus_banner_1796274103367.jpg';
import type { CollegeFullProfile, CollegeRecord } from '../types.ts';

interface CollegeDirectoryViewProps {
  colleges: CollegeRecord[];
  districts: string[];
  institutionCategories: string[];
  selectedCollegeId: number | null;
  onSelectCollegeForChat: (college: CollegeRecord) => void;
}

export const CollegeDirectoryView: React.FC<CollegeDirectoryViewProps> = ({
  colleges,
  districts,
  institutionCategories,
  selectedCollegeId,
  onSelectCollegeForChat,
}) => {
  const [search, setSearch] = useState('');
  const [district, setDistrict] = useState('All');
  const [category, setCategory] = useState('All');
  const [branch, setBranch] = useState('');
  const [filteredColleges, setFilteredColleges] = useState<CollegeRecord[]>(colleges);
  const [filtering, setFiltering] = useState(false);

  const [detailCollegeId, setDetailCollegeId] = useState<number | null>(null);
  const [profile, setProfile] = useState<CollegeFullProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);

  useEffect(() => {
    setFilteredColleges(colleges);
  }, [colleges]);

  useEffect(() => {
    const controller = new AbortController();
    const runFilter = async () => {
      if (!search.trim() && district === 'All' && category === 'All' && !branch.trim()) {
        setFilteredColleges(colleges);
        return;
      }
      setFiltering(true);
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set('search', search.trim());
        if (district !== 'All') params.set('district', district);
        if (category !== 'All') params.set('category', category);
        if (branch.trim()) params.set('branch', branch.trim());

        const res = await fetch(`/api/colleges?${params.toString()}`, { signal: controller.signal });
        if (res.ok) {
          const data = (await res.json()) as { colleges: CollegeRecord[] };
          setFilteredColleges(data.colleges);
        }
      } catch {
        // Ignore aborted fetch
      } finally {
        setFiltering(false);
      }
    };
    const timer = setTimeout(() => void runFilter(), 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, district, category, branch, colleges]);

  const openProfile = async (collegeId: number) => {
    setDetailCollegeId(collegeId);
    setLoadingProfile(true);
    try {
      const res = await fetch(`/api/colleges/${collegeId}`);
      if (res.ok) {
        setProfile((await res.json()) as CollegeFullProfile);
      }
    } finally {
      setLoadingProfile(false);
    }
  };

  if (detailCollegeId !== null) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setDetailCollegeId(null);
              setProfile(null);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to VTU Directory</span>
          </button>

          {profile && (
            <button
              type="button"
              onClick={() => onSelectCollegeForChat(profile.college)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg"
            >
              <MessageSquare className="w-4 h-4" aria-hidden="true" />
              <span>Ask AI About This College</span>
            </button>
          )}
        </div>

        {loadingProfile || !profile ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
            Loading verified institution profile...
          </div>
        ) : (
          <div className="space-y-6">
            {/* Verified General Information */}
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold uppercase tracking-wide text-blue-900">
                    {profile.college.district} District · {profile.college.category}
                  </div>
                  <h1 className="font-display text-2xl font-bold text-slate-900">{profile.college.name}</h1>
                  <p className="text-sm text-slate-600 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                    <span>{profile.college.address}</span>
                  </p>
                </div>
                <div className="text-xs text-slate-500 shrink-0 space-y-1 md:text-right">
                  <div>College Code: {profile.college.collegeCode || 'Verify in KEA Matrix'}</div>
                  <div>Last Updated: {profile.college.updatedAt.slice(0, 10)}</div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 text-sm">
                <div className="flex items-center gap-2 text-slate-700">
                  <Phone className="w-4 h-4 text-blue-900 shrink-0" aria-hidden="true" />
                  <span>{profile.college.contactNumber || 'Refer to official website'}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <Globe className="w-4 h-4 text-blue-900 shrink-0" aria-hidden="true" />
                  <a
                    href={profile.college.website}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-900 underline hover:text-blue-700 truncate inline-flex items-center gap-1"
                  >
                    <span>{profile.college.website}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </a>
                </div>
                <div className="text-slate-600">
                  Est. Year: <span className="font-medium text-slate-800">{profile.college.establishmentYear || 'Verify via website'}</span>
                </div>
              </div>
            </section>

            {/* Departments & Courses */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Departments ({profile.departments.length})
                </h2>
                {profile.departments.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Not yet published by College Admin. Verify official departments at{' '}
                    <a href={profile.college.website} target="_blank" rel="noreferrer" className="text-blue-900 underline">
                      {profile.college.website}
                    </a>
                    .
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {profile.departments.map((d) => (
                      <div key={d.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                        <div className="text-sm font-semibold text-slate-900">
                          {d.name} <span className="text-xs font-mono text-blue-900">({d.code})</span>
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">{d.description}</p>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Courses &amp; Branches ({profile.courses.length})
                </h2>
                {profile.courses.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Not yet published by College Admin. Verify approved courses &amp; intake at{' '}
                    <a href={profile.college.website} target="_blank" rel="noreferrer" className="text-blue-900 underline">
                      {profile.college.website}
                    </a>
                    .
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {profile.courses.map((c) => (
                      <div key={c.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                        <div className="text-sm font-semibold text-slate-900">{c.courseName}</div>
                        <div className="text-xs text-slate-600 mt-0.5">
                          {c.degreeType} · Duration: {c.duration} · Intake: {c.intake}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* Admissions & Fees */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <h2 className="font-display text-lg font-bold text-slate-900">Admissions &amp; Calendar</h2>
                {profile.admissions.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Institution-specific admission schedule has not yet been published by College Admin. General VTU / KEA KCET &amp; COMEDK guidelines apply.
                  </p>
                ) : (
                  profile.admissions.map((adm) => (
                    <div key={adm.id} className="space-y-2 text-sm text-slate-700">
                      <p><span className="font-semibold text-slate-900">Procedure:</span> {adm.procedureDetails}</p>
                      <p><span className="font-semibold text-slate-900">Eligibility:</span> {adm.eligibilityCriteria}</p>
                      <p><span className="font-semibold text-slate-900">Documents:</span> {adm.requiredDocuments}</p>
                      <p><span className="font-semibold text-slate-900">Categories:</span> {adm.admissionCategories}</p>
                    </div>
                  ))
                )}
              </section>

              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <h2 className="font-display text-lg font-bold text-slate-900">Fee Structure</h2>
                {profile.fees.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    College-specific fee structure has not yet been published by College Admin. Check KEA / COMEDK official fee matrix or contact {profile.college.contactNumber}.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="py-2 pr-3">Quota</th>
                          <th className="py-2 pr-3">Program</th>
                          <th className="py-2">Annual Fee</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {profile.fees.map((f) => (
                          <tr key={f.id}>
                            <td className="py-2 pr-3 font-medium text-slate-900">{f.quotaCategory}</td>
                            <td className="py-2 pr-3 text-slate-600">{f.courseOrProgram}</td>
                            <td className="py-2 font-semibold text-blue-900">{f.annualFee}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>

            {/* Facilities, Faculty & Placements */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <h2 className="font-display text-lg font-bold text-slate-900">Facilities</h2>
                {profile.facilities.length === 0 ? (
                  <p className="text-sm text-slate-500">Not yet published by College Admin.</p>
                ) : (
                  <div className="space-y-2">
                    {profile.facilities.map((fac) => (
                      <div key={fac.id} className="text-sm">
                        <div className="font-semibold text-slate-900">{fac.facilityType}: {fac.title}</div>
                        <p className="text-xs text-slate-600">{fac.details}</p>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <h2 className="font-display text-lg font-bold text-slate-900">Faculty Directory</h2>
                {profile.faculty.length === 0 ? (
                  <p className="text-sm text-slate-500">Not yet published by College Admin.</p>
                ) : (
                  <div className="space-y-2">
                    {profile.faculty.map((f) => (
                      <div key={f.id} className="text-sm">
                        <div className="font-semibold text-slate-900">{f.name}</div>
                        <div className="text-xs text-slate-600">{f.designation} · {f.departmentName}</div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <h2 className="font-display text-lg font-bold text-slate-900">Placements &amp; Training</h2>
                {profile.placements.length === 0 ? (
                  <p className="text-sm text-slate-500">Verified placement stats await College Admin update.</p>
                ) : (
                  profile.placements.map((pl) => (
                    <div key={pl.id} className="space-y-1.5 text-xs text-slate-700">
                      <p><strong className="text-slate-900">Summary:</strong> {pl.placementSummary}</p>
                      <p><strong className="text-slate-900">Companies:</strong> {pl.visitingCompanies}</p>
                      <p><strong className="text-slate-900">Training:</strong> {pl.trainingActivities}</p>
                    </div>
                  ))
                )}
              </section>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Editorial Hero Banner */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-blue-900">
            VTU Belagavi Regional Centre · Multi-College Directory
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 leading-tight">
            Explore Verified VTU-Affiliated Engineering Colleges
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Search all {colleges.length} official regional institutions across {districts.length} districts in Karnataka. Select your college to view verified institution data and launch the college-scoped AI Enquiry Chatbot.
          </p>
          <div className="flex flex-wrap items-center gap-6 pt-2 text-xs font-medium text-slate-700">
            <span className="inline-flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-blue-900" aria-hidden="true" />
              <span className="tabular-nums font-bold text-slate-900">{colleges.length}</span> VTU Institutions
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-blue-900" aria-hidden="true" />
              <span className="tabular-nums font-bold text-slate-900">{districts.length}</span> Districts Covered
            </span>
            <span className="inline-flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4 text-blue-900" aria-hidden="true" />
              Affiliated, Government &amp; Architecture
            </span>
          </div>
        </div>
        <div className="lg:col-span-5 h-52 lg:h-auto bg-slate-100">
          <img
            src={campusBanner}
            alt="VTU Belagavi regional engineering campus architecture"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      {/* Search & Multi-Facet Filter Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search your college name..."
              aria-label="Search your college name"
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              aria-label="Filter by district"
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
            >
              <option value="All">All Districts ({districts.length})</option>
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter by institution category"
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
            >
              <option value="All">All Categories</option>
              {institutionCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <input
              type="text"
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              placeholder="Branch (e.g. CSE)"
              aria-label="Filter by engineering branch"
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
            />
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>
            {filtering
              ? 'Filtering directory...'
              : `Showing ${filteredColleges.length} of ${colleges.length} official VTU Belagavi regional institutions`}
          </span>
          {(search || district !== 'All' || category !== 'All' || branch) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setDistrict('All');
                setCategory('All');
                setBranch('');
              }}
              className="font-semibold text-blue-900 hover:underline"
            >
              Reset Filters
            </button>
          )}
        </div>
      </section>

      {/* Colleges Grid */}
      {filteredColleges.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          No colleges matched your search criteria. Try clearing the branch or district filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredColleges.map((col) => {
            const isSelected = selectedCollegeId === col.id;
            return (
              <article
                key={col.id}
                className={`bg-white rounded-xl p-5 flex flex-col justify-between gap-4 border transition-colors ${
                  isSelected ? 'border-blue-900 ring-1 ring-blue-900' : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-blue-900">{col.district}</span>
                    <span className="text-slate-500 truncate">{col.category}</span>
                  </div>
                  <h2 className="font-display text-base font-bold text-slate-900 leading-snug">
                    {col.name}
                  </h2>
                  <p className="text-xs text-slate-600 flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{col.address}</span>
                  </p>
                  <div className="text-xs text-slate-500 space-y-1 pt-1">
                    <div className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                      <span>{col.contactNumber || 'Refer to website'}</span>
                    </div>
                    <div className="flex items-center gap-1.5 truncate">
                      <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                      <a
                        href={col.website}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-900 hover:underline truncate"
                      >
                        {col.website}
                      </a>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => void openProfile(col.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                  >
                    <Users className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>View Profile</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectCollegeForChat(col)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg transition-colors"
                  >
                    <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isSelected ? 'Ask AI (Active)' : 'Select & Ask AI'}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
