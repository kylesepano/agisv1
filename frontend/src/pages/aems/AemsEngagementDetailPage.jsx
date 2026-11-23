import { useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  BarChart3,
  CalendarDays,
  CheckSquare,
  ChevronDown,
  FileText,
  Folder,
  Info,
  LockKeyhole,
  Settings,
  Target,
} from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import useRecordView from "../../hooks/useRecordView";
import { aemsEngagementApi } from "../../services/api";
import { planningActivities, surveySections } from "../../components/aems/surveyDefinition";

const phaseOrder = {
  FOUNDATION: 1,
  PLANNING: 1,
  EXECUTION: 2,
  ISSUES_AFR: 3,
  CONFERENCES: 4,
  REPORTING: 5,
  COMPLETION_TRANSFER: 6,
  CLOSURE: 6,
};

const tabRequirements = {
  details: { minimumPhase: 0 },
  planning: { minimumPhase: 1 },
  execution: { minimumPhase: 2, reason: "Complete the Planning stage before Execution is available." },
  issues: { minimumPhase: 3, reason: "Move the engagement to Audit Issues before this workspace is available." },
  afrs: { minimumPhase: 3, reason: "Move the engagement to Audit Issues before AFRs are available." },
  reporting: { minimumPhase: 5, reason: "Complete the preceding engagement stages before Reporting is available." },
  completion: { minimumPhase: 6, reason: "Issue the audit report before Completion & Transfer is available." },
  activity: { minimumPhase: 0 },
};


function formatDate(value, withTime = false) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  }).format(new Date(value.includes("T") ? value : `${value}T00:00:00`));
}

function duration(start, end) {
  if (!start || !end) return "—";
  return `${Math.max(
    1,
    Math.floor(
      (new Date(`${end}T00:00:00`) - new Date(`${start}T00:00:00`)) /
        86400000,
    ) + 1,
  )} days`;
}

function Section({ icon: Icon, title, children, className = "" }) {
  return (
    <section className={`overflow-hidden rounded-md border border-[#75b5d2] bg-[#f4f9ff] ${className}`}>
      <header className="flex items-center gap-3 border-b border-[#75b5d2] bg-[#d7e9f8] px-5 py-3 text-[#123a98]">
        <Icon size={26} />
        <h3 className="text-lg font-semibold">{title}</h3>
      </header>
      <div className="px-3 py-4 sm:px-6">{children}</div>
    </section>
  );
}

function Row({ label, children }) {
  return (
    <div className="grid gap-2 py-1.5 text-sm sm:grid-cols-[11rem_minmax(0,1fr)]">
      <dt className="text-[#123a98]">{label}</dt>
      <dd className="min-w-0 wrap-anywhere text-slate-700">{children || "—"}</dd>
    </div>
  );
}

