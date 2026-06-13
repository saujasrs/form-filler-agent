export default function LenderAForm() {
  return (
    <main className="demo-form-body">
      <form className="demo-form-shell">
        <header className="border-b border-[#d7deea] bg-[#172033] px-7 py-6 text-white">
          <p className="text-sm font-bold uppercase tracking-wide text-[#8edce5]">Lender A Portal</p>
          <h1 className="mt-2 text-3xl font-black">New Loan Application</h1>
        </header>
        <div className="grid gap-4 p-7 md:grid-cols-2">
          <DemoInput label="First name" name="fname" />
          <DemoInput label="Last name" name="lname" />
          <DemoInput label="Email" name="email" type="email" />
          <DemoInput label="Phone" name="phone" />
          <DemoInput label="Home address" name="address" wide />
          <DemoInput label="Date of birth" name="dob" type="date" />
          <DemoSelect label="Employment status" name="employment_status" />
          <DemoInput label="Annual income" name="annual_income" type="number" />
        </div>
        <footer className="flex justify-end border-t border-[#d7deea] bg-[#f8fafc] px-7 py-5">
          <button className="rounded-md bg-[#1d4ed8] px-5 py-2.5 font-bold text-white" type="submit">
            Submit application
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
