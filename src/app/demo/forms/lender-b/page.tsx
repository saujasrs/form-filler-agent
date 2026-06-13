export default function LenderBForm() {
  return (
    <main className="demo-form-body">
      <form className="demo-form-shell">
        <header className="border-b border-[#d7deea] bg-[#245f68] px-7 py-6 text-white">
          <p className="text-sm font-bold uppercase tracking-wide text-[#d6f6f8]">Lender B Underwriting</p>
          <h1 className="mt-2 text-3xl font-black">Applicant Intake</h1>
        </header>
        <div className="grid gap-4 p-7 md:grid-cols-2">
          <DemoInput label="Applicant first name" name="applicant_first_name" />
          <DemoInput label="Applicant last name" name="applicant_last_name" />
          <DemoInput label="Contact email" name="contact_email" type="email" />
          <DemoInput label="Contact phone" name="contact_phone" />
          <DemoInput label="Residential address" name="residential_address" wide />
          <DemoInput label="Birth date" name="birth_date" type="date" />
          <DemoSelect label="Job status" name="job_status" />
          <DemoInput label="Gross annual income" name="gross_income" type="number" />
        </div>
        <footer className="flex justify-end border-t border-[#d7deea] bg-[#f8fafc] px-7 py-5">
          <button className="rounded-md bg-[#245f68] px-5 py-2.5 font-bold text-white" type="submit">
            Continue
          </button>
        </footer>
      </form>
    </main>
  );
}

function DemoInput({ label, name, type = "text", wide = false }: { label: string; name: string; type?: string; wide?: boolean }) {
  return (
    <label className={`field ${wide ? "md:col-span-2" : ""}`}>
      <span>{label}</span>
      <input id={name} name={name} type={type} placeholder={label} />
    </label>
  );
}

function DemoSelect({ label, name }: { label: string; name: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select id={name} name={name}>
        <option value="">Choose...</option>
        <option>Full-time employed</option>
        <option>Part-time employed</option>
        <option>Self-employed</option>
        <option>Unemployed</option>
        <option>Retired</option>
      </select>
    </label>
  );
}