export default function AemsEngagementDetailPage() {
  const { engagementId } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [engagement, setEngagement] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const planningActivity = searchParams.has("activity") && Number(searchParams.get("activity")) >= 0 && Number(searchParams.get("activity")) < planningActivities.length ? Number(searchParams.get("activity")) : null;
  const [summarySection, setSummarySection] = useState(null);
  const requestedTab = searchParams.get("tab");
  const tab = ["details", "planning", "execution", "reporting", "completion", "activity"].includes(requestedTab)
    ? requestedTab
    : "details";

  useEffect(() => {
    let active = true;
    aemsEngagementApi
      .show(engagementId)
      .then((record) => active && setEngagement(record))
      .catch((reason) => active && setError(reason.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [engagementId]);

  useRecordView(engagement, {
    module: "AEMS",
    recordType: "AuditEngagement",
    code: (record) => record.engagementCode,
    label: (record) => `${record.engagementCode} — ${record.title}`,
  });

  if (loading) {
    return <main className="grid min-h-[60vh] place-items-center bg-[#eef7fa]"><span className="h-10 w-10 animate-spin rounded-full border-2 border-sky-200 border-t-sky-700" /></main>;
  }
  if (!engagement) {
    return <main className="bg-[#eef7fa] p-8"><div className="rounded border border-red-300 bg-red-50 p-4 text-red-700">{error || "The engagement could not be found."}</div></main>;
  }

  const snapshot = engagement.sourceSnapshot ?? {};
  const plan = snapshot.plan ?? {};
  const source = engagement.sourceType === "PLANNED";
  const currentPhaseOrder = phaseOrder[engagement.phase] ?? 1;
  const tabs = [
    ["planning", "Planning", FileText],
    ["execution", "Execution", Settings],
    ["reporting", "Reporting", BarChart3],
    ["completion", "Completion & Transfer", CheckSquare],
  ];

  return (
    <main className="mx-auto min-w-0 max-w-[1750px] bg-[#eef7fa] px-3 py-5 text-[#10389a] sm:px-8">
      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-sky-700 sm:text-sm">
        <Link className="hover:text-sky-900 hover:underline" to="/dashboard">Home</Link>
        <span className="text-slate-400">›</span>
        <Link className="hover:text-sky-900 hover:underline" to="/audit-engagement-management">Audit Engagements</Link>
        <span className="text-slate-400">›</span>
        <span aria-current="page">Audit Engagement Details</span>
      </nav>
      <div className="hidden">
        Home <span className="mx-2 text-slate-400">›</span> Audit Engagements{" "}
        <span className="mx-2 text-slate-400">›</span> Audit Engagement Details
      </div>

      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 sm:gap-y-4">
            <h2 className="text-3xl font-semibold tracking-tight text-[#073b9b] sm:text-[2.35rem]">Audit Engagement Details</h2>
            <span className="text-sm text-red-500">[{tab === "planning" ? "WF-SCR-210-01" : "WF-SCR-200-03"}]</span>
          </div>
          <p className="mt-1 text-sm text-[#154da8]">View the authoritative details of this audit engagement and access its component workspaces.</p>
        </div>
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:gap-3" role="group" aria-label="Engagement actions">
          <button className="col-span-2 min-h-11 rounded-md border border-slate-400 bg-white px-3 py-2 text-sm text-slate-700 sm:px-5 sm:text-base" onClick={() => navigate("/audit-engagement-management")} type="button">← Back to AEM Workspace</button>
          <button className="min-h-11 rounded-md border border-slate-400 bg-white px-3 py-2 text-sm text-slate-700 sm:px-8 sm:text-base" onClick={() => navigate(`/audit-engagement-management/edit?engagementId=${engagement.id}&source=${engagement.sourceType === "SPECIAL" ? "unplanned" : "planned"}`)} type="button">Edit Engagement</button>
          <button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-[#087bea] px-3 py-2 text-sm text-white sm:px-8 sm:text-base" type="button">More Actions <ChevronDown className="shrink-0" size={16} /></button>
        </div>
      </div>

      <div className="mb-5 grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <section className="grid min-w-0 grid-cols-1 gap-6 rounded-lg border-2 border-[#2294d2] bg-[#f7fbff] px-4 py-6 sm:px-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="wrap-anywhere border-b border-[#78afca] pb-4 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-8">
          <strong className="block text-3xl text-[#123a98]">{engagement.engagementCode}</strong>
          <h3 className="mt-2 text-xl font-semibold text-[#123a98]">{engagement.title}</h3>
          <p className="mt-1 text-sm">{engagement.offices?.[0]?.name ?? "Office not assigned"}{engagement.offices?.[0]?.code ? ` (${engagement.offices[0].code})` : ""}</p>
        </div>
        <dl className="border-b border-[#78afca] pb-4 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-8">
          <Row label="Engagement Source:">{source ? "Internal Audit Planning (IAP)" : "Authorized Unplanned Engagement"}</Row>
          <Row label={source ? "Plan Reference No:" : "Authority Reference No:"}>{source ? plan.code : engagement.specialAuthorityReference}</Row>
          <Row label="Audit Year:">{engagement.auditYear ?? plan.fiscalYear ?? new Date(engagement.plannedStartDate ?? engagement.createdAt).getFullYear()}</Row>
          <Row label="Period Covered:">{formatDate(engagement.periodCoveredStartDate ?? plan.periodStart)} - {formatDate(engagement.periodCoveredEndDate ?? plan.periodEnd)}</Row>
        </dl>
        <div className="flex min-w-0 flex-col justify-between gap-3">
          <ul className="space-y-1 text-sm">
            {[
              "Engagement Source & Authorization",
              "Engagement Identity",
              "Initial Engagement Direction",
              "Audit Team & Office Order",
            ].map((item) => <li key={item}><button className="flex w-full items-center justify-between gap-3 text-left hover:text-sky-600" onClick={() => setSummarySection(summarySection === item ? null : item)} type="button"><span>{item}:</span><span className="text-xl leading-none text-[#75b5d2]">›</span></button>{summarySection === item && <p className="mt-1 rounded border border-sky-200 bg-sky-50 px-2 py-1.5 text-xs text-slate-600">{item === "Engagement Source & Authorization" ? (source ? `IAP: ${plan.code ?? "not recorded"}` : `Authority: ${engagement.specialAuthorityReference ?? "not recorded"}`) : item === "Engagement Identity" ? `${engagement.title} • ${engagement.offices?.[0]?.name ?? "Office not assigned"}` : item === "Initial Engagement Direction" ? ((engagement.auditAreas ?? []).map((area) => area.name).join(", ") || "No audit areas recorded") : `AEO: ${engagement.initialTeamPlan?.aeoReference ?? "not yet issued"}`}</p>}</li>)}
          </ul>
          <button className="self-end rounded-md border-2 border-[#2294d2] bg-white px-7 py-2 text-sm font-medium text-[#123a98] hover:bg-sky-50" onClick={() => setSearchParams({ tab: "details" })} type="button">View Full Details</button>
        </div>
      </section>
      <section className="rounded-lg border-2 border-[#75b5d2] bg-[#f7fbff]">
        <header className="grid grid-cols-[1fr_auto] border-b border-[#75b5d2] bg-[#d7e9f8] px-5 py-2 font-semibold text-[#123a98]"><span>Progress</span><span>Status</span></header>
        <ol className="space-y-1 px-5 py-3 text-sm">
          {[
            ["Authorization", ["AUTHORIZED", "ENGAGEMENT_PLANNING", "ENTRY_CONFERENCE", "FIELDWORK", "FINDINGS_COMMUNICATION", "EXIT_CONFERENCE", "REPORTING", "ISSUED", "CLOSURE_REVIEW", "COMPLETED", "CLOSED"]],
            ["Planning", ["ENGAGEMENT_PLANNING", "ENTRY_CONFERENCE", "FIELDWORK", "FINDINGS_COMMUNICATION", "EXIT_CONFERENCE", "REPORTING", "ISSUED", "CLOSURE_REVIEW", "COMPLETED", "CLOSED"]],
            ["Execution", ["FIELDWORK", "FINDINGS_COMMUNICATION", "EXIT_CONFERENCE", "REPORTING", "ISSUED", "CLOSURE_REVIEW", "COMPLETED", "CLOSED"]],
            ["Reporting", ["REPORTING", "ISSUED", "CLOSURE_REVIEW", "COMPLETED", "CLOSED"]],
            ["Completion & Transfer", ["CLOSURE_REVIEW", "COMPLETED", "CLOSED"]],
          ].map(([label], index) => {
            const stageOrder = [0, 1, 2, 5, 6][index];
            const done = stageOrder < currentPhaseOrder;
            const active = stageOrder === currentPhaseOrder;
            return <li className="grid grid-cols-[1fr_auto] gap-3" key={label}><span className="flex items-center gap-2"><span className={`h-3 w-3 rounded-full border-2 ${done ? "border-emerald-600 bg-emerald-100" : active ? "border-[#123a98] bg-[#123a98]" : "border-[#123a98] bg-white"}`} />{label}</span><span className={done ? "text-emerald-600" : active ? "text-amber-600" : "text-slate-400"}>{done ? "[ Done ]" : active ? "[ In Progress ]" : "[ Not Started ]"}</span></li>;
          })}
        </ol>
      </section>
      </div>

      <nav className="flex items-center justify-between gap-4 overflow-x-auto rounded-t-lg border-2 border-[#2294d2] bg-[#dcebfa]" aria-label="Engagement workspaces">
        <div className="flex min-w-max">
          {tabs.map(([key, label, Icon]) => {
            const requirement = tabRequirements[key];
            const locked = currentPhaseOrder < requirement.minimumPhase;
            return (
              <button
                className={`flex h-14 items-center gap-2 border-b-4 px-5 text-base font-semibold ${
                  locked
                    ? "border-transparent text-slate-400 hover:bg-white/60"
                    : tab === key
                      ? "border-emerald-400 bg-white text-[#087bea]"
                      : "border-transparent text-[#123a98] hover:bg-white/60"
                }`}
                key={key}
                onClick={() => setSearchParams({ tab: key })}
                title={locked ? requirement.reason : undefined}
                type="button"
              >
                {locked && <LockKeyhole size={16} />}
                <Icon className={locked ? "text-slate-400" : "text-sky-500"} size={25} />
                {label}
              </button>
            );
          })}
        </div>
        <button className="mr-3 shrink-0 rounded-md border-2 border-[#2294d2] bg-[#e2f0fd] px-8 py-2 text-sm font-medium" onClick={() => setSearchParams({ tab: "activity" })} type="button">Activity Log</button>
      </nav>

      <section className="mb-7 rounded-b-lg border-x-2 border-b-2 border-[#2294d2] bg-[#dcebfa] p-2 sm:p-7">
      {tab === "activity" ? (
        <Section icon={Activity} title="Activity Log">{(engagement.events ?? []).length ? <ol className="divide-y divide-sky-100">{engagement.events.slice().reverse().map((event) => <li className="py-3 text-sm" key={event.id}><strong>{event.action.replaceAll("_", " ")}</strong><p className="mt-1 text-slate-600">{event.comment || "Engagement record updated."}</p><small>{formatDate(event.createdAt, true)} · {event.actor?.name ?? "System"}</small></li>)}</ol> : <p className="text-sm text-slate-500">No engagement activity has been recorded.</p>}</Section>
      ) : tab === "planning" ? (
        <Section icon={FileText} title="Planning Activities">
          <div className="grid grid-cols-1 overflow-hidden rounded-md border border-[#9ac3d9] bg-[#f4f9ff] lg:min-h-[510px] lg:grid-cols-[36%_minmax(0,1fr)]">
            <ol className="divide-y divide-sky-100 border-b border-[#9ac3d9] lg:border-b-0 lg:border-r">
              {planningActivities.map((activity, index) => (
                <li key={activity.label}>
                  <button className={`flex w-full items-center gap-2 px-3 py-3 text-left text-sm font-medium sm:gap-4 sm:px-5 sm:py-4 ${planningActivity === index ? "border-r-8 border-[#087bea] bg-[#9fd8f5] text-[#123a98]" : "text-[#123a98] hover:bg-sky-50"}`} onClick={() => setSearchParams({ tab: "planning", activity: index })} type="button">
                    <span className="w-5 shrink-0 text-right font-semibold">{index + 1}</span><span className="min-w-0 wrap-anywhere">{activity.label}</span>
                  </button>
                </li>
              ))}
            </ol>
            {planningActivity === null ? <div className="flex flex-col items-center justify-center gap-6 p-4 text-center text-[#5554a7] sm:p-10"><FileText size={64} /><h3 className="text-xl font-semibold">Audit Engagement Planning</h3><p>Select a planning activity to view its purpose, progress, and available actions.</p><p className="text-sm">Begin with Preliminary Survey or select another activity to continue your engagement planning work.</p></div> : <div className="min-w-0 p-3 sm:p-6 lg:p-8">
              <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1 sm:gap-x-4">
                <FileText className="text-[#087bea] sm:row-span-2 sm:self-start" size={28} />
                <h4 className="wrap-anywhere text-lg font-semibold text-[#123a98] sm:text-xl">{planningActivities[planningActivity].label}</h4>
                {planningActivities[planningActivity].description && (
                  <p className="col-span-2 max-w-2xl text-sm leading-6 text-[#3151a2] sm:col-span-1 sm:col-start-2">{planningActivities[planningActivity].description}</p>
                )}
              </div>
              {planningActivity === 0 ? (
                <div className="mt-4 grid gap-2 sm:mt-10 sm:gap-4 sm:border sm:border-[#9ac3d9] sm:px-5 sm:py-8 lg:px-10 lg:py-12">
                  {surveySections.map(([key, number, title]) => (
                    <Link
                      className="flex items-start gap-2 rounded-lg border-2 border-[#2294d2] bg-[#e2f0fd] px-3 py-3 text-sm font-semibold text-[#123a98] hover:bg-sky-100 sm:gap-3 sm:px-5 sm:text-base"
                      key={key}
                      to={`/audit-engagement-management/preliminary-survey?engagementId=${engagement.id}&section=${key}`}
                    >
                      <span className="shrink-0">{number}</span>
                      <span className="min-w-0 wrap-anywhere">{title}</span>
                    </Link>
                  ))}
                </div>
              ) : <div className="mt-7 max-w-md rounded-md border border-[#2294d2] bg-[#d7e2f4] px-3 py-5 text-sm text-[#3151a2] sm:px-6">
                <Row label="Activity Status">{planningActivity === 0 ? "In Progress" : "Not Started"}</Row>
                <Row label="Responsible Auditor">{engagement.initialTeamPlan?.teamLeaderName ?? engagement.creator?.name ?? "To be assigned"}</Row>
                <Row label="Target Completion">{formatDate(engagement.plannedEndDate)}</Row>
                <Row label="Last Updated">{formatDate(engagement.updatedAt)}</Row>
                <button className="mt-5 inline-flex h-10 items-center gap-3 rounded border border-slate-400 bg-white px-6 font-medium text-slate-700 hover:bg-slate-50" onClick={() => navigate(`/audit-engagement-management/${planningActivities[planningActivity].path}?engagementId=${engagement.id}${planningActivities[planningActivity].section ? `&section=${planningActivities[planningActivity].section}` : ""}`)} type="button">Open Activity <ArrowRight size={18} /></button>
              </div>}
            </div>}
          </div>
        </Section>
      ) : tab === "details" ? (
        <div className="mx-auto grid max-w-[1500px] gap-5 lg:grid-cols-2">
          <Section icon={Info} title="Engagement Source">
            <dl>
              <Row label="Engagement Source">{source ? "Internal Audit Planning (IAP)" : "Authorized Unplanned Engagement"}</Row>
              {source ? <><Row label="Plan Reference"><span className="font-medium text-[#0878ef] underline">{plan.code ?? "—"}</span></Row><Row label="Approved By">{plan.approvedByName ?? "—"}</Row><Row label="Approval Date">{formatDate(plan.approvedAt)}</Row></> : <><Row label="Authority Type">{engagement.specialAuthorityTypeCode?.replaceAll("_", " ")}</Row><Row label="Authority Reference">{engagement.specialAuthorityReference}</Row><Row label="Directing Authority">{engagement.specialAuthorityApprover?.name}</Row><Row label="Requesting Office">{engagement.requestingOffice?.name}</Row><Row label="Date Received">{formatDate(engagement.specialAuthorityReceivedDate)}</Row></>}
            </dl>
          </Section>

          <Section icon={CalendarDays} title="Initial Schedule">
            <dl><Row label="Start Date">{formatDate(engagement.plannedStartDate)}</Row><Row label="End Date">{formatDate(engagement.plannedEndDate)}</Row><Row label="Planned Duration">{duration(engagement.plannedStartDate, engagement.plannedEndDate)}</Row></dl>
          </Section>

          <Section className="lg:col-span-2" icon={Target} title="Initial Scope">
            <dl>
              <Row label="Audit Area(s)"><div className="flex flex-wrap gap-2">{(engagement.auditAreas ?? []).map((area) => <span className="rounded bg-[#d8eafa] px-3 py-1 text-xs text-slate-700" key={area.id}>{area.name}</span>)}{!(engagement.auditAreas ?? []).length && "—"}</div></Row>
              <Row label="Audit Focus(es)"><div className="flex flex-wrap gap-2">{(engagement.auditFocuses ?? []).map((focus) => <span className="rounded bg-[#d8eafa] px-3 py-1 text-xs text-slate-700" key={focus.id}>{focus.name}</span>)}{!(engagement.auditFocuses ?? []).length && "—"}</div></Row>
              <Row label="Initial Objective"><p className="rounded border border-[#bfd8e8] bg-white px-3 py-2">{engagement.objectives || "—"}</p></Row>
            </dl>
          </Section>

          <Section className="lg:col-span-2" icon={FileText} title="Audit Team & Office Order">
            <dl className="grid gap-x-10 md:grid-cols-2">
              <Row label="AEO Reference">{engagement.engagementOrder?.orderCode ?? engagement.initialTeamPlan?.aeoReference ?? "Not yet created"}</Row>
              <Row label="AEO Date">{formatDate(engagement.initialTeamPlan?.aeoDate)}</Row>
              <Row label="Department Head">{engagement.initialTeamPlan?.departmentHead?.name ?? "CIAS Head"}</Row>
              <Row label="Team Leader">{engagement.initialTeamPlan?.teamLeader?.name ?? engagement.teamMembers?.find((member) => member.assignmentRoleCode === "TEAM_LEADER")?.user?.name ?? "To be assigned"}</Row>
              <Row label="Team Members"><span>{(engagement.initialTeamPlan?.teamMembers ?? []).map((person) => person.name).join(", ") || "To be assigned"}</span></Row>
              <Row label="Support Staff"><span>{(engagement.initialTeamPlan?.supportStaff ?? []).map((person) => person.name).join(", ") || "None proposed"}</span></Row>
            </dl>
          </Section>

          <Section className="lg:col-span-2" icon={Folder} title="Record Information">
            <dl className="grid gap-x-10 md:grid-cols-2"><Row label="Created By">{engagement.creator?.name}</Row><Row label="Date Created">{formatDate(engagement.createdAt)}</Row><Row label="Last Updated">{formatDate(engagement.updatedAt)}</Row></dl>
          </Section>
        </div>
      ) : (
        <Section icon={Settings} title={`${tabs.find(([key]) => key === tab)?.[1] ?? "Stage"} Workspace`}><p className="text-sm text-slate-600">This phase has not yet started for the current engagement.</p></Section>
      )}
      </section>
    </main>
  );
}
