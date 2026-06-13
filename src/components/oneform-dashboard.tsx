"use client";

import {
  Bot,
  CheckCircle2,
  Clock3,
  FileText,
  Gauge,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  Wand2,
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { masterFields } from "@/lib/master-fields";

type FieldMapping = {
  id: string;
  masterField: string;
  targetField: string;
  targetLabel: string | null;
  confidence: number;
  approved: boolean;
  source: string;
};

type CustomerProfile = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  dateOfBirth: string;
  employmentStatus: string;
  annualIncome: number;
};

type TargetForm = {
  id: string;
  name: string;
  url: string;
  description: string | null;
  fieldMappings: FieldMapping[];
};

type AutomationRun = {
  id: string;
  status: string;
  fieldsFilled: number;
  fieldsTotal: number;
  formsCompleted: number;
  timeSavedSeconds: number;
  durationMs: number;
  screenshotPath: string | null;
  error: string | null;
  logs: { message: string; at: string }[] | null;
  createdAt: string;
  customerProfile: CustomerProfile;
  targetForm: TargetForm;
};

type DashboardData = {
  profiles: CustomerProfile[];
  targetForms: TargetForm[];
  runs: AutomationRun[];
  metrics: {
    timeSavedSeconds: number;
    fieldsFilled: number;
    formsCompleted: number;
  };
};

const emptyProfile = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  address: "",
  dateOfBirth: "",
  employmentStatus: "Full-time employed",
  annualIncome: "100000",
};

function formatSeconds(seconds: number) {
  if (seconds < 60) {
    return `${seconds}s`;
  }

  return `${Math.round(seconds / 60)}m`;
}

function statusClass(status: string) {
  if (status === "SUCCESS") {
    return "border-emerald-200 bg-emerald-50 text-emerald-800";
  }
  if (status === "FAILED") {
    return "border-red-200 bg-red-50 text-red-800";
  }
  return "border-amber-200 bg-amber-50 text-amber-800";
}

export function OneFormDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [profileForm, setProfileForm] = useState(emptyProfile);
  const [targetForm, setTargetForm] = useState({
    name: "",
    url: "/demo/forms/lender-a",
    description: "",
  });
  const [selectedProfileId, setSelectedProfileId] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState("Ready to run the fill-once demo.");

  async function refresh() {
    const response = await fetch("/api/dashboard", { cache: "no-store" });
    const nextData = (await response.json()) as DashboardData;
    setData(nextData);
    setSelectedProfileId((current) => current || nextData.profiles[0]?.id || "");
  }

  useEffect(() => {
    refresh();
  }, []);

  const selectedProfile = useMemo(
    () => data?.profiles.find((profile) => profile.id === selectedProfileId),
    [data?.profiles, selectedProfileId],
  );

  async function createProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy("profile");
    setMessage("Saving master profile...");

    const response = await fetch("/api/profiles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profileForm),
    });

    if (!response.ok) {
      setMessage("Profile save failed. Check required fields.");
    } else {
      const profile = (await response.json()) as CustomerProfile;
      setSelectedProfileId(profile.id);
      setProfileForm(emptyProfile);
      setMessage("Master profile saved.");
      await refresh();
    }

    setBusy(null);
  }

  async function createTargetForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy("target");
    setMessage("Adding target form...");

    const response = await fetch("/api/forms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(targetForm),
    });

    if (!response.ok) {
      setMessage("Could not add target form.");
    } else {
      setTargetForm({ name: "", url: "/demo/forms/lender-a", description: "" });
      setMessage("Target form added. Run AI mapping next.");
      await refresh();
    }

    setBusy(null);
  }

  async function suggestMappings(formId: string) {
    setBusy(`suggest-${formId}`);
    setMessage("Extracting fields and asking AI for mappings...");

    const response = await fetch(`/api/forms/${formId}/suggest`, { method: "POST" });
    if (!response.ok) {
      setMessage("Mapping suggestion failed. Make sure the target URL is reachable.");
    } else {
      const result = (await response.json()) as { suggestions: FieldMapping[]; usedOpenAI: boolean };
      setMessage(
        `${result.usedOpenAI ? "OpenAI" : "Heuristic"} suggested ${result.suggestions.length} mappings.`,
      );
      await refresh();
    }

    setBusy(null);
  }

  async function approveAll(form: TargetForm) {
    setBusy(`approve-${form.id}`);
    setMessage("Approving mappings...");

    const response = await fetch(`/api/forms/${form.id}/approve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mappings: form.fieldMappings.map((mapping) => ({
          masterField: mapping.masterField,
          targetField: mapping.targetField,
          targetLabel: mapping.targetLabel,
          confidence: mapping.confidence,
        })),
      }),
    });

    setMessage(response.ok ? "Mappings approved." : "Approval failed.");
    await refresh();
    setBusy(null);
  }

  async function runAutomation(targetFormId: string) {
    if (!selectedProfileId) {
      setMessage("Create or select a customer profile first.");
      return;
    }

    setBusy(`run-${targetFormId}`);
    setMessage("Launching Playwright and filling the target form...");

    const response = await fetch("/api/automation/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customerProfileId: selectedProfileId, targetFormId, submit: false }),
    });

    const run = (await response.json()) as AutomationRun;
    setMessage(
      response.ok && run.status === "SUCCESS"
        ? `Filled ${run.fieldsFilled}/${run.fieldsTotal} fields and captured a screenshot.`
        : run.error || "Automation failed.",
    );
    await refresh();
    setBusy(null);
  }

  if (!data) {
    return (
      <main className="flex min-h-screen items-center justify-center text-[#182421]">
        <div className="flex items-center gap-3 rounded-lg border border-[#d8d5ca] bg-white/80 px-5 py-4 shadow-sm">
          <Loader2 className="h-5 w-5 animate-spin text-[#2d7682]" />
          Loading OneForm...
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 text-[#17201d] sm:px-6 lg:px-8">
      <header className="grid gap-5 border-b border-[#d8d5ca] pb-6 lg:grid-cols-[1fr_420px] lg:items-end">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#2d7682]/30 bg-white/70 px-3 py-1 text-sm font-bold text-[#245f68]">
            <Sparkles className="h-4 w-4" />
            OneForm MVP
          </div>
          <h1 className="text-4xl font-black tracking-normal sm:text-5xl">
            Fill once. Populate many lender forms.
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-[#4f5954]">
            Save a master customer profile, map external fields with AI, then let Playwright fill each portal and capture proof.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Metric icon={<Clock3 />} label="Time saved" value={formatSeconds(data.metrics.timeSavedSeconds)} />
          <Metric icon={<FileText />} label="Fields filled" value={String(data.metrics.fieldsFilled)} />
          <Metric icon={<Gauge />} label="Forms done" value={String(data.metrics.formsCompleted)} />
        </div>
      </header>

      <section className="grid gap-5 lg:grid-cols-[390px_1fr]">
        <div className="space-y-5">
          <Panel title="Master Form" icon={<Plus className="h-4 w-4" />}>
            <form className="grid gap-3" onSubmit={createProfile}>
              <div className="grid grid-cols-2 gap-3">
                <TextInput label="First name" value={profileForm.firstName} onChange={(firstName) => setProfileForm({ ...profileForm, firstName })} />
                <TextInput label="Last name" value={profileForm.lastName} onChange={(lastName) => setProfileForm({ ...profileForm, lastName })} />
              </div>
              <TextInput label="Email" type="email" value={profileForm.email} onChange={(email) => setProfileForm({ ...profileForm, email })} />
              <TextInput label="Phone" value={profileForm.phone} onChange={(phone) => setProfileForm({ ...profileForm, phone })} />
              <TextInput label="Address" value={profileForm.address} onChange={(address) => setProfileForm({ ...profileForm, address })} />
              <div className="grid grid-cols-2 gap-3">
                <TextInput label="Date of birth" type="date" value={profileForm.dateOfBirth} onChange={(dateOfBirth) => setProfileForm({ ...profileForm, dateOfBirth })} />
                <TextInput label="Annual income" type="number" value={profileForm.annualIncome} onChange={(annualIncome) => setProfileForm({ ...profileForm, annualIncome })} />
              </div>
              <div className="field">
                <label htmlFor="employmentStatus">Employment status</label>
                <select
                  id="employmentStatus"
                  value={profileForm.employmentStatus}
                  onChange={(event) => setProfileForm({ ...profileForm, employmentStatus: event.target.value })}
                >
                  <option>Full-time employed</option>
                  <option>Part-time employed</option>
                  <option>Self-employed</option>
                  <option>Unemployed</option>
                  <option>Retired</option>
                </select>
              </div>
              <ActionButton disabled={busy === "profile"} icon={<Plus className="h-4 w-4" />}>
                Save profile
              </ActionButton>
            </form>
          </Panel>

          <Panel title="Profiles" icon={<FileText className="h-4 w-4" />}>
            <div className="space-y-3">
              <div className="field">
                <label htmlFor="selectedProfile">Automation profile</label>
                <select
                  id="selectedProfile"
                  value={selectedProfileId}
                  onChange={(event) => setSelectedProfileId(event.target.value)}
                >
                  {data.profiles.map((profile) => (
                    <option key={profile.id} value={profile.id}>
                      {profile.firstName} {profile.lastName}
                    </option>
                  ))}
                </select>
              </div>
              {selectedProfile ? (
                <div className="rounded-lg border border-[#d8d5ca] bg-white/70 p-3 text-sm leading-6 text-[#3f4743]">
                  <strong>{selectedProfile.email}</strong>
                  <br />
                  {selectedProfile.phone}
                  <br />
                  ${selectedProfile.annualIncome.toLocaleString()} income
                </div>
              ) : (
                <p className="text-sm text-[#69736d]">No saved profile yet.</p>
              )}
            </div>
          </Panel>
        </div>

        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#d8d5ca] bg-[#17201d] px-4 py-3 text-white shadow-sm">
            <div className="flex items-center gap-3">
              <Bot className="h-5 w-5 text-[#77d4df]" />
              <span className="text-sm font-semibold">{message}</span>
            </div>
            <button
              className="inline-flex h-9 items-center gap-2 rounded-md border border-white/15 px-3 text-sm font-bold hover:bg-white/10"
              onClick={refresh}
              type="button"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </button>
          </div>

          <Panel title="Target Forms" icon={<Wand2 className="h-4 w-4" />}>
            <form className="mb-5 grid gap-3 border-b border-[#e2dfd4] pb-5 md:grid-cols-[1fr_1.2fr_auto]" onSubmit={createTargetForm}>
              <TextInput label="Form name" value={targetForm.name} onChange={(name) => setTargetForm({ ...targetForm, name })} />
              <TextInput label="Target URL" value={targetForm.url} onChange={(url) => setTargetForm({ ...targetForm, url })} />
              <div className="flex items-end">
                <ActionButton disabled={busy === "target"} icon={<Plus className="h-4 w-4" />}>
                  Add
                </ActionButton>
              </div>
            </form>

            <div className="grid gap-4">
              {data.targetForms.map((form) => {
                const approved = form.fieldMappings.filter((mapping) => mapping.approved).length;
                const isRunning = busy === `run-${form.id}`;
                const needsApproval = form.fieldMappings.some((mapping) => !mapping.approved);

                return (
                  <article key={form.id} className="rounded-lg border border-[#d8d5ca] bg-white/80 p-4 shadow-sm">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-black">{form.name}</h3>
                        <p className="mt-1 font-mono text-xs text-[#69736d]">{form.url}</p>
                        <p className="mt-1 text-sm text-[#59635e]">{form.description || "Custom target form"}</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          className="inline-flex h-10 items-center gap-2 rounded-md border border-[#bfd5d8] px-3 text-sm font-bold text-[#245f68] hover:bg-[#e9f5f7]"
                          type="button"
                          onClick={() => suggestMappings(form.id)}
                          disabled={busy === `suggest-${form.id}`}
                        >
                          {busy === `suggest-${form.id}` ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                          Map
                        </button>
                        {needsApproval ? (
                          <button
                            className="inline-flex h-10 items-center gap-2 rounded-md border border-[#dbc58d] px-3 text-sm font-bold text-[#7a550f] hover:bg-[#fff8e2]"
                            type="button"
                            onClick={() => approveAll(form)}
                            disabled={busy === `approve-${form.id}`}
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            Approve
                          </button>
                        ) : null}
                        <button
                          className="inline-flex h-10 items-center gap-2 rounded-md bg-[#d05f3f] px-3 text-sm font-black text-white shadow-sm hover:bg-[#b84f33] disabled:cursor-not-allowed disabled:opacity-60"
                          type="button"
                          onClick={() => runAutomation(form.id)}
                          disabled={isRunning || approved === 0}
                        >
                          {isRunning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                          Run
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-2 md:grid-cols-2 xl:grid-cols-4">
                      {form.fieldMappings.map((mapping) => {
                        const master = masterFields.find((field) => field.key === mapping.masterField)?.label ?? mapping.masterField;
                        return (
                          <div key={mapping.id} className="rounded-md border border-[#e1ded4] bg-[#fbfaf6] p-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-black text-[#2d7682]">{master}</span>
                              <span className={`rounded-full px-2 py-0.5 text-[11px] font-black ${mapping.approved ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                                {Math.round(mapping.confidence * 100)}%
                              </span>
                            </div>
                            <p className="mt-2 break-all font-mono text-xs text-[#333b37]">{mapping.targetField}</p>
                          </div>
                        );
                      })}
                    </div>
                  </article>
                );
              })}
            </div>
          </Panel>

          <Panel title="Automation Runs" icon={<Play className="h-4 w-4" />}>
            <div className="grid gap-3">
              {data.runs.length === 0 ? (
                <p className="text-sm text-[#69736d]">No runs yet. Pick a target and hit Run.</p>
              ) : (
                data.runs.map((run) => (
                  <article key={run.id} className="grid gap-3 rounded-lg border border-[#d8d5ca] bg-white/80 p-4 md:grid-cols-[1fr_180px]">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full border px-2.5 py-1 text-xs font-black ${statusClass(run.status)}`}>
                          {run.status}
                        </span>
                        <strong>
                          {run.customerProfile.firstName} {run.customerProfile.lastName} to {run.targetForm.name}
                        </strong>
                      </div>
                      <p className="mt-2 text-sm text-[#59635e]">
                        Filled {run.fieldsFilled}/{run.fieldsTotal} fields in {run.durationMs}ms. Estimated time saved:{" "}
                        {formatSeconds(run.timeSavedSeconds)}.
                      </p>
                      {run.error ? <p className="mt-2 text-sm font-bold text-red-700">{run.error}</p> : null}
                      {Array.isArray(run.logs) ? (
                        <p className="mt-2 truncate font-mono text-xs text-[#69736d]">
                          {run.logs.map((log) => log.message).join(" | ")}
                        </p>
                      ) : null}
                    </div>
                    {run.screenshotPath ? (
                      <a
                        className="block overflow-hidden rounded-md border border-[#d8d5ca] bg-[#eef1ec]"
                        href={run.screenshotPath}
                        target="_blank"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={run.screenshotPath} alt="Automation screenshot" className="h-28 w-full object-cover" />
                      </a>
                    ) : null}
                  </article>
                ))
              )}
            </div>
          </Panel>
        </div>
      </section>
    </main>
  );
}

function Panel({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-[#d8d5ca] bg-white/60 p-4 shadow-sm backdrop-blur">
      <div className="mb-4 flex items-center gap-2">
        <span className="grid h-8 w-8 place-items-center rounded-md bg-[#e7f2f4] text-[#245f68]">{icon}</span>
        <h2 className="text-base font-black">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function Metric({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-lg border border-[#d8d5ca] bg-white/72 p-3 shadow-sm">
      <div className="mb-2 text-[#2d7682] [&>svg]:h-5 [&>svg]:w-5">{icon}</div>
      <div className="text-2xl font-black">{value}</div>
      <div className="text-xs font-bold uppercase text-[#69736d]">{label}</div>
    </div>
  );
}

function TextInput({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
}) {
  const id = label.replace(/\W+/g, "-").toLowerCase();

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} type={type} value={value} onChange={(event) => onChange(event.target.value)} required />
    </div>
  );
}

function ActionButton({
  children,
  disabled,
  icon,
}: {
  children: ReactNode;
  disabled?: boolean;
  icon: ReactNode;
}) {
  return (
    <button
      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#245f68] px-4 text-sm font-black text-white shadow-sm hover:bg-[#1f5159] disabled:cursor-not-allowed disabled:opacity-60"
      disabled={disabled}
      type="submit"
    >
      {disabled ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {children}
    </button>
  );
}
